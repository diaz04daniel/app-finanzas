import { db } from './db'
import type { Categoria, GastoFijo, MedioPago, Movimiento } from './tipos'

const FORMATO = 1

export interface Respaldo {
  app: 'app-finanzas'
  formato: number
  exportadoEn: string
  datos: {
    movimientos: Movimiento[]
    categorias: Categoria[]
    gastosFijos: GastoFijo[]
    mediosPago: MedioPago[]
  }
}

export async function crearRespaldo(): Promise<Respaldo> {
  const [movimientos, categorias, gastosFijos, mediosPago] = await Promise.all([
    db.movimientos.toArray(),
    db.categorias.toArray(),
    db.gastosFijos.toArray(),
    db.mediosPago.toArray(),
  ])
  return {
    app: 'app-finanzas',
    formato: FORMATO,
    exportadoEn: new Date().toISOString(),
    datos: { movimientos, categorias, gastosFijos, mediosPago },
  }
}

const esTexto = (x: unknown): x is string => typeof x === 'string' && x.length > 0
const esEntero = (x: unknown): x is number => Number.isInteger(x)
const esFecha = (x: unknown) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x)

function revisar<T>(lista: unknown, nombre: string, valido: (x: Record<string, unknown>) => boolean): T[] {
  if (!Array.isArray(lista)) throw new Error(`Falta la lista de ${nombre}.`)
  const ids = new Set<string>()
  lista.forEach((x, i) => {
    if (typeof x !== 'object' || x === null || !valido(x as Record<string, unknown>)) {
      throw new Error(`El registro ${i + 1} de ${nombre} no es válido.`)
    }
    const id = (x as { id: string }).id
    if (ids.has(id)) throw new Error(`Hay ${nombre} con el id repetido "${id}".`)
    ids.add(id)
  })
  return lista as T[]
}

/** Comprueba que el JSON sea una copia de esta app antes de tocar los datos. */
export function validarRespaldo(json: unknown): Respaldo {
  const r = json as Partial<Respaldo> | null
  if (!r || typeof r !== 'object' || r.app !== 'app-finanzas' || !r.datos) {
    throw new Error('El archivo no es una copia de seguridad de esta app.')
  }
  if (!esEntero(r.formato) || r.formato > FORMATO) {
    throw new Error('La copia es de una versión más nueva de la app. Actualiza la app e inténtalo de nuevo.')
  }
  const d = r.datos
  revisar<Movimiento>(d.movimientos, 'movimientos', (m) =>
    esTexto(m.id) && (m.tipo === 'ingreso' || m.tipo === 'gasto') && esEntero(m.monto) && (m.monto as number) > 0 &&
    esFecha(m.fecha) && esTexto(m.categoriaId) && esTexto(m.medioPagoId) && esTexto(m.creadoEn),
  )
  revisar<Categoria>(d.categorias, 'categorías', (c) =>
    esTexto(c.id) && esTexto(c.nombre) && (c.tipo === 'ingreso' || c.tipo === 'gasto') && typeof c.activa === 'boolean',
  )
  revisar<GastoFijo>(d.gastosFijos, 'gastos fijos', (g) =>
    esTexto(g.id) && esTexto(g.nombre) && esEntero(g.montoEstimado) && esEntero(g.diaPago) &&
    esTexto(g.categoriaId) && esTexto(g.medioPagoId) && typeof g.activo === 'boolean',
  )
  revisar<MedioPago>(d.mediosPago, 'medios de pago', (m) => esTexto(m.id) && esTexto(m.nombre) && esTexto(m.clase) && typeof m.activo === 'boolean')
  if (d.categorias.length === 0) throw new Error('La copia no tiene categorías.')
  return r as Respaldo
}

/** Reemplaza todos los datos por los de la copia. Es atómico: si algo falla, no cambia nada. */
export async function restaurarRespaldo(r: Respaldo): Promise<void> {
  await db.transaction('rw', [db.movimientos, db.categorias, db.gastosFijos, db.mediosPago], async () => {
    await Promise.all([db.movimientos.clear(), db.categorias.clear(), db.gastosFijos.clear(), db.mediosPago.clear()])
    await db.categorias.bulkAdd(r.datos.categorias)
    await db.mediosPago.bulkAdd(r.datos.mediosPago)
    await db.gastosFijos.bulkAdd(r.datos.gastosFijos)
    await db.movimientos.bulkAdd(r.datos.movimientos)
  })
}

function celda(valor: string | number | undefined): string {
  const t = valor === undefined ? '' : String(valor)
  return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}

/**
 * Movimientos en CSV para Excel o Numbers: separador ";" (configuración regional de Colombia)
 * y BOM para que las tildes se vean bien.
 */
export async function movimientosCSV(): Promise<string> {
  const { datos } = await crearRespaldo()
  const cat = new Map(datos.categorias.map((c) => [c.id, c]))
  const medio = new Map(datos.mediosPago.map((m) => [m.id, m.nombre]))
  const fijo = new Map(datos.gastosFijos.map((g) => [g.id, g.nombre]))

  const filas = [...datos.movimientos]
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.creadoEn.localeCompare(b.creadoEn))
    .map((m) => {
      const c = cat.get(m.categoriaId)
      const padre = c?.padreId ? cat.get(c.padreId) : undefined
      return [
        m.fecha,
        m.tipo,
        m.monto,
        padre?.nombre ?? c?.nombre,
        padre ? c?.nombre : '',
        m.naturaleza ?? '',
        medio.get(m.medioPagoId),
        m.gastoFijoId ? fijo.get(m.gastoFijoId) : '',
        m.nota,
      ]
        .map(celda)
        .join(';')
    })

  const encabezado = 'fecha;tipo;monto;categoria;subcategoria;naturaleza;medio_pago;gasto_fijo;nota'
  return '﻿' + [encabezado, ...filas].join('\r\n') + '\r\n'
}
