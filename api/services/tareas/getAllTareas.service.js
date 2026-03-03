const Tareas = require('../../models/tareas.model');

exports.getAllTareasService = async (filters = {}) => {
  const page = Math.max(parseInt(filters.page, 10) || 1, 1);
  const limit = Math.max(Math.min(parseInt(filters.limit, 10) || 10, 100), 1);
  const groupBy = String(filters.groupBy || '').trim();
  const validPrefixRegex = /^(Video visualizado:|Articulo leído:)/i;

  const query = {};
  if (filters.usuarioId) query.usuarioId = filters.usuarioId;
  query.tareaCompletada = { $regex: validPrefixRegex };

  if (groupBy === 'usuario') {
    const pipeline = [
      { $match: query },
      { $sort: { createdAt: -1 } },
      { $lookup: { from: 'users', localField: 'usuarioId', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$usuarioId',
          nombreUsuario: { $first: { $ifNull: ['$user.nombre', 'Usuario'] } },
          tareas: {
            $push: {
              _id: '$_id',
              tareaCompletada: '$tareaCompletada',
              createdAt: '$createdAt'
            }
          },
          totalTareas: { $sum: 1 }
        }
      },
      { $sort: { totalTareas: -1, nombreUsuario: 1 } },
      {
        $facet: {
          data: [ { $skip: (page - 1) * limit }, { $limit: limit } ],
          meta: [ { $count: 'total' } ]
        }
      }
    ];

    const result = await Tareas.aggregate(pipeline);
    const data = (result[0]?.data || []).map(g => ({
      usuarioId: g._id,
      nombreUsuario: g.nombreUsuario,
      totalTareas: g.totalTareas,
      tareas: g.tareas
    }));
    const totalGroups = (result[0]?.meta?.[0]?.total) || 0;

    return {
      data,
      meta: {
        page,
        limit,
        total: totalGroups,
        totalPages: Math.ceil(totalGroups / limit) || 1
      }
    };
  }

  const total = await Tareas.countDocuments(query);
  const tareas = await Tareas.find(query)
    .populate("usuarioId", "nombre")
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  return {
    data: tareas,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1
    }
  };
};
