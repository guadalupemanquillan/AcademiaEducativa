const Video = require("../../models/video.model");
const Categoria = require("../../models/categoria.model");
const { getDescendantCategoryIds } = require("../../services/categoria/getDescendantCategoryIds.service");

const getAllVideoCategoriaController = async (req, res) => {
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
    const videos = await Video.find({ categoriaId: { $in: ids } }).populate('categoriaId', 'nombre');

    res.status(200).json({
      success: true,
      data: videos,
      categoria: categoria.nombre,
      total: videos.length
    });

  } catch (error) {
    console.error("Error al obtener videos por categoría:", error);
    res.status(500).json({
      error: "Error interno del servidor"
    });
  }
};

module.exports = { getAllVideoCategoriaController };
