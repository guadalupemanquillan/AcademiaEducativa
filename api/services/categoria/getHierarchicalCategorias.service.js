const Categoria = require("../../models/categoria.model");

exports.getHierarchicalCategoriasService = async (query = {}) => {
  const { empresa } = query;

  const filter = { isDeleted: { $ne: true } };
  if (empresa) {
    filter.empresa = new RegExp(`^${empresa}$`, 'i');
  }

  // Obtener todas las categorías
  const categorias = await Categoria.find(filter).sort({ nombre: 1 });

  // Separar categorías padre e hijas
  const categoriasPadre = categorias.filter(cat => !cat.categoriaPadre);
  const categoriasHijas = categorias.filter(cat => cat.categoriaPadre);

  // Organizar jerárquicamente
  const categoriasOrganizadas = [];

  categoriasPadre.forEach(padre => {
    // Agregar la categoría padre (no seleccionable)
    categoriasOrganizadas.push({
      ...padre.toObject(),
      _id: padre._id,
      nombre: padre.nombre,
      categoriaPadre: null,
      jerarquia: 0,
      isParent: true,
      selectable: false
    });

    // Buscar y agregar subcategorías
    const subcategorias = categoriasHijas.filter(hija => 
      String(hija.categoriaPadre) === String(padre._id)
    );

    subcategorias.forEach(sub => {
      categoriasOrganizadas.push({
        ...sub.toObject(),
        _id: sub._id,
        nombre: `  └─ ${sub.nombre}`, // Indentación visual
        categoriaPadre: sub.categoriaPadre,
        jerarquia: sub.jerarquia,
        isParent: false,
        selectable: true
      });
    });
  });

  // Agregar categorías sin padre que no fueron procesadas
  const categoriasSinPadre = categoriasHijas.filter(hija => 
    !categoriasPadre.some(padre => String(padre._id) === String(hija.categoriaPadre))
  );

  categoriasSinPadre.forEach(cat => {
    categoriasOrganizadas.push({
      ...cat.toObject(),
      _id: cat._id,
      nombre: cat.nombre,
      categoriaPadre: cat.categoriaPadre,
      jerarquia: cat.jerarquia,
      isParent: false,
      selectable: true
    });
  });

  return categoriasOrganizadas;
};
