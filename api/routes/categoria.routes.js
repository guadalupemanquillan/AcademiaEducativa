const express = require("express");
const categoriaRouter = express.Router();

const { authorizeRoles } = require("../middlewares/roles.middleware");
const { createNewCategoriaController } = require("../controllers/categoria/createNewCategoria.controller");

const {
  putOneCategoriaController,
} = require("../controllers/categoria/putOneCategoria.controllers");

const {
  getOneCategoriaController,
} = require("../controllers/categoria/getOneCategoria.controller");

const {
  getAllCategoriasController,
} = require("../controllers/categoria/getAllCategorias.controller");

const {
  getHierarchicalCategoriasController,
} = require("../controllers/categoria/getHierarchicalCategorias.controller");

const {
  deleteOneCategoriaController,
} = require("../controllers/categoria/deleteOneCategoria.controller");

// GET
categoriaRouter.get("/hierarchical", getHierarchicalCategoriasController);
categoriaRouter.get("/:id", getOneCategoriaController);
categoriaRouter.get("/", getAllCategoriasController);

// POST
categoriaRouter.post("/", authorizeRoles('editor'), createNewCategoriaController);

// PUT
categoriaRouter.put("/:id", authorizeRoles('editor'), putOneCategoriaController);

// DELETE
categoriaRouter.delete("/:id", authorizeRoles('editor'), deleteOneCategoriaController);

module.exports = categoriaRouter;
