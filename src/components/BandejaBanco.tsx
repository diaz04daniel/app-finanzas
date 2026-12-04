import { useLiveQuery } from 'dexie-react-hooks'
import { correosPendientes, descartarCorreo } from '../db/correosBanco'
import type { CorreoBanco } from '../db/tipos'
import { leerComprobante } from '../lib/comprobante'
import { fechaCorta, fechaLocal } from '../lib/fechas'
import { formatoCOP } from '../lib/formato'

/** Movimientos que llegaron por correo del banco y esperan que los clasifiques o descartes. */
export function BandejaBanco({ onClasificar }: { onClasificar: (c: CorreoBanco) => void }) {
  const pendientes = useLiveQuery(correosPendientes)
  if (!pendientes || pendientes.length === 0) return null

  async function descartar(c: CorreoBanco, descripcion: string) {
    if (!confirm(`¿Descartar ${descripcion}? No se registrará.`)) return
    await descartarCorreo(c.id)
  }

  return (
    <section className="tarjeta bandeja">
      <h2>🏦 Del banco · {pendientes.length} por clasificar</h2>
      <ul className="lista">
        {pendientes.map((c) => {
          const comp = leerComprobante(c.texto)
          const fecha = comp?.fecha ?? fechaLocal(c.recibidoEn)
          const titulo = comp ? (comp.contraparte ?? comp.accion) : 'Correo sin monto reconocible'
          const descripcion = comp ? `${comp.tipo === 'ingreso' ? 'el ingreso' : 'el gasto'} de ${formatoCOP(comp.monto)}` : 'este correo'
          return (
            <li key={c.id} className="pendiente">
              <div className="pendiente-fila">
                <div className="detalle">
                  <strong>{titulo}</strong>
                  <small>
                    {comp && `${comp.tipo === 'ingreso' ? 'Ingreso' : 'Gasto'} ${formatoCOP(comp.monto)} · `}
                    {comp?.contraparte ? `${comp.accion} · ` : ''}
                    {fechaCorta(fecha)}
                  </small>
                </div>
              </div>
              <div className="pendiente-pago">
                <button className="boton-chico" onClick={() => onClasificar(c)}>
                  Clasificar
                </button>
                <button className="boton-texto" onClick={() => descartar(c, descripcion)}>
                  Descartar
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
