const Categoria = require("../../models/categoria.model");

// Obtiene recursivamente los IDs de una categoría y todas sus descendientes
async function getDescendantCategoryIds(rootId) {
  const result = new Set();
  const queue = [String(rootId)];

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (!currentId || result.has(currentId)) continue;
    result.add(currentId);

    const children = await Categoria.find({ categoriaPadre: currentId }, { _id: 1 }).lean();
    for (const c of children) {
      const cid = String(c._id);
      if (!result.has(cid)) queue.push(cid);
    }
  }

  return Array.from(result);
}

module.exports = { getDescendantCategoryIds };


