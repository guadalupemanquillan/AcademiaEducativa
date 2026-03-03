const { createNewTestService } = require("../../services/test/createNewTest.service");

exports.createNewTestController = async (req, res) => {
  try {
    const { empresa } = req.body;
    const userRole = req.user?.role;
    const userEmpresa = req.user?.empresa;

    if (!empresa) {
      return res.status(400).json({ 
        message: "La empresa es requerida para crear un test" 
      });
    }

    if (userRole === 'usuario' && empresa?.toLowerCase() !== String(userEmpresa || '').toLowerCase()) {
      return res.status(403).json({ 
        message: "No tienes permisos para crear tests para otras empresas" 
      });
    }

    const test = await createNewTestService(req.body);
    return res.status(201).json({
      message: "Test creado con éxito",
      data: test,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};