import { db } from './db'
import { agregarMovimiento } from './movimientos'
import type { GastoFijo, Movimiento } from './tipos'
import { fechaParaMes, hoy, mesDe } from '../lib/fechas'

export type GastoFijoDatos = Omit<GastoFijo, 'id' | 'activo' | 'desdeMes'>

function validar(d: GastoFijoDatos) {
  if (!d.nombre.trim()) throw new Error('Escribe un nombre.')
  if (!Number.isInteger(d.montoEstimado) || d.montoEstimado <= 0) throw new Error('El monto debe ser mayor que cero.')
  if (!Number.isInteger(d.diaPago) || d.diaPago < 1 || d.diaPago > 31) throw new Error('El día de pago va de 1 a 31.')
  if (!d.categoriaId) throw new Error('Elige una categoría.')
  if (!d.medioPagoId) throw new Error('Elige el medio de pago.')
}

export async function crearGastoFijo(d: GastoFijoDatos): Promise<string> {
  validar(d)
  const id = `gf-${crypto.randomUUID()}`
  await db.gastosFijos.add({ ...d, nombre: d.nombre.trim(), id, activo: true, desdeMes: mesDe(hoy()) })
  return id
}

export async function actualizarGastoFijo(id: string, d: GastoFijoDatos): Promise<void> {
  validar(d)
  await db.gastosFijos.update(id, { ...d, nombre: d.nombre.trim() })
}

/** Desactivar en vez de borrar: los movimientos ya pagados siguen apuntando a la plantilla. */
export async function cambiarActivoGastoFijo(id: string, activo: boolean): Promise<void> {
  await db.gastosFijos.update(id, { activo })
}

export interface Pendiente {
  gastoFijo: GastoFijo
  /** Fecha sugerida del pago dentro del mes. */
  fecha: string
}

export interface EstadoFijosMes {
  pendientes: Pendiente[]
  pagados: { gastoFijo: GastoFijo; movimiento: Movimiento }[]
}

/** Plantillas activas que aplican al mes, separadas en pagadas y pendientes. */
export async function estadoFijosDelMes(mes: string): Promise<EstadoFijosMes> {
  const [plantillas, movs] = await Promise.all([
    db.gastosFijos.toArray(),
    db.movimientos.where('fecha').startsWith(mes).toArray(),
  ])
  const pagoPorPlantilla = new Map(movs.filter((m) => m.gastoFijoId).map((m) => [m.gastoFijoId!, m]))

  const pendientes: Pendiente[] = []
  const pagados: EstadoFijosMes['pagados'] = []
  for (const gf of plantillas) {
    const pago = pagoPorPlantilla.get(gf.id)
    if (pago) {
      pagados.push({ gastoFijo: gf, movimiento: pago })
    } else if (gf.activo && (!gf.desdeMes || gf.desdeMes <= mes)) {
      pendientes.push({ gastoFijo: gf, fecha: fechaParaMes(mes, gf.diaPago) })
    }
  }
  pendientes.sort((a, b) => a.gastoFijo.diaPago - b.gastoFijo.diaPago)
  return { pendientes, pagados }
}

/** Registra el pago de una plantilla en el mes, con el monto real. */
export async function marcarPagado(gf: GastoFijo, mes: string, monto: number): Promise<string> {
  return agregarMovimiento({
    tipo: 'gasto',
    monto,
    fecha: fechaParaMes(mes, gf.diaPago),
    categoriaId: gf.categoriaId,
    medioPagoId: gf.medioPagoId,
    naturaleza: 'fijo',
    gastoFijoId: gf.id,
  })
}
