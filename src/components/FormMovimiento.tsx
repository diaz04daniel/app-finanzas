import { useState, type FormEvent } from 'react'
import { actualizarMovimiento, agregarMovimiento, borrarMovimiento } from '../db/movimientos'
import type { Movimiento, Naturaleza, TipoMovimiento } from '../db/tipos'
import { formatoCOP, leerMonto, montoEditable } from '../lib/formato'
import { SelectCategoria, SelectMedio } from './Selectores'

interface Props {
  /** Movimiento a editar; sin él, el formulario crea uno nuevo. */
  inicial?: Movimiento
  fechaInicial: string
  onListo: () => void
}

export function FormMovimiento({ inicial, fechaInicial, onListo }: Props) {
  const [tipo, setTipo] = useState<TipoMovimiento>(inicial?.tipo ?? 'gasto')
  const [monto, setMonto] = useState(inicial?.monto ?? 0)
  const [fecha, setFecha] = useState(inicial?.fecha ?? fechaInicial)
  const [categoriaId, setCategoriaId] = useState(inicial?.categoriaId ?? '')
  const [medioPagoId, setMedioPagoId] = useState(inicial?.medioPagoId ?? '')
  const [naturaleza, setNaturaleza] = useState<Naturaleza>(inicial?.naturaleza ?? 'variable')
  const [nota, setNota] = useState(inicial?.nota ?? '')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  function cambiarTipo(nuevo: TipoMovimiento) {
    if (nuevo === tipo) return
    setTipo(nuevo)
    setCategoriaId('')
  }

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (monto <= 0) return setError('Escribe un monto mayor que cero.')
    if (!categoriaId) return setError('Elige una categoría.')
    if (!medioPagoId) return setError(tipo === 'gasto' ? 'Elige el medio de pago.' : 'Elige por dónde entró.')
    if (!fecha) return setError('Elige la fecha.')

    const datos = {
      tipo,
      monto,
      fecha,
      categoriaId,
      medioPagoId,
      naturaleza: tipo === 'gasto' ? naturaleza : undefined,
      gastoFijoId: inicial?.gastoFijoId,
      nota,
    }
    setGuardando(true)
    try {
      if (inicial) await actualizarMovimiento(inicial.id, datos)
      else await agregarMovimiento(datos)
      onListo()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.')
      setGuardando(false)
    }
  }

  async function borrar() {
    if (!inicial) return
    if (!confirm(`¿Borrar este ${inicial.tipo} de ${formatoCOP(inicial.monto)}?`)) return
    await borrarMovimiento(inicial.id)
    onListo()
  }

  return (
    <form className="formulario" onSubmit={guardar}>
      <header className="barra-form">
        <button type="button" className="boton-texto" onClick={onListo}>
          Cancelar
        </button>
        <h1>
          {inicial ? 'Editar' : 'Nuevo'} {tipo}
        </h1>
        <span />
      </header>

      <div className="segmentado" role="group" aria-label="Tipo de movimiento">
        <button type="button" className={tipo === 'gasto' ? 'activo' : ''} onClick={() => cambiarTipo('gasto')}>
          Gasto
        </button>
        <button type="button" className={tipo === 'ingreso' ? 'activo' : ''} onClick={() => cambiarTipo('ingreso')}>
          Ingreso
        </button>
      </div>

      <label className="campo campo-monto">
        <span>Monto</span>
        <div className="monto-entrada">
          <span>$</span>
          <input
            inputMode="numeric"
            placeholder="0"
            autoFocus={!inicial}
            value={montoEditable(monto)}
            onChange={(e) => setMonto(leerMonto(e.target.value))}
          />
        </div>
      </label>

      <label className="campo">
        <span>Categoría</span>
        <SelectCategoria tipo={tipo} value={categoriaId} onChange={setCategoriaId} />
      </label>

      {tipo === 'gasto' && (
        <div className="campo">
          <span>Tipo de gasto</span>
          <div className="segmentado" role="group" aria-label="Fijo o variable">
            <button type="button" className={naturaleza === 'variable' ? 'activo' : ''} onClick={() => setNaturaleza('variable')}>
              Variable
            </button>
            <button type="button" className={naturaleza === 'fijo' ? 'activo' : ''} onClick={() => setNaturaleza('fijo')}>
              Fijo
            </button>
          </div>
        </div>
      )}

      <label className="campo">
        <span>{tipo === 'gasto' ? 'Medio de pago' : 'Entró por'}</span>
        <SelectMedio value={medioPagoId} onChange={setMedioPagoId} />
      </label>

      <label className="campo">
        <span>Fecha</span>
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </label>

      <label className="campo">
        <span>Nota (opcional)</span>
        <input type="text" value={nota} maxLength={120} onChange={(e) => setNota(e.target.value)} />
      </label>

      {error && <p className="error">{error}</p>}

      <button type="submit" className="boton-principal" disabled={guardando}>
        {guardando ? 'Guardando…' : 'Guardar'}
      </button>
      {inicial && (
        <button type="button" className="boton-peligro" onClick={borrar}>
          Borrar movimiento
        </button>
      )}
    </form>
  )
}
