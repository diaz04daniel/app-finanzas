import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { estadoFijosDelMes, marcarPagado, type Pendiente } from '../db/gastosFijos'
import { formatoCOP, leerMonto, montoEditable } from '../lib/formato'

/** Gastos fijos del mes que faltan por pagar; se marcan pagados con un toque. */
export function Pendientes({ mes }: { mes: string }) {
  const estado = useLiveQuery(() => estadoFijosDelMes(mes), [mes])
  if (!estado) return null
  const { pendientes, pagados } = estado
  const total = pendientes.length + pagados.length
  if (total === 0) return null

  const faltante = pendientes.reduce((s, p) => s + p.gastoFijo.montoEstimado, 0)

  return (
    <section className="tarjeta">
      <h2>
        Gastos fijos · {pagados.length} de {total} pagados
      </h2>
      {pendientes.length === 0 ? (
        <p className="vacio">Todos los gastos fijos del mes están pagados. ✅</p>
      ) : (
        <>
          <ul className="lista">
            {pendientes.map((p) => (
              <FilaPendiente key={p.gastoFijo.id} pendiente={p} mes={mes} />
            ))}
          </ul>
          <p className="nota-pie">Faltan por pagar unos {formatoCOP(faltante)}.</p>
        </>
      )}
    </section>
  )
}

function FilaPendiente({ pendiente, mes }: { pendiente: Pendiente; mes: string }) {
  const gf = pendiente.gastoFijo
  const [abierto, setAbierto] = useState(false)
  const [monto, setMonto] = useState(gf.montoEstimado)
  const [guardando, setGuardando] = useState(false)

  async function confirmar() {
    if (monto <= 0) return
    setGuardando(true)
    try {
      await marcarPagado(gf, mes, monto)
    } catch {
      setGuardando(false)
    }
  }

  return (
    <li className="pendiente">
      <div className="pendiente-fila">
        <div className="detalle">
          <strong>{gf.nombre}</strong>
          <small>
            Día {gf.diaPago} · {formatoCOP(gf.montoEstimado)}
          </small>
        </div>
        {!abierto && (
          <button className="boton-chico" onClick={() => setAbierto(true)}>
            Pagar
          </button>
        )}
      </div>
      {abierto && (
        <div className="pendiente-pago">
          <div className="monto-chico">
            <span>$</span>
            <input
              inputMode="numeric"
              aria-label={`Monto pagado de ${gf.nombre}`}
              value={montoEditable(monto)}
              onChange={(e) => setMonto(leerMonto(e.target.value))}
            />
          </div>
          <button className="boton-chico" disabled={guardando || monto <= 0} onClick={confirmar}>
            Confirmar
          </button>
          <button className="boton-texto" onClick={() => setAbierto(false)}>
            Cancelar
          </button>
        </div>
      )}
    </li>
  )
}
