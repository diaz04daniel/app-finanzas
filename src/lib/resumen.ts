import { ID_CATEGORIA_AHORRO } from '../db/semilla'
import type { Categoria, MedioPago, Movimiento } from '../db/tipos'

export interface Linea {
  id: string
  nombre: string
  total: number
}

export interface GrupoCategoria extends Linea {
  color?: string
  icono?: string
  subcategorias: Linea[]
}

export interface Resumen {
  ingresos: number
  /** Gastos sin contar el ahorro. */
  gastos: number
  fijos: number
  variables: number
  ahorro: number
  /** ingresos − gastos − ahorro: lo que queda libre. */
  libre: number
  /** Gastos (sin ahorro) agrupados por categoría principal, de mayor a menor. */
  porCategoria: GrupoCategoria[]
  /** Todas las salidas (gastos + ahorro) por medio de pago, de mayor a menor. */
  porMedio: Linea[]
}

export function calcularResumen(movs: Movimiento[], categorias: Categoria[], medios: MedioPago[]): Resumen {
  const cat = new Map(categorias.map((c) => [c.id, c]))
  const padreDe = (id: string) => cat.get(id)?.padreId ?? id

  let ingresos = 0
  let gastos = 0
  let fijos = 0
  let ahorro = 0
  const grupos = new Map<string, Map<string, number>>()
  const medio = new Map<string, number>()

  for (const m of movs) {
    if (m.tipo === 'ingreso') {
      ingresos += m.monto
      continue
    }
    medio.set(m.medioPagoId, (medio.get(m.medioPagoId) ?? 0) + m.monto)
    const padre = padreDe(m.categoriaId)
    if (padre === ID_CATEGORIA_AHORRO) {
      ahorro += m.monto
      continue
    }
    gastos += m.monto
    if (m.naturaleza === 'fijo') fijos += m.monto
    const subs = grupos.get(padre) ?? new Map<string, number>()
    subs.set(m.categoriaId, (subs.get(m.categoriaId) ?? 0) + m.monto)
    grupos.set(padre, subs)
  }

  const porTotal = (a: Linea, b: Linea) => b.total - a.total
  const porCategoria: GrupoCategoria[] = [...grupos].map(([padreId, subs]) => {
    const p = cat.get(padreId)
    const subcategorias = [...subs].map(([id, total]) => ({ id, nombre: cat.get(id)?.nombre ?? 'Sin categoría', total })).sort(porTotal)
    return {
      id: padreId,
      nombre: p?.nombre ?? 'Sin categoría',
      color: p?.color,
      icono: p?.icono,
      total: subcategorias.reduce((s, x) => s + x.total, 0),
      subcategorias,
    }
  })
  porCategoria.sort(porTotal)

  const nombreMedio = new Map(medios.map((x) => [x.id, x.nombre]))
  const porMedio = [...medio].map(([id, total]) => ({ id, nombre: nombreMedio.get(id) ?? 'Sin medio', total })).sort(porTotal)

  return {
    ingresos,
    gastos,
    fijos,
    variables: gastos - fijos,
    ahorro,
    libre: ingresos - gastos - ahorro,
    porCategoria,
    porMedio,
  }
}

/** Variación porcentual redondeada; null si no hay base para comparar. */
export function variacion(actual: number, anterior: number): number | null {
  if (!anterior) return null
  return Math.round(((actual - anterior) / anterior) * 100)
}
