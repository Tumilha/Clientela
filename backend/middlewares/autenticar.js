const jwt = require("jsonwebtoken");
const prisma = require("../prisma/client");

const JWT_SECRET = process.env.JWT_SECRET || "Clientela";

async function autenticar(req, res, next) {
  try {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Token não informado." });
    }

    const token = authorization.split(" ")[1];

    const decoded = jwt.verify(token, JWT_SECRET);

    const funcionario = await prisma.funcionario.findUnique({
      where: {
        CpfFunc: decoded.cpf
      },
      select: {
        CpfFunc: true,
        NomeFunc: true,
        Cargo: true,
        Admin: true
      }
    });

    if (!funcionario) {
      return res.status(401).json({ error: "Funcionário não encontrado." });
    }

    req.funcionario = funcionario;

    next();

  } catch (error) {
    return res.status(401).json({ error: "Token inválido ou expirado." });
  }
}

module.exports = autenticar;