// Reglas de cierre de ventas.
// Una rifa se cierra si:
//   a) el admin la cerro manualmente, o
//   b) falta menos de 1 hora para el sorteo Y ya se alcanzo
//      el porcentaje minimo de boletos PAGADOS.

export function porcentajePagado(totalBoletos, boletosPagados) {
  if (!totalBoletos) return 0;
  return Math.round((boletosPagados / totalBoletos) * 100);
}

export function totalDeBoletos(rifa) {
  if (!rifa) return 0;
  return rifa.numero_final - rifa.numero_inicial + 1;
}

export function faltaMenosDeUnaHora(rifa) {
  if (!rifa?.fecha_sorteo) return false;
  const sorteo = new Date(rifa.fecha_sorteo).getTime();
  const ahora = Date.now();
  return sorteo - ahora <= 60 * 60 * 1000;
}

export function alcanzoMinimo(rifa, boletosPagados) {
  const total = totalDeBoletos(rifa);
  const minimo = rifa?.porcentaje_minimo ?? 90;
  return porcentajePagado(total, boletosPagados) >= minimo;
}

export function ventasCerradas(rifa, boletosPagados) {
  if (!rifa) return false;
  if (rifa.finalizada) return true;
  if (rifa.ventas_cerradas) return true;
  return faltaMenosDeUnaHora(rifa) && alcanzoMinimo(rifa, boletosPagados);
}

export function razonDeCierre(rifa, boletosPagados) {
  if (rifa?.finalizada) return "Esta rifa ya fue sorteada";
  if (rifa?.ventas_cerradas) return "Ventas cerradas por el organizador";
  if (faltaMenosDeUnaHora(rifa) && alcanzoMinimo(rifa, boletosPagados))
    return "Ventas cerradas, el sorteo esta por comenzar";
  return "";
}

// Aviso para cuando llego la hora pero NO se junto el minimo.
export function sorteoPospuesto(rifa, boletosPagados) {
  if (!rifa || rifa.finalizada || rifa.ventas_cerradas) return false;
  if (!rifa.fecha_sorteo) return false;
  const yaPaso = new Date(rifa.fecha_sorteo).getTime() <= Date.now();
  return yaPaso && !alcanzoMinimo(rifa, boletosPagados);
}