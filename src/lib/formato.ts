const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

const miles = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })

/** Formatea un monto entero en pesos colombianos. */
export function formatoCOP(monto: number): string {
  return cop.format(monto)
}

/** Texto escrito por el usuario → entero en pesos (solo dígitos). */
export function leerMonto(texto: string): number {
  const digitos = texto.replace(/\D/g, '')
  return digitos ? Number(digitos) : 0
}

/** Muestra un monto con separadores de miles mientras se escribe: 85000 → "85.000". */
export function montoEditable(monto: number): string {
  return monto ? miles.format(monto) : ''
}
