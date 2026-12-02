import type { Categoria, MedioPago, TipoMovimiento } from './tipos'

/** Convierte un nombre en un id estable: "Taxi / apps" → "taxi-apps". */
export function aSlug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

interface CategoriaSemilla {
  nombre: string
  tipo: TipoMovimiento
  color: string
  icono: string
  subcategorias: string[]
}

/** Set inicial confirmado en la especificación. */
const CATEGORIAS: CategoriaSemilla[] = [
  { nombre: 'Vivienda', tipo: 'gasto', color: '#795548', icono: '🏠', subcategorias: ['Arriendo', 'Administración', 'Mantenimiento'] },
  { nombre: 'Servicios', tipo: 'gasto', color: '#FF9800', icono: '💡', subcategorias: ['Energía', 'Agua', 'Gas', 'Internet', 'Celular'] },
  { nombre: 'Comida', tipo: 'gasto', color: '#4CAF50', icono: '🛒', subcategorias: ['Mercado', 'Restaurantes', 'Domicilios'] },
  { nombre: 'Transporte', tipo: 'gasto', color: '#2196F3', icono: '🚌', subcategorias: ['Transporte público', 'Taxi / apps', 'Gasolina'] },
  { nombre: 'Salud', tipo: 'gasto', color: '#F44336', icono: '💊', subcategorias: ['Medicamentos', 'Citas'] },
  { nombre: 'Educación', tipo: 'gasto', color: '#3F51B5', icono: '📚', subcategorias: ['Matrícula', 'Materiales', 'Cursos'] },
  { nombre: 'Entretenimiento', tipo: 'gasto', color: '#9C27B0', icono: '🎬', subcategorias: ['Salidas', 'Suscripciones', 'Juegos'] },
  { nombre: 'Ropa y cuidado personal', tipo: 'gasto', color: '#E91E63', icono: '👕', subcategorias: ['Ropa', 'Peluquería'] },
  { nombre: 'Ahorro', tipo: 'gasto', color: '#009688', icono: '🐷', subcategorias: ['Ahorro programado'] },
  { nombre: 'Otros', tipo: 'gasto', color: '#9E9E9E', icono: '📦', subcategorias: ['Imprevistos'] },
  { nombre: 'Ingresos', tipo: 'ingreso', color: '#1B5E20', icono: '💰', subcategorias: ['Salario', 'Freelance', 'Otros ingresos'] },
]

/** Id de la categoría de ahorro: cuenta como salida pero se muestra aparte del gasto. */
export const ID_CATEGORIA_AHORRO = 'cat-ahorro'

export function categoriasIniciales(): Categoria[] {
  return CATEGORIAS.flatMap((c) => {
    const padreId = `cat-${aSlug(c.nombre)}`
    const padre: Categoria = { id: padreId, nombre: c.nombre, tipo: c.tipo, color: c.color, icono: c.icono, activa: true }
    const hijas: Categoria[] = c.subcategorias.map((nombre) => ({
      id: `sub-${aSlug(nombre)}`,
      nombre,
      tipo: c.tipo,
      padreId,
      activa: true,
    }))
    return [padre, ...hijas]
  })
}

export function mediosPagoIniciales(): MedioPago[] {
  return [
    { id: 'mp-efectivo', nombre: 'Efectivo', clase: 'efectivo', activo: true },
    { id: 'mp-debito', nombre: 'Tarjeta débito', clase: 'debito', activo: true },
    { id: 'mp-credito', nombre: 'Tarjeta de crédito', clase: 'credito', activo: true },
    { id: 'mp-nequi', nombre: 'Nequi', clase: 'billetera', activo: true },
    { id: 'mp-daviplata', nombre: 'Daviplata', clase: 'billetera', activo: true },
  ]
}
