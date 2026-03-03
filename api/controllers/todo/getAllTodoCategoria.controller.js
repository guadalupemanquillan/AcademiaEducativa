const Todo = require("../../models/todo.model");
const Categoria = require("../../models/categoria.model");
const { getDescendantCategoryIds } = require("../../services/categoria/getDescendantCategoryIds.service");

const getAllTodoCategoriaController = async (req, res) => {
  try {
    const { categoriaId } = req.params;

    if (!categoriaId) {
      return res.status(400).json({
        error: "ID de categoría es requerido"
      });
    }

    const categoria = await Categoria.findById(categoriaId);
    if (!categoria) {
      return res.status(404).json({
        error: "Categoría no encontrada"
      });
    }

    const ids = await getDescendantCategoryIds(categoriaId);
    const todos = await Todo.find({ 
      categoriaId: { $in: ids },
      activo: true 
    }).populate('categoriaId', 'nombre');

    res.status(200).json({
      success: true,
      data: todos,
      categoria: categoria.nombre,
      total: todos.length
    });

  } catch (error) {
    console.error("Error al obtener todos por categoría:", error);
    res.status(500).json({
      error: "Error interno del servidor"
    });
  }
};

module.exports = { getAllTodoCategoriaController };
