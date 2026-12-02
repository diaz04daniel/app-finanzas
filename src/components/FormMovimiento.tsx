import { useState, type FormEvent } from 'react'
import { agregarMovimiento } from '../db/movimientos'
import type { Naturaleza, TipoMovimiento } from '../db/tipos'
import { leerMonto, montoEditable } from '../lib/formato'
import { SelectCategoria, SelectMedio } from './Selectores'

interface Props {
  fechaInicial: string
  onGuardado: () => void
  onCancelar: () => void
}

export function FormMovimiento({ fechaInicial, onGuardado, onCancelar }: Props) {
  const [tipo, setTipo] = useState<TipoMovimiento>('gasto')
  const [monto, setMonto] = useState(0)
  const [fecha, setFecha] = useState(fechaInicial)
  const [categoriaId, setCategoriaId] = useState('')
  const [medioPagoId, setMedioPagoId] = useState('')
  const [naturaleza, setNaturaleza] = useState<Naturaleza>('variable')
  const [nota, setNota] = useState('')
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  function cambiarTipo(nuevo: TipoMovimiento) {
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

    setGuardando(true)
    try {
      await agregarMovimiento({
        tipo,
        monto,
        fecha,
        categoriaId,
        medioPagoId,
        naturaleza: tipo === 'gasto' ? naturaleza : undefined,
        nota,
      })
      onGuardado()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.')
      setGuardando(false)
    }
  }

  return (
    <form className="formulario" onSubmit={guardar}>
      <header className="barra-form">
        <button type="button" className="boton-texto" onClick={onCancelar}>
          Cancelar
        </button>
        <h1>Nuevo {tipo}</h1>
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
            autoFocus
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
    </form>
  )
}
