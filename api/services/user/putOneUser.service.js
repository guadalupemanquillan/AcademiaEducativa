const User = require('../../models/user.model');
const bcrypt = require('bcrypt');

exports.putOneUserService = async (id, data) => {
  const updateData = { ...data };

  // Si se envía el campo password:
  if (Object.prototype.hasOwnProperty.call(updateData, 'password')) {
    const incomingPassword = String(updateData.password || '').trim();

    // Si está vacío, lanzar error (front debe no enviarlo si no cambia)
    if (!incomingPassword) {
      const err = new Error('La contraseña no puede ser vacía');
      err.statusCode = 400;
      throw err;
    } else {
      // Si tiene valor, encriptar antes de guardar
      const saltRounds = 10;
      const encrypted = await bcrypt.hash(incomingPassword, saltRounds);
      updateData.password = encrypted;
    }
  }

  const updatedUser = await User.findByIdAndUpdate(id, updateData, { new: true });
  return updatedUser;
};