const Test = require("../../models/test.model");
const Categoria = require("../../models/categoria.model");

exports.getAllTestService = async (role = 'usuario', empresa = null) => {
  let query = { isDeleted: { $ne: true } };

  // Para usuarios, filtrar por categorías que pertenezcan a la empresa del usuario
  if (role === 'usuario' && empresa) {
    const categorias = await Categoria.find({ empresa: new RegExp(`^${empresa}$`, 'i') }, { _id: 1 }).lean();
    const categoriaIds = categorias.map(c => c._id);
    if (categoriaIds.length > 0) {
      query.categoriaId = { $in: categoriaIds };
    } else {
      // Si la empresa no tiene categorías asociadas, devolver vacío rápido
      return [];
    }
  }

  if (role === 'editor') {
    query = {}; // editores ven todos, incluidos inactivos
  }

  const tests = await Test.find(query).populate("logros");
  return tests;
};
