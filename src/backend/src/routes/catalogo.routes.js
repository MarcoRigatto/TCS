const express = require("express");
const catalogoController = require("../controllers/catalogo.controller");

const router = express.Router();

router.get("/busca", catalogoController.buscar);

module.exports = router;
