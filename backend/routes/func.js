const express = require("express");
const router = express.Router();

const funcController = require("../controllers/funcController");
const autenticar = require("../middlewares/autenticar");

router.post("/", autenticar, funcController.create);

router.get("/", autenticar, funcController.list);
router.get("/:cpf", autenticar, funcController.get);
router.put("/:cpf", autenticar, funcController.update);
router.delete("/:cpf", autenticar, funcController.remove);

module.exports = router;