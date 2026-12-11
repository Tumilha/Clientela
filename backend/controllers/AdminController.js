const prisma = require("../prisma/client");

// 1. Busca todos os dados para o painel (produtos, vendas e estatísticas)
async function getDashboardData(req, res) {
  try {
    const produtos = await prisma.produto.findMany();
    const vendas = await prisma.venda.findMany({
      include: {
        ItensVenda: {
          include: {
            Produto: true
          }
        },
        Funcionario: true
      }
    });

    const valorEstoque = produtos.reduce(
      (acc, p) => acc + Number(p.Preco) * Number(p.Quantidade),
      0
    );
    const produtosEmFalta = produtos.filter((p) => Number(p.Quantidade) <= 0).length;
    const totalVendas = vendas.length;

    return res.status(200).json({
      produtos,
      vendas,
      stats: {
        valorEstoque,
        produtosEmFalta,
        totalVendas
      }
    });
  } catch (error) {
    console.error("Erro ao carregar dados do admin:", error);
    return res.status(500).json({ error: "Erro interno ao carregar dados do painel." });
  }
}

// 2. Busca produto individual pelo Código ou IdProduto
async function getProductByCode(req, res) {
  try {
    const { code } = req.params;
    const numericCode = parseInt(code, 10);

    const produto = await prisma.produto.findFirst({
      where: {
        OR: [
          { Codigo: code },
          { IdProduto: isNaN(numericCode) ? undefined : numericCode }
        ].filter(Boolean)
      }
    });

    if (!produto) {
      return res.status(404).json({ error: "Produto não encontrado." });
    }

    return res.status(200).json(produto);
  } catch (error) {
    console.error("Erro ao buscar produto no admin:", error);
    return res.status(500).json({ error: "Erro ao buscar produto." });
  }
}

// 3. Exclui produto pelo IdProduto
async function deleteProduct(req, res) {
  try {
    const { id } = req.params;

    await prisma.produto.delete({
      where: { IdProduto: Number(id) }
    });

    return res.status(200).json({ message: "Produto excluído com sucesso." });
  } catch (error) {
    console.error("Erro ao excluir produto no admin:", error);
    return res.status(500).json({ error: "Erro ao excluir produto." });
  }
}

// 4. Registra Venda de Produtos e atualiza Estoque no MySQL
async function registrarVenda(req, res) {
  try {
    const { items, cpfFunc, cpfCliente, valorTotal } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ error: "Nenhum item na venda." });
    }

    let cpfValido = cpfFunc;
    const funcExistente = await prisma.funcionario.findFirst();

    if (!funcExistente) {
      return res.status(400).json({
        error: "É necessário cadastrar ao menos um funcionário no banco antes de registrar vendas."
      });
    }

    if (cpfValido) {
      const verificaFunc = await prisma.funcionario.findUnique({
        where: { CpfFunc: cpfValido }
      });
      if (!verificaFunc) {
        cpfValido = funcExistente.CpfFunc;
      }
    } else {
      cpfValido = funcExistente.CpfFunc;
    }

    const resultado = await prisma.$transaction(async (tx) => {
      const vendaData = {
        Data: new Date(),
        ValorTotal: Number(valorTotal),
        CpfFuncionario: cpfValido
      };

      if (cpfCliente) {
        vendaData.CpfCliente = cpfCliente;
      }

      const novaVenda = await tx.venda.create({
        data: vendaData
      });

      for (const item of items) {
        const qtdDesejada = Number(item.qtdDesejada ?? item.quantity ?? 1);
        const precoUnit = Number(item.Preco ?? item.price);
        const idProduto = Number(item.IdProduto ?? item.idProduto);

        await tx.itemVenda.create({
          data: {
            NotaFiscal: novaVenda.NotaFiscal,
            IdProduto: idProduto,
            Quantidade: qtdDesejada,
            Preco: precoUnit
          }
        });

        await tx.produto.update({
          where: { IdProduto: idProduto },
          data: {
            Quantidade: {
              decrement: qtdDesejada
            }
          }
        });
      }

      return novaVenda;
    });

    return res.status(201).json({
      message: "Venda realizada com sucesso!",
      venda: resultado
    });
  } catch (error) {
    console.error("Erro ao registrar venda:", error);
    return res.status(500).json({ error: "Erro ao processar venda no banco." });
  }
}

// 5. Lista todos os funcionários cadastrados
async function getFuncionarios(req, res) {
  try {
    const funcionarios = await prisma.funcionario.findMany();
    return res.status(200).json(funcionarios);
  } catch (error) {
    console.error("Erro ao listar funcionários:", error);
    return res.status(500).json({ error: "Erro ao buscar funcionários." });
  }
}

async function estatisticas(req, res) {
  try {
    const [vendas, produtos] = await Promise.all([
      prisma.venda.aggregate({
        _sum: {
          ValorTotal: true
        },
        _count: {
          _all: true
        }
      }),

      prisma.produto.findMany({
        select: {
          Preco: true,
          Quantidade: true
        }
      })
    ]);

    const quantidadeEstoque = produtos.reduce(
      (total, produto) => total + produto.Quantidade,
      0
    );

    const valorEstoque = produtos.reduce(
      (total, produto) => total + produto.Preco * produto.Quantidade,
      0
    );

    return res.status(200).json({
      totalVendas: Number(vendas._sum.ValorTotal || 0),
      quantidadeVendas: vendas._count._all,
      quantidadeEstoque,
      valorEstoque
    });

  } catch (error) {
    console.error("Erro ao buscar estatísticas:", error);

    return res.status(500).json({
      error: "Falha ao buscar estatísticas."
    });
  }
}

module.exports = {
  getDashboardData,
  getProductByCode,
  deleteProduct,
  registrarVenda,
  getFuncionarios,
  estatisticas
};