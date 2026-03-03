const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const User = require("../../models/user.model");
require("dotenv").config();

function normalizeEmpresa(input) {
  const lower = input.toLowerCase();
  if (lower === "tramitex") return "tramitex";
  if (lower === "tramideudas") return "tramideudas";
  if (lower === "admin") return "admin";
  return null;
}

exports.autoAuthService = async (req) => {
  // Obtener parámetros tanto del body (POST) como de query (GET) de forma segura
  const user = String((req.body && req.body.user) || (req.query && req.query.user) || "").trim();
  const pass = String((req.body && req.body.pass) || (req.query && req.query.pass) || "").trim();
  const empresaRaw = String((req.body && req.body.empresa) || (req.query && req.query.empresa) || "").trim(); 
  const cuentaWhatsapp = String((req.body && req.body.cuentaWhatsapp) || (req.query && req.query.cuentaWhatsapp) || "").trim();
  const role = String((req.body && req.body.role) || (req.query && req.query.role) || "usuario").trim();

  console.log('🔐 [AUTO-AUTH] Inicio de auto-autenticación:', { 
    user, 
    empresaRaw: empresaRaw || 'no especificada', 
    cuentaWhatsapp: cuentaWhatsapp || 'no especificada',
    role,
    method: req.method 
  });

  // Si NO viene empresa, es administrador
  const isAdminUser = !empresaRaw;
  console.log('👤 [AUTO-AUTH] Es usuario admin (sin empresa):', isAdminUser);

  const empresa = empresaRaw ? normalizeEmpresa(empresaRaw) : "admin";
  console.log('🏢 [AUTO-AUTH] Empresa normalizada:', empresa || 'ninguna');

  if (!user || !pass) {
    console.log('❌ [AUTO-AUTH] Faltan parámetros user o pass');
    const err = new Error("Faltan parámetros user o pass");
    err.statusCode = 400;
    throw err;
  }

  if (user.length < 3) {
    console.log('❌ [AUTO-AUTH] Usuario muy corto (< 3 caracteres)');
    const err = new Error("El nombre de usuario debe tener al menos 3 caracteres");
    err.statusCode = 400;
    throw err;
  }

  // Buscar usuario existente PRIMERO
  const existing = await User.findOne({ nombre: user });
  console.log('🔍 [AUTO-AUTH] Usuario existente encontrado:', existing ? 'SI' : 'NO');
  
  if (existing) {
    console.log('🔄 [AUTO-AUTH] Autenticando usuario existente:', { nombre: existing.nombre, empresa: existing.empresa, roles: existing.roles });
    let isMatch = false;
    let needsPasswordUpdate = false;

    try {
      // Intentar comparar con bcrypt (contraseña encriptada)
      isMatch = await bcrypt.compare(pass, existing.password);
      console.log('🔑 [AUTO-AUTH] Comparación bcrypt:', isMatch ? 'EXITOSA' : 'FALLIDA');
    } catch (bcryptError) {
      // Si bcrypt falla, la contraseña podría no estar encriptada
      console.log('⚠️ [AUTO-AUTH] Error en bcrypt, contraseña podría no estar encriptada');
      isMatch = false;
    }

    // Si no coincide con bcrypt, intentar comparación directa (contraseña sin encriptar)
    if (!isMatch && pass === existing.password) {
      isMatch = true;
      needsPasswordUpdate = true;
      console.log('🔓 [AUTO-AUTH] Contraseña sin encriptar detectada, se actualizará');
    }

    if (!isMatch) {
      console.log('❌ [AUTO-AUTH] Credenciales incorrectas');
      const err = new Error("Credenciales incorrectas");
      err.statusCode = 401;
      throw err;
    }

    // Si la contraseña no estaba encriptada, actualizarla
    if (needsPasswordUpdate) {
      try {
        const hashedPassword = await bcrypt.hash(pass, 10);
        await User.findByIdAndUpdate(existing._id, { password: hashedPassword });
        console.log(`Contraseña actualizada a encriptada para usuario: ${user}`);
      } catch (updateError) {
        console.error("Error al actualizar contraseña:", updateError);
        // No lanzar error, permitir que el login continue
      }
    }

    const authToken = jwt.sign(
      {
        id: existing._id,
        role: existing.roles,
        empresa: existing.empresa || "admin",
        cuentaWhatsapp: existing.cuentaWhatsapp || "",
      },
      process.env.SECRET_KEY,
      { expiresIn: "12h" }
    );
    console.log('✅ [AUTO-AUTH] Token generado para usuario existente:', user);

    // Si es una petición GET (desde el header), redirigir a la academia
    if (req.method === 'GET') {
      console.log('🔀 [AUTO-AUTH] Redirigiendo a academia (método GET)');
      return { 
        redirect: true, 
        url: `http://localhost:8082/academia?token=${authToken}` 
      };
    }

    console.log('✅ [AUTO-AUTH] Usuario autenticado exitosamente');
    return { message: "Usuario autenticado", token: authToken };
  }

  // Usuario no existe, registrar
  console.log('➕ [AUTO-AUTH] Usuario no existe, procediendo a registrar');
  
  // Si viene empresa (no es admin), validar que sea correcta
  if (!isAdminUser && !empresa) {
    console.log('❌ [AUTO-AUTH] Empresa inválida para nuevo usuario');
    const err = new Error(
      "Empresa inválida. Solo se permiten tramideudas, tramitex o admin."
    );
    err.statusCode = 400;
    throw err;
  }

  let assignedRole = "usuario";
  if (role === "editor" || isAdminUser) {
    assignedRole = "editor";
  }
  console.log('👤 [AUTO-AUTH] Rol asignado:', assignedRole);

  // Asignar empresa: si es admin (no vino empresa) = "admin", sino la empresa normalizada
  const empresaFinal = isAdminUser ? "admin" : empresa;
  console.log('🏢 [AUTO-AUTH] Empresa final asignada:', empresaFinal);

  try {
    const hashedPassword = await bcrypt.hash(pass, 10);
    const newUser = await User.create({
      nombre: user,
      roles: assignedRole,
      empresa: empresaFinal,
      cuentaWhatsapp: cuentaWhatsapp,
      password: hashedPassword,
    });
    console.log('✅ [AUTO-AUTH] Nuevo usuario creado:', { nombre: newUser.nombre, empresa: newUser.empresa, roles: newUser.roles });

    const authToken = jwt.sign(
      { id: newUser._id, role: newUser.roles, empresa: newUser.empresa || "", cuentaWhatsapp: newUser.cuentaWhatsapp || "" },
      process.env.SECRET_KEY,
      { expiresIn: "12h" }
    );
    console.log('✅ [AUTO-AUTH] Token generado para nuevo usuario:', user);

    // Si es una petición GET (desde el header), redirigir a la academia
    if (req.method === 'GET') {
      console.log('🔀 [AUTO-AUTH] Redirigiendo a academia (método GET)');
      return { 
        redirect: true, 
        url: `http://localhost:8082/academia?token=${authToken}` 
      };
    }

    console.log('✅ [AUTO-AUTH] Usuario registrado exitosamente');
    return { message: "Usuario registrado exitosamente", token: authToken };
  } catch (createError) {
    console.error("❌ [AUTO-AUTH] Error al crear usuario:", createError);
    const err = new Error("Error al registrar usuario");
    err.statusCode = 500;
    throw err;
  }
};