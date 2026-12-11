const express = require("express");
const router = express.Router();
const CaixaController = require("../controllers/CaixaController");

// Rota de busca por código e pesquisa no caixa
router.get("/produto/:code", CaixaController.getProductByCode);
router.get("/produtos", CaixaController.buscarProdutos);

// Registro de venda no banco
router.post("/venda", CaixaController.registrarVenda);

router.post("/", CaixaController.create);
router.post("/login", CaixaController.login);

module.exports = router;    