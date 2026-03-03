const { autoAuthService } = require('../../services/auth/autoAuth.service');

exports.autoAuthController = async (req, res) => {
  try {
    const result = await autoAuthService(req);
    
    // Si el servicio devuelve una redirección (para peticiones GET desde el header)
    if (result.redirect) {
      return res.redirect(result.url);
    }
    
    // Para peticiones POST normales, devolver JSON
    return res.status(200).json(result);
  } catch (error) {
    console.log('Error en autoAuthController:', error);
    
    // Mapear errores específicos a códigos de estado HTTP apropiados
    let statusCode = 500;
    let errorMessage = 'Error interno del servidor';
    
    if (error.statusCode) {
      statusCode = error.statusCode;
      errorMessage = error.message;
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    // Log del error para debugging
    console.log(`Error ${statusCode}: ${errorMessage}`);
    
    return res.status(statusCode).json({ 
      error: errorMessage,
      status: statusCode 
    });
  }
};