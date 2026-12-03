import type { Comprobante } from '../lib/comprobante'
import { db } from './db'

export interface Sugerencia {
  medioPagoId?: string
  /** Categoría usada la última vez con la misma contraparte. */
  categoriaId?: string
  /** Movimientos ya guardados con el mismo tipo, monto y fecha. */
  posiblesDuplicados: number
}

/** Completa lo que el texto del banco no dice, a partir de los datos guardados. */
export async function sugerirParaComprobante(c: Comprobante, fecha: string): Promise<Sugerencia> {
  const medios = (await db.mediosPago.toArray()).filter((m) => m.activo)
  const medio = c.credito
    ? (medios.find((m) => m.clase === 'credito' && /bancolombia/i.test(m.nombre)) ?? medios.find((m) => m.clase === 'credito'))
    : (medios.find((m) => m.clase !== 'credito' && /bancolombia/i.test(m.nombre)) ?? medios.find((m) => m.clase === 'debito'))

  let categoriaId: string | undefined
  if (c.contraparte) {
    const buscado = c.contraparte.toLowerCase()
    const anteriores = await db.movimientos
      .filter((m) => m.tipo === c.tipo && !!m.nota && m.nota.toLowerCase().includes(buscado))
      .toArray()
    anteriores.sort((a, b) => b.fecha.localeCompare(a.fecha))
    categoriaId = anteriores[0]?.categoriaId
  }

  const posiblesDuplicados = await db.movimientos
    .where('fecha')
    .equals(fecha)
    .filter((m) => m.tipo === c.tipo && m.monto === c.monto)
    .count()

  return { medioPagoId: medio?.id, categoriaId, posiblesDuplicados }
}
