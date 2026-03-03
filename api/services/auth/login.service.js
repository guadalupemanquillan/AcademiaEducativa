const bcrypt = require("bcrypt");
const User = require("../../models/user.model");
require("dotenv").config();
const jwt = require("jsonwebtoken");

exports.loginService = async (req, res) => {
  const { username, password, empresa } = req.body;
  console.log('🔐 [LOGIN] Inicio de login:', { username, empresa: empresa || 'no especificada' });
 
  if (!username || !password) {
    console.log('❌ [LOGIN] Campos requeridos faltantes');
    throw new Error("Campos requeridos no entregados.");
  }

  const usuarioDB = await User.findOne({ nombre: username });
  console.log('🔍 [LOGIN] Usuario encontrado en DB:', usuarioDB ? 'SI' : 'NO');
  
  if (usuarioDB) {
    let isMatch = false;
    let needsPasswordUpdate = false;

    try {
      // Intentar comparar con bcrypt (contraseña encriptada)
      isMatch = await bcrypt.compare(password, usuarioDB.password);
      console.log('🔑 [LOGIN] Comparación bcrypt:', isMatch ? 'EXITOSA' : 'FALLIDA');
    } catch (bcryptError) {
      // Si bcrypt falla, la contraseña podría no estar encriptada
      console.log('⚠️ [LOGIN] Error en bcrypt, contraseña podría no estar encriptada');
      isMatch = false;
    }

    // Si no coincide con bcrypt, intentar comparación directa (contraseña sin encriptar)
    if (!isMatch && password === usuarioDB.password) {
      isMatch = true;
      needsPasswordUpdate = true;
      console.log('🔓 [LOGIN] Contraseña sin encriptar detectada, se actualizará');
    }

    if (!isMatch) {
      console.log('❌ [LOGIN] Contraseña incorrecta');
      throw new Error("Contraseña es incorrecta.");
    }

    // Si la contraseña no estaba encriptada, actualizarla
    if (needsPasswordUpdate) {
      try {
        const hashedPassword = await bcrypt.hash(password, 10);
        await User.findByIdAndUpdate(usuarioDB._id, { password: hashedPassword });
        console.log(`Contraseña actualizada a encriptada para usuario: ${username}`);
      } catch (updateError) {
        console.error("Error al actualizar contraseña:", updateError);
        // No lanzar error, permitir que el login continue
      }
    }
    
    const empresaNombre = usuarioDB.empresa || '';
    const isMacopiUser = String(usuarioDB?.nombre || '').trim().toLowerCase() === 'macopi';
    console.log('🏢 [LOGIN] Empresa usuario DB:', empresaNombre, '| Es Macopi:', isMacopiUser);

    // Política: validar empresa solo si se envía en el request
    const requested = typeof empresa === 'string' ? empresa.trim().toLowerCase() : '';
    const userEmpresa = String(empresaNombre).trim().toLowerCase();
    console.log('🏢 [LOGIN] Empresa solicitada:', requested || 'ninguna', '| Empresa usuario:', userEmpresa);
    
    // Si se envía empresa y no es macopi, debe coincidir con la empresa del usuario
    if (requested && !isMacopiUser) {
      if (requested !== userEmpresa) {
        console.log('❌ [LOGIN] Empresa no coincide');
        const err = new Error("Empresa incorrecta para el usuario");
        err.statusCode = 400;
        throw err;
      }
      console.log('✅ [LOGIN] Validación de empresa exitosa');
    }

    const token = jwt.sign(
      { id: usuarioDB._id, role: usuarioDB.roles, empresa: empresaNombre },
      process.env.SECRET_KEY,
      { expiresIn: "12h" }
    );
    console.log('✅ [LOGIN] Token generado exitosamente para:', username);

    return { token };
  }

  console.log('❌ [LOGIN] Credenciales incorrectas - usuario no encontrado');
  throw new Error("Credenciales incorrectas");
};
