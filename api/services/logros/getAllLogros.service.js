const Logros = require("../../models/logros.model");

exports.getAllLogrosService = async (req) => {
  const page = Math.max(parseInt(req.query?.page, 10) || 1, 1);
  const limit = Math.max(Math.min(parseInt(req.query?.limit, 10) || 10, 100), 1);
  const q = String(req.query?.q || '').trim();
  const usuarioId = String(req.query?.usuarioId || '').trim();
  const groupBy = String(req.query?.groupBy || '').trim();

  const criteria = { isDeleted: { $ne: true } };
  if (q) {
    criteria.nombre = { $regex: q, $options: 'i' };
  }
  if (usuarioId) {
    criteria.usuarioId = usuarioId;
  }

  // Agrupar por usuario si se solicita
  if (groupBy === 'usuario') {
    const pipeline = [
      { $match: criteria },
      { $lookup: { from: 'users', localField: 'usuarioId', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: '$usuarioId',
          nombreUsuario: {
            $first: {
              $ifNull: ['$user.nombreCompleto', { $ifNull: ['$user.nombre', 'Usuario'] }]
            }
          },
          logros: {
            $push: {
              _id: '$_id',
              nombre: '$nombre',
              iconoUrl: '$iconoUrl',
              createdAt: '$createdAt',
              updatedAt: '$updatedAt'
            }
          },
          totalLogros: { $sum: 1 }
        }
      },
      { $sort: { totalLogros: -1, nombreUsuario: 1 } },
      {
        $facet: {
          data: [ { $skip: (page - 1) * limit }, { $limit: limit } ],
          meta: [ { $count: 'total' } ]
        }
      }
    ];

    const result = await Logros.aggregate(pipeline).exec();
    const data = (result[0]?.data || []).map(g => ({
      usuarioId: g._id,
      nombreUsuario: g.nombreUsuario,
      totalLogros: g.totalLogros,
      logros: g.logros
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

  // Lista plana (sin agrupar)
  const total = await Logros.countDocuments(criteria);
  const logros = await Logros.find(criteria)
    .populate('usuarioId', 'nombreCompleto nombre email')
    .skip((page - 1) * limit)
    .limit(limit)
    .exec();

  return {
    data: logros,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1
    }
  };
};
