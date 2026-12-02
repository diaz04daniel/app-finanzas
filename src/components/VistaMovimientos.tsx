import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { borrarMovimiento, movimientosDelMes } from '../db/movimientos'
import type { Categoria, Movimiento } from '../db/tipos'
import { fechaCorta } from '../lib/fechas'
import { formatoCOP } from '../lib/formato'

export function VistaMovimientos({ mes }: { mes: string }) {
  const movimientos = useLiveQuery(() => movimientosDelMes(mes), [mes])
  const categorias = useLiveQuery(() => db.categorias.toArray(), [])
  const medios = useLiveQuery(() => db.mediosPago.toArray(), [])

  if (!movimientos || !categorias || !medios) return null

  const porId = new Map<string, Categoria>(categorias.map((c) => [c.id, c]))
  const nombreMedio = new Map(medios.map((m) => [m.id, m.nombre]))

  async function borrar(m: Movimiento) {
    const cat = porId.get(m.categoriaId)?.nombre ?? 'movimiento'
    if (confirm(`¿Borrar ${cat} por ${formatoCOP(m.monto)}?`)) await borrarMovimiento(m.id)
  }

  return (
    <section className="tarjeta">
      <h2>Movimientos · {movimientos.length}</h2>
      {movimientos.length === 0 ? (
        <p className="vacio">No hay movimientos en este mes. Toca + para agregar uno.</p>
      ) : (
        <ul className="lista">
          {movimientos.map((m) => {
            const sub = porId.get(m.categoriaId)
            const padre = sub?.padreId ? porId.get(sub.padreId) : undefined
            return (
              <li key={m.id}>
                <span className="icono" style={{ background: padre?.color ?? sub?.color ?? '#9E9E9E' }}>
                  {padre?.icono ?? sub?.icono ?? '•'}
                </span>
                <div className="detalle">
                  <strong>{sub?.nombre ?? 'Sin categoría'}</strong>
                  <small>
                    {fechaCorta(m.fecha)} · {nombreMedio.get(m.medioPagoId) ?? '—'}
                    {m.naturaleza === 'fijo' && ' · fijo'}
                    {m.nota && ` · ${m.nota}`}
                  </small>
                </div>
                <span className={`valor ${m.tipo}`}>
                  {m.tipo === 'gasto' ? '−' : '+'}
                  {formatoCOP(m.monto)}
                </span>
                <button className="borrar" aria-label="Borrar movimiento" onClick={() => borrar(m)}>
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
