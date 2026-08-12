export function calcularTotal(cantidad, precios) {
  if (!cantidad || cantidad <= 0) return 0;
  if (!precios || precios.length === 0) return 0;

  const tiers = [...precios]
    .map((p) => ({
      cantidad: Number(p.cantidad),
      total: Number(p.precio_total),
    }))
    .filter((p) => p.cantidad > 0 && p.total > 0)
    .sort((a, b) => a.cantidad - b.cantidad);

  if (tiers.length === 0) return 0;

  const exacto = tiers.find((t) => t.cantidad === cantidad);
  if (exacto) return exacto.total;

  let aplicable = null;
  for (const t of tiers) {
    if (t.cantidad <= cantidad) aplicable = t;
    else break;
  }

  if (!aplicable) aplicable = tiers[0];

  const unitario = aplicable.total / aplicable.cantidad;
  return Math.round(unitario * cantidad);
}

export function precioUnitario(cantidad, precios) {
  const total = calcularTotal(cantidad, precios);
  return cantidad > 0 ? total / cantidad : 0;
}