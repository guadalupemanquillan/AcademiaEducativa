const User = require("../../models/user.model");
const bcrypt = require("bcrypt");

exports.createNewUserService = async (req) => {
  const { nombre, nombreCompleto, roles, password, empresa } = req.body;

  const nombreTrim = typeof nombre === 'string' ? nombre.trim() : '';
  const nombreCompletoTrim = typeof nombreCompleto === 'string' ? nombreCompleto.trim() : '';

  if (!nombreTrim && !nombreCompletoTrim) {
    const err = new Error("Debe indicar nombre o nombre completo");
    err.statusCode = 400;
    throw err;
  }

  if (!password) {
    const err = new Error("La contraseña es requerida");
    err.statusCode = 400;
    throw err;
  }

  if (!empresa || !String(empresa).trim()) {
    const err = new Error("La empresa es requerida");
    err.statusCode = 400;
    throw err;
  }

  if (nombreTrim) {
    if (nombreTrim.length < 3) {
      const err = new Error("El nombre de usuario debe tener al menos 3 caracteres");
      err.statusCode = 400;
      throw err;
    }
    const existingByNombre = await User.findOne({ nombre: nombreTrim });
    if (existingByNombre) {
      const err = new Error("Ya existe un usuario con el mismo nombre");
      err.statusCode = 400;
      throw err;
    }
  } else if (nombreCompletoTrim) {
    if (nombreCompletoTrim.length < 3) {
      const err = new Error("El nombre completo debe tener al menos 3 caracteres");
      err.statusCode = 400;
      throw err;
    }
    const existingByNombreCompleto = await User.findOne({ nombreCompleto: nombreCompletoTrim });
    if (existingByNombreCompleto) {
      const err = new Error("Ya existe un usuario con el mismo nombre completo");
      err.statusCode = 400;
      throw err;
    }
  }

  const saltRounds = 10;
  const encryptedPassword = await bcrypt.hash(password, saltRounds);

  const userDoc = new User({
    nombre: nombreTrim || undefined,
    nombreCompleto: nombreCompletoTrim || undefined,
    roles: roles === 'editor' ? 'editor' : 'usuario',
    empresa: empresa || undefined,
    password: encryptedPassword,
  });

  const savedUser = await userDoc.save();
  return savedUser;
};
