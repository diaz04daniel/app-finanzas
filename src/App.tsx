import { useEffect, useState } from 'react'
import { FormMovimiento } from './components/FormMovimiento'
import { SelectorMes } from './components/SelectorMes'
import { VistaAjustes } from './components/VistaAjustes'
import { VistaCategorias } from './components/VistaCategorias'
import { VistaFijos } from './components/VistaFijos'
import { VistaMovimientos } from './components/VistaMovimientos'
import { VistaResumen } from './components/VistaResumen'
import { buscarCorreosBanco } from './db/correosBanco'
import type { CorreoBanco, Movimiento } from './db/tipos'
import { fechaParaMes, hoy, mesDe } from './lib/fechas'

type Pestana = 'resumen' | 'movimientos' | 'fijos' | 'categorias' | 'ajustes'

const PESTANAS: { id: Pestana; etiqueta: string; icono: string }[] = [
  { id: 'resumen', etiqueta: 'Resumen', icono: '📊' },
  { id: 'movimientos', etiqueta: 'Movimientos', icono: '📋' },
  { id: 'fijos', etiqueta: 'Fijos', icono: '🔁' },
  { id: 'categorias', etiqueta: 'Categorías', icono: '🏷️' },
  { id: 'ajustes', etiqueta: 'Ajustes', icono: '⚙️' },
]

/** Pestañas que dependen del mes elegido y permiten agregar movimientos. */
const CON_MES: Pestana[] = ['resumen', 'movimientos']

/** Espera mínima entre búsquedas automáticas de correos del banco. */
const PAUSA_BUSQUEDA_MS = 60_000

/** null = sin formulario abierto; {} = movimiento nuevo; { movimiento } = edición; { correo } = clasificar alerta del banco. */
type Editor = { movimiento?: Movimiento; correo?: CorreoBanco } | null

function App() {
  const [pestana, setPestana] = useState<Pestana>('resumen')
  const [editor, setEditor] = useState<Editor>(null)
  const [mes, setMes] = useState(mesDe(hoy()))

  useEffect(() => {
    // Pedir almacenamiento persistente para que el sistema no borre los datos por falta de espacio.
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  useEffect(() => {
    // Trae los correos nuevos del banco al abrir la app y cada vez que vuelve a primer plano.
    let ultima = 0
    const buscar = () => {
      if (document.visibilityState !== 'visible' || Date.now() - ultima < PAUSA_BUSQUEDA_MS) return
      ultima = Date.now()
      buscarCorreosBanco().catch(() => {}) // el error queda guardado y se muestra en Ajustes
    }
    buscar()
    document.addEventListener('visibilitychange', buscar)
    return () => document.removeEventListener('visibilitychange', buscar)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pestana, editor])

  if (editor) {
    return (
      <main className="app">
        <FormMovimiento
          key={editor.movimiento?.id ?? editor.correo?.id ?? 'nuevo'}
          inicial={editor.movimiento}
          correo={editor.correo}
          fechaInicial={fechaParaMes(mes)}
          onListo={() => setEditor(null)}
        />
      </main>
    )
  }

  const conMes = CON_MES.includes(pestana)

  return (
    <>
      <main className="app con-barra">
        <header>
          <h1>{PESTANAS.find((p) => p.id === pestana)!.etiqueta}</h1>
        </header>

        {conMes && <SelectorMes mes={mes} onCambiar={setMes} />}

        {pestana === 'resumen' && <VistaResumen mes={mes} onIrAjustes={() => setPestana('ajustes')} onClasificar={(correo) => setEditor({ correo })} />}
        {pestana === 'movimientos' && <VistaMovimientos mes={mes} onEditar={(movimiento) => setEditor({ movimiento })} />}
        {pestana === 'fijos' && <VistaFijos />}
        {pestana === 'categorias' && <VistaCategorias />}
        {pestana === 'ajustes' && <VistaAjustes />}
      </main>

      {conMes && (
        <button className="boton-flotante" aria-label="Agregar movimiento" onClick={() => setEditor({})}>
          +
        </button>
      )}

      <nav className="barra-inferior">
        {PESTANAS.map((p) => (
          <button key={p.id} className={pestana === p.id ? 'activa' : ''} onClick={() => setPestana(p.id)}>
            <span aria-hidden="true">{p.icono}</span>
            {p.etiqueta}
          </button>
        ))}
      </nav>
    </>
  )
}

export default App
