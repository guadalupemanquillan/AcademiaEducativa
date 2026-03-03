const {
  getAllLogrosService,
} = require("../../services/logros/getAllLogros.service");

exports.getAllLogrosController = async (req, res) => {
  try {
    const result = await getAllLogrosService(req);
    return res.status(200).json(result);
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Error al obtener los logros",
      details: error.message,
    });
  }
};
