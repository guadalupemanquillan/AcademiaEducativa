const { getAllUserService } = require("../../services/user/getAllUser.service");

exports.getAllUserController = async (req, res) => {
  try {
    const { page, limit, q, role, empresa } = req.query;
    const result = await getAllUserService({ page, limit, q, role, empresa });
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Error al obtener los usuarios",
      error: error.message,
    });
  }
};
