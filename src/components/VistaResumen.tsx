import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { movimientosDelMes } from '../db/movimientos'
import { diasDesdeRespaldo } from '../lib/archivos'
import { mesCorto, moverMes } from '../lib/fechas'
import { formatoCOP } from '../lib/formato'
import type { CorreoBanco } from '../db/tipos'
import { useState } from 'react'
import { calcularResumen, variacion, type GrupoCategoria, type Linea } from '../lib/resumen'
import { BandejaBanco } from './BandejaBanco'
import { Pendientes } from './Pendientes'

interface Props {
  mes: string
  onIrAjustes: () => void
  onClasificar: (c: CorreoBanco) => void
}

export function VistaResumen({ mes, onIrAjustes, onClasificar }: Props) {
  const anterior = moverMes(mes, -1)
  const datos = useLiveQuery(async () => {
    const [actual, previo, categorias, medios] = await Promise.all([
      movimientosDelMes(mes),
      movimientosDelMes(anterior),
      db.categorias.toArray(),
      db.mediosPago.toArray(),
    ])
    return {
      r: calcularResumen(actual, categorias, medios),
      p: calcularResumen(previo, categorias, medios),
      hayMovimientos: actual.length > 0,
      hayDatos: (await db.movimientos.count()) > 0,
    }
  }, [mes, anterior])

  if (!datos) return null
  const { r, p, hayMovimientos, hayDatos } = datos
  const dias = diasDesdeRespaldo()
  const recordarRespaldo = hayDatos && (dias === null || dias > 30)

  return (
    <>
      {recordarRespaldo && (
        <button className="aviso" onClick={onIrAjustes}>
          💾 {dias === null ? 'Aún no tienes copia de seguridad.' : `Tu última copia es de hace ${dias} días.`} <u>Hacer una ahora</u>
        </button>
      )}
      <BandejaBanco onClasificar={onClasificar} />
      <section className="tarjeta totales">
        <Total titulo="Ingresos" valor={r.ingresos} previo={p.ingresos} mesPrevio={anterior} clase="ingreso" />
        <Total titulo="Gastos" valor={r.gastos} previo={p.gastos} mesPrevio={anterior} clase="gasto" menosEsMejor />
        {r.ahorro > 0 && <Total titulo="Ahorro" valor={r.ahorro} previo={p.ahorro} mesPrevio={anterior} clase="ahorro" />}
        <div className="balance">
          <h2>Libre</h2>
          <p className={`monto ${r.libre < 0 ? 'negativo' : ''}`}>{formatoCOP(r.libre)}</p>
          <small className="nota-pie">Ingresos − gastos − ahorro</small>
        </div>
      </section>

      <Pendientes mes={mes} />

      {!hayMovimientos ? (
        <section className="tarjeta">
          <p className="vacio">No hay movimientos en este mes. Toca + para agregar uno.</p>
        </section>
      ) : (
        <>
          {r.gastos > 0 && (
            <section className="tarjeta">
              <h2>Fijos vs variables</h2>
              <div className="barra-doble" aria-hidden="true">
                <span className="fijos" style={{ width: `${(r.fijos / r.gastos) * 100}%` }} />
              </div>
              <div className="leyenda">
                <span>
                  <i className="punto fijos" /> Fijos {formatoCOP(r.fijos)}
                </span>
                <span>
                  <i className="punto variables" /> Variables {formatoCOP(r.variables)}
                </span>
              </div>
            </section>
          )}

          {r.porCategoria.length > 0 && (
            <section className="tarjeta">
              <h2>Gasto por categoría</h2>
              <ul className="lista">
                {r.porCategoria.map((g) => (
                  <GrupoGasto key={g.id} grupo={g} totalGastos={r.gastos} />
                ))}
              </ul>
            </section>
          )}

          {r.porMedio.length > 0 && (
            <section className="tarjeta">
              <h2>Salidas por medio de pago</h2>
              <ListaSimple lineas={r.porMedio} total={r.gastos + r.ahorro} />
            </section>
          )}
        </>
      )}
    </>
  )
}

interface TotalProps {
  titulo: string
  valor: number
  previo: number
  mesPrevio: string
  clase: string
  menosEsMejor?: boolean
}

function Total({ titulo, valor, previo, mesPrevio, clase, menosEsMejor }: TotalProps) {
  const v = variacion(valor, previo)
  const bueno = v !== null && (menosEsMejor ? v < 0 : v > 0)
  return (
    <div>
      <h2>{titulo}</h2>
      <p className={`valor ${clase}`}>{formatoCOP(valor)}</p>
      {v !== null && v !== 0 && (
        <small className={`variacion ${bueno ? 'bien' : 'mal'}`}>
          {v > 0 ? '▲' : '▼'} {Math.abs(v)}% vs {mesCorto(mesPrevio)}
        </small>
      )}
    </div>
  )
}

/**
 * Grupo desplegable de una categoría. No usa <details>/<summary>: Safari en iPhone
 * a veces no vuelve a pintar el contenido de un <summary> cuando cambia, y el panel
 * se quedaba con los primeros valores.
 */
function GrupoGasto({ grupo: g, totalGastos }: { grupo: GrupoCategoria; totalGastos: number }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <li className="grupo">
      <button type="button" className="grupo-cabecera" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
        <span className="icono" style={{ background: g.color ?? '#9E9E9E' }}>
          {g.icono ?? '•'}
        </span>
        <div className="detalle">
          <div className="fila-valor">
            <strong>{g.nombre}</strong>
            <span className="valor">{formatoCOP(g.total)}</span>
          </div>
          <Barra parte={g.total} total={totalGastos} color={g.color} />
        </div>
      </button>
      {abierto && (
        <ul className="sublista">
          {g.subcategorias.map((s) => (
            <li key={s.id}>
              <span>{s.nombre}</span>
              <span className="valor">{formatoCOP(s.total)}</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

function Barra({ parte, total, color }: { parte: number; total: number; color?: string }) {
  const pct = total ? Math.round((parte / total) * 100) : 0
  return (
    <div className="barra-fila">
      <div className="barra">
        <span style={{ width: `${pct}%`, background: color ?? 'var(--verde-claro)' }} />
      </div>
      <small>{pct}%</small>
    </div>
  )
}

function ListaSimple({ lineas, total }: { lineas: Linea[]; total: number }) {
  return (
    <ul className="lista">
      {lineas.map((l) => (
        <li key={l.id} className="linea-simple">
          <div className="detalle">
            <div className="fila-valor">
              <strong>{l.nombre}</strong>
              <span className="valor">{formatoCOP(l.total)}</span>
            </div>
            <Barra parte={l.total} total={total} />
          </div>
        </li>
      ))}
    </ul>
  )
}
