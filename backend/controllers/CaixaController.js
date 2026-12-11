const prisma = require("../prisma/client");

async function getProductByCode(req, res) {
  try {
    const { code } = req.params;
    const numericId = Number(code);

    const produto = await prisma.produto.findFirst({
      where: {
        OR: [
          { Codigo: code },
          { IdProduto: Number.isNaN(numericId) ? undefined : numericId }
        ].filter(Boolean)
      }
    });

    if (!produto) {
      return res.status(404).json({ error: "Produto não encontrado." });
    }

    return res.status(200).json({
      idProduto: produto.IdProduto,
      code: produto.Codigo || String(produto.IdProduto),
      description: produto.NomeProduto,
      price: Number(produto.Preco),
      stock: Number(produto.Quantidade)
    });
  } catch (error) {
    console.error("Erro ao buscar produto no Caixa:", error);
    return res.status(500).json({ error: "Erro interno no servidor ao buscar produto." });
  }
}

async function buscarProdutos(req, res) {
  try {
    const termo = (req.query.q || "").trim();

    const produtos = await prisma.produto.findMany({
      where: termo
        ? {
            OR: [
              { NomeProduto: { contains: termo } },
              { Codigo: { contains: termo } }
            ]
          }
        : undefined,
      take: 20
    });

    return res.status(200).json(
      produtos.map((p) => ({
        idProduto: p.IdProduto,
        code: p.Codigo || String(p.IdProduto),
        description: p.NomeProduto,
        price: Number(p.Preco),
        stock: Number(p.Quantidade)
      }))
    );
  } catch (error) {
    console.error("Erro ao pesquisar produtos no Caixa:", error);
    return res.status(500).json({ error: "Erro interno ao pesquisar produtos." });
  }
}

async function registrarVenda(req, res) {
  try {
    const { items, cpfFunc, cpfCliente, valorTotal } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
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
        const qtdDesejada = Number(item.quantity ?? item.qtdDesejada ?? 1);
        const precoUnit = Number(item.price ?? item.Preco);
        const idProduto = Number(item.idProduto ?? item.IdProduto);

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
    console.error("Erro ao registrar venda no Caixa:", error);
    return res.status(500).json({ error: "Erro ao processar venda no banco." });
  }
}

async function create(req, res) {
  try {
    return res.status(201).json({ message: "Caixa aberto com sucesso!" });
  } catch (error) {
    return res.status(500).json({ error: "Erro ao abrir caixa." });
  }
}

async function login(req, res) {
  try {
    const { cpffunc } = req.body;
    const funcionario = await prisma.funcionario.findUnique({
      where: { CpfFunc: cpffunc }
    });

    if (!funcionario) {
      return res.status(401).json({ error: "Operador inválido." });
    }

    return res.status(200).json({ message: "Operador validado", funcionario });
  } catch (error) {
    return res.status(500).json({ error: "Erro interno ao validar operador." });
  }
}

module.exports = {
  getProductByCode,
  buscarProdutos,
  registrarVenda,
  create,
  login
};