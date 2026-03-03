const User = require('../../models/user.model');

exports.getOneUserService = async (id) => {
  const user = await User.findById(id)
    .select('-password')
    .populate({
      path: 'logros',
      match: { isDeleted: { $ne: true } }
    });
  
  // Si no se encuentra el usuario, devolver null
  if (!user) {
    return null;
  }
  
  if (user && (user.empresa || user.cuentaWhatsapp)) {
    const Categoria = require('../../models/categoria.model');
    
    // Construir filtro para categorías
    const categoriaFilter = { isDeleted: { $ne: true } };
    
    // Filtrar por empresa si existe
    if (user.empresa) {
      categoriaFilter.empresa = new RegExp('^' + String(user.empresa).trim() + '$', 'i');
    }
    
    // Filtrar por cuentaWhatsapp si existe
    if (user.cuentaWhatsapp) {
      categoriaFilter.cuentaWhatsapp = new RegExp('^' + String(user.cuentaWhatsapp).trim() + '$', 'i');
    }
    
    const categorias = await Categoria.find(categoriaFilter).select('nombre');
    
    user.categoriasEmpresa = categorias.map(cat => ({
      _id: cat._id.toString(),
      nombre: cat.nombre
    }));
  }
  
  const userPlain = user.toObject ? user.toObject() : user;
  
  if (user.categoriasEmpresa) {
    userPlain.categoriasEmpresa = user.categoriasEmpresa;
  }
  
  return userPlain;
};
 



