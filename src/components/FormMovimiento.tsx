import { useEffect, useState, type FormEvent } from 'react'
import { sugerirParaComprobante } from '../db/comprobantes'
import { descartarCorreo, registrarDesdeCorreo } from '../db/correosBanco'
import { actualizarMovimiento, agregarMovimiento, borrarMovimiento } from '../db/movimientos'
import type { CorreoBanco, Movimiento, Naturaleza, TipoMovimiento } from '../db/tipos'
import { leerComprobante } from '../lib/comprobante'
import { fechaCorta, fechaLocal } from '../lib/fechas'
import { formatoCOP, leerMonto, montoEditable } from '../lib/formato'
import { SelectCategoria, SelectMedio } from './Selectores'

interface Props {
  /** Movimiento a editar; sin él, el formulario crea uno nuevo. */
  inicial?: Movimiento
  /** Alerta del banco por clasificar: llena el formulario y al guardar sale de la bandeja. */
  correo?: CorreoBanco
  fechaInicial: string
  onListo: () => void
}

export function FormMovimiento({ inicial, correo, fechaInicial, onListo }: Props) {
  const [tipo, setTipo] = useState<TipoMovimiento>(inicial?.tipo ?? 'gasto')
  const [monto, setMonto] = useState(inicial?.monto ?? 0)
  const [fecha, setFecha] = useState(inicial?.fecha ?? (correo ? fechaLocal(correo.recibidoEn) : fechaInicial))
  const [categoriaId, setCategoriaId] = useState(inicial?.categoriaId ?? '')
  const [medioPagoId, setMedioPagoId] = useState(inicial?.medioPagoId ?? '')
  const [naturaleza, setNaturaleza] = useState<Naturaleza>(inicial?.naturaleza ?? 'variable')
  const [nota, setNota] = useState(inicial?.nota ?? (correo ? 'Bancolombia' : ''))
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState('')
  /** Caja para pegar a mano cuando el portapapeles no se puede leer. */
  const [pegarAMano, setPegarAMano] = useState(false)
  const [textoPegado, setTextoPegado] = useState('')

  async function aplicarComprobante(texto: string, fechaRespaldo = fecha): Promise<boolean> {
    const c = leerComprobante(texto)
    if (!c) return false
    const f = c.fecha ?? fechaRespaldo
    const s = await sugerirParaComprobante(c, f)
    setTipo(c.tipo)
    setMonto(c.monto)
    setFecha(f)
    setCategoriaId(s.categoriaId ?? '')
    if (s.medioPagoId) setMedioPagoId(s.medioPagoId)
    setNota(c.contraparte ? `${c.accion} · ${c.contraparte}`.slice(0, 120) : `${c.accion} Bancolombia`)
    setError('')
    setAviso(
      s.posiblesDuplicados > 0
        ? `Ojo: ya hay ${s.posiblesDuplicados === 1 ? 'un' : s.posiblesDuplicados} ${c.tipo} de ${formatoCOP(c.monto)} el ${fechaCorta(f)}. Revisa que no esté repetido.`
        : '',
    )
    setPegarAMano(false)
    setTextoPegado('')
    return true
  }

  useEffect(() => {
    if (!correo) return
    // aplicarComprobante solo cambia el estado después de un await, no de forma síncrona.
    // oxlint-disable-next-line react/set-state-in-effect
    aplicarComprobante(correo.texto, fechaLocal(correo.recibidoEn)).then((ok) => {
      if (!ok) setAviso('No pude leer el monto de este correo. Complétalo a mano con el texto de abajo.')
    })
    // Solo al abrir el formulario con un correo.
  }, [correo])

  async function pegarComprobante() {
    setError('')
    let texto = ''
    try {
      texto = await navigator.clipboard.readText()
    } catch {
      // Sin permiso o sin soporte: se ofrece la caja para pegar a mano.
    }
    if (texto && (await aplicarComprobante(texto))) return
    setPegarAMano(true)
    if (texto) setError('No encontré un monto en lo copiado. Pega el texto del correo abajo.')
  }

  async function usarTextoPegado() {
    if (!(await aplicarComprobante(textoPegado))) setError('No encontré un monto en ese texto.')
  }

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
      else if (correo) await registrarDesdeCorreo(correo.id, datos)
      else await agregarMovimiento(datos)
      onListo()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.')
      setGuardando(false)
    }
  }

  async function descartar() {
    if (!correo) return
    if (!confirm('¿Descartar este movimiento del banco? No se registrará.')) return
    await descartarCorreo(correo.id)
    onListo()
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
        <h1>{correo ? 'Clasificar' : `${inicial ? 'Editar' : 'Nuevo'} ${tipo}`}</h1>
        <span />
      </header>

      {correo?.texto && <p className="texto-correo">{correo.texto}</p>}

      {!inicial && !correo && (
        <button type="button" className="boton-secundario boton-comprobante" onClick={pegarComprobante}>
          📋 Pegar comprobante del banco
        </button>
      )}

      {pegarAMano && (
        <div className="campo">
          <span>Texto del correo</span>
          <textarea
            rows={4}
            placeholder="Mantén presionado y elige Pegar"
            value={textoPegado}
            onChange={(e) => setTextoPegado(e.target.value)}
          />
          <button type="button" className="boton-secundario" onClick={usarTextoPegado} disabled={!textoPegado.trim()}>
            Leer texto
          </button>
        </div>
      )}

      {aviso && <p className="aviso">{aviso}</p>}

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
      {correo && (
        <button type="button" className="boton-peligro" onClick={descartar}>
          Descartar movimiento
        </button>
      )}
      {inicial && (
        <button type="button" className="boton-peligro" onClick={borrar}>
          Borrar movimiento
        </button>
      )}
    </form>
  )
}
