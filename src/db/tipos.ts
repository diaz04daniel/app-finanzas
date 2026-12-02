export type TipoMovimiento = 'ingreso' | 'gasto'
export type Naturaleza = 'fijo' | 'variable'
export type ClaseMedioPago = 'efectivo' | 'debito' | 'credito' | 'billetera'

export interface Movimiento {
  id: string
  tipo: TipoMovimiento
  /** Pesos colombianos, entero. */
  monto: number
  /** Texto AAAA-MM-DD. */
  fecha: string
  /** Apunta a la subcategoría; la categoría padre se deduce de ella. */
  categoriaId: string
  medioPagoId: string
  /** Solo para gastos. */
  naturaleza?: Naturaleza
  /** Si el movimiento vino de una plantilla de gasto fijo. */
  gastoFijoId?: string
  nota?: string
  /** Fecha-hora ISO. */
  creadoEn: string
}

export interface Categoria {
  id: string
  nombre: string
  tipo: TipoMovimiento
  /** Vacío = categoría principal; con valor = subcategoría. Solo dos niveles. */
  padreId?: string
  color?: string
  icono?: string
  activa: boolean
}

export interface GastoFijo {
  id: string
  nombre: string
  montoEstimado: number
  /** 1–31 */
  diaPago: number
  categoriaId: string
  medioPagoId: string
  activo: boolean
  /** Primer mes ("AAAA-MM") en que la plantilla aparece como pendiente. */
  desdeMes?: string
}

export interface MedioPago {
  id: string
  nombre: string
  clase: ClaseMedioPago
  activo: boolean
}
