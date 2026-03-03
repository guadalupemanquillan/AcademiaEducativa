const Video = require("../../models/video.model");

exports.getAllVideoService = async (req) => {
  const page = Math.max(parseInt(req?.query?.page, 10) || 1, 1);
  const limit = Math.max(Math.min(parseInt(req?.query?.limit, 10) || 10, 100), 1);
  const categoriaId = String(req?.query?.categoriaId || '').trim();

  const criteria = {};
  if (categoriaId) criteria.categoriaId = categoriaId;

  const total = await Video.countDocuments(criteria);
  const items = await Video.find(criteria)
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
};
