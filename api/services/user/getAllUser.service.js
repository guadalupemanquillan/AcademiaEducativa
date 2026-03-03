const User = require('../../models/user.model');
const Categoria = require('../../models/categoria.model');

exports.getAllUserService = async (options = {}) => {
  const page = Math.max(parseInt(options.page, 10) || 1, 1);
  const limit = Math.max(Math.min(parseInt(options.limit, 10) || 10, 100), 1);
  const q = String(options.q || '').trim();
  const role = String(options.role || '').trim();
  const empresa = String(options.empresa || '').trim();

  const criteria = {};
  if (q) {
    criteria.$or = [
      { nombre: { $regex: q, $options: 'i' } },
      { nombreCompleto: { $regex: q, $options: 'i' } },
    ];
  }
  if (role) {
    criteria.roles = role;
  }
  if (empresa) {
    criteria.empresa = { $regex: `^${empresa}$`, $options: 'i' };
  }

  const total = await User.countDocuments(criteria);

  const users = await User.find(criteria)
    .select('-password')
    .populate({
      path: 'logros',
      match: { isDeleted: { $ne: true } }
    })
    .skip((page - 1) * limit)
    .limit(limit)
    .exec();

  return {
    data: users,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1
    }
  };
};


