const prisma = require("../prisma/client");

async function getProductByCode(req, res) {
  try {
    const rawCode = String(req.params.code || "").trim();

    if (!rawCode) {
      return res.status(400).json({ error: "Código do produto é obrigatório." });
    }

    const orConditions = [{ Codigo: rawCode }];
    const numericId = Number(rawCode);

    if (!Number.isNaN(numericId) && Number.isInteger(numericId) && numericId > 0) {
      orConditions.push({ IdProduto: numericId });
    }

    const produto = await prisma.produto.findFirst({
      where: {
        OR: orConditions,
      },
    });

    if (!produto) {
      return res.status(404).json({ error: "Produto não encontrado." });
    }

    return res.status(200).json({
      code: produto.Codigo || String(produto.IdProduto),
      description: produto.NomeProduto,
      price: Number(produto.Preco),
    });
  } catch (error) {
    console.error("Erro ao buscar produto no Caixa:", error);
    return res.status(500).json({ error: "Erro interno no servidor ao buscar produto." });
  }
}

async function searchProducts(req, res) {
  try {
    const termo = String(req.query.termo || "").trim();

    if (!termo) {
      return res.status(400).json({ error: "O termo de busca não pode estar vazio." });
    }

    const orConditions = [
      { NomeProduto: { contains: termo } },
      { Codigo: { contains: termo } },
    ];

    const numericId = Number(termo);
    if (!Number.isNaN(numericId) && Number.isInteger(numericId) && numericId > 0) {
      orConditions.push({ IdProduto: numericId });
    }

    const produtos = await prisma.produto.findMany({
      where: {
        OR: orConditions,
      },
      take: 20,
    });

    const produtosFormatados = produtos.map((produto) => ({
      code: produto.Codigo || String(produto.IdProduto),
      description: produto.NomeProduto,
      price: Number(produto.Preco),
    }));

    return res.status(200).json(produtosFormatados);
  } catch (error) {
    console.error("Erro ao pesquisar produtos:", error);
    return res.status(500).json({ error: "Erro interno no servidor ao realizar a busca." });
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
      where: { CpfFunc: cpffunc },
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
  searchProducts,
  create,
  login,
};