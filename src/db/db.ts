import Dexie, { type EntityTable } from 'dexie'
import { categoriasIniciales, mediosPagoIniciales } from './semilla'
import type { Categoria, GastoFijo, MedioPago, Movimiento } from './tipos'

export const db = new Dexie('finanzas') as Dexie & {
  movimientos: EntityTable<Movimiento, 'id'>
  categorias: EntityTable<Categoria, 'id'>
  gastosFijos: EntityTable<GastoFijo, 'id'>
  mediosPago: EntityTable<MedioPago, 'id'>
}

// Esquema versionado: para agregar índices o campos, crear db.version(2) con una
// función upgrade(); nunca modificar la versión 1 ya publicada.
// Solo se listan la clave primaria y los campos indexados.
db.version(1).stores({
  movimientos: 'id, fecha, tipo, categoriaId, medioPagoId, gastoFijoId',
  categorias: 'id, tipo, padreId',
  gastosFijos: 'id',
  mediosPago: 'id',
})

// Se ejecuta una sola vez, cuando la base de datos se crea por primera vez.
db.on('populate', async (tx) => {
  await tx.table('categorias').bulkAdd(categoriasIniciales())
  await tx.table('mediosPago').bulkAdd(mediosPagoIniciales())
})
