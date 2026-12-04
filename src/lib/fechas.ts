const dos = (n: number) => String(n).padStart(2, '0')

/** Fecha local de hoy como "AAAA-MM-DD" (sin pasar por UTC, para evitar desfases). */
export function hoy(): string {
  const d = new Date()
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

/** Fecha-hora ISO → "AAAA-MM-DD" en la hora local del teléfono. */
export function fechaLocal(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

/** Mes de una fecha "AAAA-MM-DD" como "AAAA-MM". */
export function mesDe(fecha: string): string {
  return fecha.slice(0, 7)
}

/** Suma (o resta) meses a "AAAA-MM". */
export function moverMes(mes: string, delta: number): string {
  const [a, m] = mes.split('-').map(Number)
  const d = new Date(a, m - 1 + delta, 1)
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}`
}

export function diasDelMes(mes: string): number {
  const [a, m] = mes.split('-').map(Number)
  return new Date(a, m, 0).getDate()
}

/**
 * Fecha por defecto para registrar algo en un mes: hoy si es el mes actual;
 * si no, el día indicado (o el 1) ajustado al largo del mes.
 */
export function fechaParaMes(mes: string, dia = 1): string {
  if (mes === mesDe(hoy())) return hoy()
  return `${mes}-${dos(Math.min(Math.max(dia, 1), diasDelMes(mes)))}`
}

/** "2026-12" → "diciembre de 2026" */
export function nombreMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number)
  return new Date(a, m - 1, 1).toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })
}

/** "2026-11" → "nov" */
export function mesCorto(mes: string): string {
  const [a, m] = mes.split('-').map(Number)
  return new Date(a, m - 1, 1).toLocaleDateString('es-CO', { month: 'short' }).replace('.', '')
}

/** "2026-12-05" → "vie, 5 dic" */
export function fechaCorta(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' })
}
