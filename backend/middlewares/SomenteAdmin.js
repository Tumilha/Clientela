function somenteAdmin(req, res, next) {

  if (!req.funcionario || req.funcionario.Admin !== true) {
    return res.status(403).json({
      error: "Acesso permitido somente para administradores."
    });
  }

  next();
}

module.exports = somenteAdmin;