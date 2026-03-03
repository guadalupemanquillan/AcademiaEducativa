const Articulo = require("../../models/articulo.model");

exports.getAllArticuloService = async (req) => {
  const page = Math.max(parseInt(req?.query?.page, 10) || 1, 1);
  const limit = Math.max(Math.min(parseInt(req?.query?.limit, 10) || 10, 100), 1);
  const categoriaId = String(req?.query?.categoriaId || '').trim();
  const q = String(req?.query?.q || '').trim();

  const criteria = {};
  if (categoriaId) criteria.categoriaId = categoriaId;
  if (q) {
    criteria.$or = [
      { titulo: { $regex: q, $options: 'i' } },
      { texto: { $regex: q, $options: 'i' } }
    ];
  }

  const total = await Articulo.countDocuments(criteria);
  const items = await Articulo.find(criteria)
    .populate("categoriaId", "nombre")
    .skip((page - 1) * limit)
    .limit(limit);

  return {
    data: items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1
    }
  };
}




