import { db } from './db'
import type { Categoria, ClaseMedioPago, MedioPago, TipoMovimiento } from './tipos'

const mismoNombre = (a: string, b: string) => a.trim().toLocaleLowerCase('es') === b.trim().toLocaleLowerCase('es')

export interface CategoriaDatos {
  nombre: string
  tipo: TipoMovimiento
  padreId?: string
  color?: string
  icono?: string
}

/** Evita nombres vacíos o repetidos entre hermanas (mismo padre y tipo). */
async function validarCategoria(d: CategoriaDatos, idActual?: string) {
  if (!d.nombre.trim()) throw new Error('Escribe un nombre.')
  const hermanas = await db.categorias.where('tipo').equals(d.tipo).toArray()
  const repetida = hermanas.some((c) => c.id !== idActual && (c.padreId ?? '') === (d.padreId ?? '') && mismoNombre(c.nombre, d.nombre))
  if (repetida) throw new Error(`Ya existe "${d.nombre.trim()}" en este nivel.`)
}

export async function crearCategoria(d: CategoriaDatos): Promise<string> {
  await validarCategoria(d)
  const id = `${d.padreId ? 'sub' : 'cat'}-${crypto.randomUUID()}`
  await db.categorias.add({
    id,
    nombre: d.nombre.trim(),
    tipo: d.tipo,
    padreId: d.padreId,
    color: d.padreId ? undefined : d.color,
    icono: d.padreId ? undefined : d.icono?.trim() || undefined,
    activa: true,
  })
  return id
}

export async function actualizarCategoria(c: Categoria, cambios: Pick<Categoria, 'nombre' | 'color' | 'icono'>): Promise<void> {
  await validarCategoria({ ...c, ...cambios }, c.id)
  await db.categorias.update(c.id, {
    nombre: cambios.nombre.trim(),
    color: c.padreId ? undefined : cambios.color,
    icono: c.padreId ? undefined : cambios.icono?.trim() || undefined,
  })
}

/** Ocultar en vez de borrar, para no romper movimientos viejos. */
export async function cambiarActivaCategoria(id: string, activa: boolean): Promise<void> {
  await db.categorias.update(id, { activa })
}

export interface MedioDatos {
  nombre: string
  clase: ClaseMedioPago
}

async function validarMedio(d: MedioDatos, idActual?: string) {
  if (!d.nombre.trim()) throw new Error('Escribe un nombre.')
  const todos = await db.mediosPago.toArray()
  if (todos.some((m) => m.id !== idActual && mismoNombre(m.nombre, d.nombre))) {
    throw new Error(`Ya existe "${d.nombre.trim()}".`)
  }
}

export async function crearMedio(d: MedioDatos): Promise<string> {
  await validarMedio(d)
  const id = `mp-${crypto.randomUUID()}`
  await db.mediosPago.add({ id, nombre: d.nombre.trim(), clase: d.clase, activo: true })
  return id
}

export async function actualizarMedio(m: MedioPago, d: MedioDatos): Promise<void> {
  await validarMedio(d, m.id)
  await db.mediosPago.update(m.id, { nombre: d.nombre.trim(), clase: d.clase })
}

export async function cambiarActivoMedio(id: string, activo: boolean): Promise<void> {
  await db.mediosPago.update(id, { activo })
}
