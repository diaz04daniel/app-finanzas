import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import {
  actualizarCategoria,
  actualizarMedio,
  cambiarActivaCategoria,
  cambiarActivoMedio,
  crearCategoria,
  crearMedio,
} from '../db/categorias'
import { db } from '../db/db'
import type { Categoria, ClaseMedioPago, MedioPago, TipoMovimiento } from '../db/tipos'

type Seccion = 'gasto' | 'ingreso' | 'medios'

type Edicion =
  | { clase: 'categoria'; tipo: TipoMovimiento; categoria?: Categoria; padre?: Categoria }
  | { clase: 'medio'; medio?: MedioPago }

/** RF4: crear, renombrar, ocultar y dar color o ícono a categorías, subcategorías y medios de pago. */
export function VistaCategorias() {
  const [seccion, setSeccion] = useState<Seccion>('gasto')
  const [edicion, setEdicion] = useState<Edicion | null>(null)

  if (edicion?.clase === 'categoria') {
    return <FormCategoria {...edicion} onListo={() => setEdicion(null)} />
  }
  if (edicion?.clase === 'medio') {
    return <FormMedio medio={edicion.medio} onListo={() => setEdicion(null)} />
  }

  return (
    <>
      <div className="segmentado separado" role="group" aria-label="Sección">
        {(
          [
            ['gasto', 'Gastos'],
            ['ingreso', 'Ingresos'],
            ['medios', 'Medios'],
          ] as const
        ).map(([id, etiqueta]) => (
          <button key={id} className={seccion === id ? 'activo' : ''} onClick={() => setSeccion(id)}>
            {etiqueta}
          </button>
        ))}
      </div>

      {seccion === 'medios' ? (
        <ListaMedios onEditar={(medio) => setEdicion({ clase: 'medio', medio })} />
      ) : (
        <ListaCategorias
          tipo={seccion}
          onEditar={(categoria, padre) => setEdicion({ clase: 'categoria', tipo: seccion, categoria, padre })}
        />
      )}
    </>
  )
}

function ListaCategorias({ tipo, onEditar }: { tipo: TipoMovimiento; onEditar: (c?: Categoria, padre?: Categoria) => void }) {
  const categorias = useLiveQuery(() => db.categorias.where('tipo').equals(tipo).toArray(), [tipo])
  if (!categorias) return null
  const porNombre = (a: Categoria, b: Categoria) => a.nombre.localeCompare(b.nombre, 'es')
  const principales = categorias.filter((c) => !c.padreId)
  // Activas primero, cada grupo en orden alfabético.
  principales.sort((a, b) => Number(b.activa) - Number(a.activa) || porNombre(a, b))

  return (
    <>
      {principales.map((p) => {
        const subs = categorias.filter((c) => c.padreId === p.id).sort(porNombre)
        return (
          <section key={p.id} className={`tarjeta ${p.activa ? '' : 'inactivo'}`}>
            <button className="fila-boton" onClick={() => onEditar(p)}>
              <span className="icono" style={{ background: p.color ?? '#9E9E9E' }}>
                {p.icono ?? '•'}
              </span>
              <div className="detalle">
                <strong>{p.nombre}</strong>
                {!p.activa && <small>Oculta</small>}
              </div>
              <span className="chevron">›</span>
            </button>
            <div className="chips">
              {subs.map((s) => (
                <button key={s.id} className={`chip ${s.activa ? '' : 'oculta'}`} onClick={() => onEditar(s, p)}>
                  {s.nombre}
                </button>
              ))}
              <button className="chip agregar" onClick={() => onEditar(undefined, p)}>
                + Subcategoría
              </button>
            </div>
          </section>
        )
      })}
      <button className="boton-secundario" onClick={() => onEditar()}>
        + Nueva categoría
      </button>
    </>
  )
}

interface FormCategoriaProps {
  tipo: TipoMovimiento
  categoria?: Categoria
  /** Padre de la subcategoría que se crea o edita. */
  padre?: Categoria
  onListo: () => void
}

function FormCategoria({ tipo, categoria, padre, onListo }: FormCategoriaProps) {
  const esSub = Boolean(padre)
  const [nombre, setNombre] = useState(categoria?.nombre ?? '')
  const [icono, setIcono] = useState(categoria?.icono ?? '')
  const [color, setColor] = useState(categoria?.color ?? '#607D8B')
  const [error, setError] = useState('')

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      if (categoria) await actualizarCategoria(categoria, { nombre, icono, color })
      else await crearCategoria({ nombre, tipo, padreId: padre?.id, icono, color })
      onListo()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.')
    }
  }

  async function alternar() {
    if (!categoria) return
    if (categoria.activa) {
      const extra = esSub ? '' : ' Sus subcategorías tampoco se podrán elegir.'
      if (!confirm(`¿Ocultar "${categoria.nombre}"? No se podrá elegir en movimientos nuevos; los anteriores no cambian.${extra}`)) return
    }
    await cambiarActivaCategoria(categoria.id, !categoria.activa)
    onListo()
  }

  const titulo = esSub ? (categoria ? 'Editar subcategoría' : 'Nueva subcategoría') : categoria ? 'Editar categoría' : 'Nueva categoría'

  return (
    <form className="formulario" onSubmit={guardar}>
      <header className="barra-form">
        <button type="button" className="boton-texto" onClick={onListo}>
          Cancelar
        </button>
        <h1>{titulo}</h1>
        <span />
      </header>

      {padre && (
        <p className="sub">
          Dentro de {padre.icono} {padre.nombre}
        </p>
      )}

      <label className="campo">
        <span>Nombre</span>
        <input type="text" value={nombre} maxLength={40} autoFocus={!categoria} onChange={(e) => setNombre(e.target.value)} />
      </label>

      {!esSub && (
        <div className="fila-campos">
          <label className="campo">
            <span>Ícono (emoji)</span>
            <input type="text" value={icono} maxLength={4} placeholder="🏷️" onChange={(e) => setIcono(e.target.value)} />
          </label>
          <label className="campo">
            <span>Color</span>
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          </label>
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <button type="submit" className="boton-principal">
        Guardar
      </button>
      {categoria && (
        <button type="button" className="boton-secundario" onClick={alternar}>
          {categoria.activa ? 'Ocultar' : 'Volver a mostrar'}
        </button>
      )}
    </form>
  )
}

const CLASES: { id: ClaseMedioPago; nombre: string }[] = [
  { id: 'efectivo', nombre: 'Efectivo' },
  { id: 'debito', nombre: 'Débito' },
  { id: 'credito', nombre: 'Crédito' },
  { id: 'billetera', nombre: 'Billetera digital' },
]
const nombreClase = (id: ClaseMedioPago) => CLASES.find((c) => c.id === id)?.nombre ?? id

function ListaMedios({ onEditar }: { onEditar: (m?: MedioPago) => void }) {
  const medios = useLiveQuery(() => db.mediosPago.toArray(), [])
  if (!medios) return null
  const ordenados = [...medios].sort((a, b) => Number(b.activo) - Number(a.activo) || a.nombre.localeCompare(b.nombre, 'es'))
  return (
    <section className="tarjeta">
      <ul className="lista">
        {ordenados.map((m) => (
          <li key={m.id} className={m.activo ? '' : 'inactivo'}>
            <button className="fila-boton" onClick={() => onEditar(m)}>
              <div className="detalle">
                <strong>{m.nombre}</strong>
                <small>
                  {nombreClase(m.clase)}
                  {!m.activo && ' · oculto'}
                </small>
              </div>
              <span className="chevron">›</span>
            </button>
          </li>
        ))}
      </ul>
      <button className="boton-secundario" onClick={() => onEditar()}>
        + Nuevo medio de pago
      </button>
    </section>
  )
}

function FormMedio({ medio, onListo }: { medio?: MedioPago; onListo: () => void }) {
  const [nombre, setNombre] = useState(medio?.nombre ?? '')
  const [clase, setClase] = useState<ClaseMedioPago>(medio?.clase ?? 'debito')
  const [error, setError] = useState('')

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setError('')
    try {
      if (medio) await actualizarMedio(medio, { nombre, clase })
      else await crearMedio({ nombre, clase })
      onListo()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.')
    }
  }

  async function alternar() {
    if (!medio) return
    if (medio.activo && !confirm(`¿Ocultar "${medio.nombre}"? No se podrá elegir en movimientos nuevos; los anteriores no cambian.`)) return
    await cambiarActivoMedio(medio.id, !medio.activo)
    onListo()
  }

  return (
    <form className="formulario" onSubmit={guardar}>
      <header className="barra-form">
        <button type="button" className="boton-texto" onClick={onListo}>
          Cancelar
        </button>
        <h1>{medio ? 'Editar medio de pago' : 'Nuevo medio de pago'}</h1>
        <span />
      </header>

      <label className="campo">
        <span>Nombre</span>
        <input type="text" value={nombre} maxLength={40} placeholder="Tarjeta Bancolombia" autoFocus={!medio} onChange={(e) => setNombre(e.target.value)} />
      </label>

      <label className="campo">
        <span>Clase</span>
        <select value={clase} onChange={(e) => setClase(e.target.value as ClaseMedioPago)}>
          {CLASES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
      </label>

      {error && <p className="error">{error}</p>}

      <button type="submit" className="boton-principal">
        Guardar
      </button>
      {medio && (
        <button type="button" className="boton-secundario" onClick={alternar}>
          {medio.activo ? 'Ocultar' : 'Volver a mostrar'}
        </button>
      )}
    </form>
  )
}
