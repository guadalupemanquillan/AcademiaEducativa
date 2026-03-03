const Logros = require("../../models/logros.model");

exports.createNewLogrosService = async (req) => {
  const { nombre, iconoUrl } = req.body || {};
  if (!nombre || !iconoUrl) {
    throw new Error("Faltan datos requeridos para crear el logro");
  }
  const nuevoLogro = await Logros.create({ nombre, usuarioId: null, iconoUrl });
  return nuevoLogro;
};
