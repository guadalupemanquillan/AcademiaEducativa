const Tareas = require("../../models/tareas.model");
const Categoria = require("../../models/categoria.model");

const getAllTareasCategoriaController = async (req, res) => {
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
    const tareas = await Tareas.find({}).populate('usuarioId', 'nombre email');

    res.status(200).json({
      success: true,
      data: tareas,
      categoria: categoria.nombre,
      total: tareas.length
    });

  } catch (error) {
    console.error("Error al obtener tareas por categoría:", error);
    res.status(500).json({
      error: "Error interno del servidor"
    });
  }
};

module.exports = { getAllTareasCategoriaController };
