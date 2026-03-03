const Test = require("../../models/test.model");
const Categoria = require("../../models/categoria.model");

const getAllTestCategoriaController = async (req, res) => {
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

    const tests = await Test.find({ 
      categoriaId: categoriaId,
      isDeleted: false 
    }).populate('categoriaId', 'nombre');

    res.status(200).json({
      success: true,
      data: tests,
      categoria: categoria.nombre,
      total: tests.length
    });

  } catch (error) {
    console.error("Error al obtener tests por categoría:", error);
    res.status(500).json({
      error: "Error interno del servidor"
    });
  }
};

module.exports = { getAllTestCategoriaController };
