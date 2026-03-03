const {
  getHierarchicalCategoriasService,
} = require("../../services/categoria/getHierarchicalCategorias.service");

exports.getHierarchicalCategoriasController = async (req, res) => {
  try {
    const { empresa } = req.query;
    const result = await getHierarchicalCategoriasService({ empresa });
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
