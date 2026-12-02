import { db } from './db'
import type { Movimiento } from './tipos'

export type MovimientoNuevo = Omit<Movimiento, 'id' | 'creadoEn'>

/** Valida y normaliza los datos editables de un movimiento. */
function normalizar(datos: MovimientoNuevo): MovimientoNuevo {
  if (!Number.isInteger(datos.monto) || datos.monto <= 0) {
    throw new Error('El monto debe ser un entero mayor que cero')
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha)) throw new Error('La fecha no es válida')
  const esGasto = datos.tipo === 'gasto'
  return {
    ...datos,
    naturaleza: esGasto ? (datos.naturaleza ?? 'variable') : undefined,
    gastoFijoId: esGasto ? datos.gastoFijoId : undefined,
    nota: datos.nota?.trim() || undefined,
  }
}

export async function agregarMovimiento(datos: MovimientoNuevo): Promise<string> {
  const movimiento: Movimiento = {
    ...normalizar(datos),
    id: crypto.randomUUID(),
    creadoEn: new Date().toISOString(),
  }
  await db.movimientos.add(movimiento)
  return movimiento.id
}

/** Reemplaza los datos editables; conserva id y creadoEn. Los campos que quedan vacíos se eliminan. */
export async function actualizarMovimiento(id: string, datos: MovimientoNuevo): Promise<void> {
  const actual = await db.movimientos.get(id)
  if (!actual) throw new Error('El movimiento ya no existe')
  await db.movimientos.put({ ...normalizar(datos), id, creadoEn: actual.creadoEn })
}

export async function borrarMovimiento(id: string): Promise<void> {
  await db.movimientos.delete(id)
}

/** Movimientos de un mes ("AAAA-MM"), del más reciente al más antiguo. */
export async function movimientosDelMes(mes: string): Promise<Movimiento[]> {
  const lista = await db.movimientos.where('fecha').startsWith(mes).toArray()
  return lista.sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creadoEn.localeCompare(a.creadoEn))
}
