import { db } from './db'
import type { Movimiento } from './tipos'

export type MovimientoNuevo = Omit<Movimiento, 'id' | 'creadoEn'>

export async function agregarMovimiento(datos: MovimientoNuevo): Promise<string> {
  if (!Number.isInteger(datos.monto) || datos.monto <= 0) {
    throw new Error('El monto debe ser un entero mayor que cero')
  }
  const movimiento: Movimiento = {
    ...datos,
    naturaleza: datos.tipo === 'gasto' ? (datos.naturaleza ?? 'variable') : undefined,
    nota: datos.nota?.trim() || undefined,
    id: crypto.randomUUID(),
    creadoEn: new Date().toISOString(),
  }
  await db.movimientos.add(movimiento)
  return movimiento.id
}

export async function borrarMovimiento(id: string): Promise<void> {
  await db.movimientos.delete(id)
}

/** Movimientos de un mes ("AAAA-MM"), del más reciente al más antiguo. */
export async function movimientosDelMes(mes: string): Promise<Movimiento[]> {
  const lista = await db.movimientos.where('fecha').startsWith(mes).toArray()
  return lista.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creadoEn.localeCompare(a.creadoEn))
}
