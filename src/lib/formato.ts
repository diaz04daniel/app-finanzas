const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

/** Formatea un monto entero en pesos colombianos. */
export function formatoCOP(monto: number): string {
  return cop.format(monto)
}
