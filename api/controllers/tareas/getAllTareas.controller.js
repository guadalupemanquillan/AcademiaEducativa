const {
  getAllTareasService,
} = require("../../services/tareas/getAllTareas.service");

exports.getAllTareasController = async (req, res) => {
  try {
    const { usuarioId, page, limit } = req.query || {};
    const result = await getAllTareasService({ usuarioId, page, limit });
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Error al obtener las tareas",
      error: error.message,
    });
  }
};
