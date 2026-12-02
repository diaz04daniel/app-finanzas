import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { db } from '../db/db'
import { actualizarGastoFijo, cambiarActivoGastoFijo, crearGastoFijo } from '../db/gastosFijos'
import type { GastoFijo } from '../db/tipos'
import { formatoCOP, leerMonto, montoEditable } from '../lib/formato'
import { SelectCategoria, SelectMedio } from './Selectores'

/** Plantillas de gastos fijos: se definen una vez y aparecen como pendientes cada mes. */
export function VistaFijos() {
  const plantillas = useLiveQuery(() => db.gastosFijos.toArray(), [])
  const categorias = useLiveQuery(() => db.categorias.toArray(), [])
  const [editando, setEditando] = useState<GastoFijo | 'nuevo' | null>(null)

  if (!plantillas || !categorias) return null
  const nombreCat = new Map(categorias.map((c) => [c.id, c.nombre]))

  if (editando) {
    return <FormGastoFijo inicial={editando === 'nuevo' ? undefined : editando} onListo={() => setEditando(null)} />
  }

  const ordenar = (a: GastoFijo, b: GastoFijo) => a.diaPago - b.diaPago
  const activos = plantillas.filter((p) => p.activo).sort(ordenar)
  const inactivos = plantillas.filter((p) => !p.activo).sort(ordenar)
  const totalMensual = activos.reduce((s, p) => s + p.montoEstimado, 0)

  return (
    <>
      <section className="tarjeta">
        <h2>Gastos fijos · {formatoCOP(totalMensual)} al mes</h2>
        {activos.length === 0 ? (
          <p className="vacio">
            Agrega los gastos que se repiten cada mes (arriendo, internet, celular…). Cada mes aparecen como pendientes en el
            resumen para marcarlos pagados.
          </p>
        ) : (
          <ul className="lista">
            {activos.map((p) => (
              <FilaPlantilla key={p.id} p={p} categoria={nombreCat.get(p.categoriaId)} onEditar={() => setEditando(p)} />
            ))}
          </ul>
        )}
        <button className="boton-secundario" onClick={() => setEditando('nuevo')}>
          + Agregar gasto fijo
        </button>
      </section>

      {inactivos.length > 0 && (
        <section className="tarjeta">
          <h2>Desactivados</h2>
          <ul className="lista">
            {inactivos.map((p) => (
              <FilaPlantilla key={p.id} p={p} categoria={nombreCat.get(p.categoriaId)} onEditar={() => setEditando(p)} />
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

function FilaPlantilla({ p, categoria, onEditar }: { p: GastoFijo; categoria?: string; onEditar: () => void }) {
  return (
    <li className={p.activo ? '' : 'inactivo'}>
      <button className="fila-boton" onClick={onEditar}>
        <div className="detalle">
          <strong>{p.nombre}</strong>
          <small>
            Día {p.diaPago} · {categoria ?? '—'}
          </small>
        </div>
        <span className="valor">{formatoCOP(p.montoEstimado)}</span>
      </button>
    </li>
  )
}

function FormGastoFijo({ inicial, onListo }: { inicial?: GastoFijo; onListo: () => void }) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '')
  const [monto, setMonto] = useState(inicial?.montoEstimado ?? 0)
  const [dia, setDia] = useState(inicial?.diaPago ?? 1)
  const [categoriaId, setCategoriaId] = useState(inicial?.categoriaId ?? '')
  const [medioPagoId, setMedioPagoId] = useState(inicial?.medioPagoId ?? '')
  const [error, setError] = useState('')

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setError('')
    const datos = { nombre, montoEstimado: monto, diaPago: dia, categoriaId, medioPagoId }
    try {
      if (inicial) await actualizarGastoFijo(inicial.id, datos)
      else await crearGastoFijo(datos)
      onListo()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.')
    }
  }

  async function alternarActivo() {
    if (!inicial) return
    if (inicial.activo && !confirm(`¿Desactivar "${inicial.nombre}"? Deja de aparecer como pendiente; los pagos ya registrados se conservan.`)) return
    await cambiarActivoGastoFijo(inicial.id, !inicial.activo)
    onListo()
  }

  return (
    <form className="formulario" onSubmit={guardar}>
      <header className="barra-form">
        <button type="button" className="boton-texto" onClick={onListo}>
          Cancelar
        </button>
        <h1>{inicial ? 'Editar gasto fijo' : 'Nuevo gasto fijo'}</h1>
        <span />
      </header>

      <label className="campo">
        <span>Nombre</span>
        <input type="text" value={nombre} maxLength={40} placeholder="Arriendo" onChange={(e) => setNombre(e.target.value)} />
      </label>

      <label className="campo">
        <span>Monto estimado</span>
        <div className="monto-entrada">
          <span>$</span>
          <input inputMode="numeric" placeholder="0" value={montoEditable(monto)} onChange={(e) => setMonto(leerMonto(e.target.value))} />
        </div>
      </label>

      <label className="campo">
        <span>Día de pago</span>
        <select value={dia} onChange={(e) => setDia(Number(e.target.value))}>
          {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </label>

      <label className="campo">
        <span>Categoría</span>
        <SelectCategoria tipo="gasto" value={categoriaId} onChange={setCategoriaId} />
      </label>

      <label className="campo">
        <span>Medio de pago</span>
        <SelectMedio value={medioPagoId} onChange={setMedioPagoId} />
      </label>

      {error && <p className="error">{error}</p>}

      <button type="submit" className="boton-principal">
        Guardar
      </button>
      {inicial && (
        <button type="button" className="boton-secundario" onClick={alternarActivo}>
          {inicial.activo ? 'Desactivar' : 'Volver a activar'}
        </button>
      )}
    </form>
  )
}
