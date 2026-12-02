import { useEffect, useState } from 'react'
import { FormMovimiento } from './components/FormMovimiento'
import { SelectorMes } from './components/SelectorMes'
import { VistaFijos } from './components/VistaFijos'
import { VistaMovimientos } from './components/VistaMovimientos'
import { VistaResumen } from './components/VistaResumen'
import { fechaParaMes, hoy, mesDe } from './lib/fechas'

type Pestana = 'resumen' | 'movimientos' | 'fijos'

const PESTANAS: { id: Pestana; etiqueta: string; icono: string }[] = [
  { id: 'resumen', etiqueta: 'Resumen', icono: '📊' },
  { id: 'movimientos', etiqueta: 'Movimientos', icono: '📋' },
  { id: 'fijos', etiqueta: 'Fijos', icono: '🔁' },
]

function App() {
  const [pestana, setPestana] = useState<Pestana>('resumen')
  const [nuevo, setNuevo] = useState(false)
  const [mes, setMes] = useState(mesDe(hoy()))

  useEffect(() => {
    // Pedir almacenamiento persistente para que el sistema no borre los datos por falta de espacio.
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  if (nuevo) {
    return (
      <main className="app">
        <FormMovimiento fechaInicial={fechaParaMes(mes)} onGuardado={() => setNuevo(false)} onCancelar={() => setNuevo(false)} />
      </main>
    )
  }

  return (
    <>
      <main className="app con-barra">
        <header>
          <h1>{PESTANAS.find((p) => p.id === pestana)!.etiqueta}</h1>
        </header>

        {pestana !== 'fijos' && <SelectorMes mes={mes} onCambiar={setMes} />}

        {pestana === 'resumen' && <VistaResumen mes={mes} />}
        {pestana === 'movimientos' && <VistaMovimientos mes={mes} />}
        {pestana === 'fijos' && <VistaFijos />}
      </main>

      {pestana !== 'fijos' && (
        <button className="boton-flotante" aria-label="Agregar movimiento" onClick={() => setNuevo(true)}>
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
