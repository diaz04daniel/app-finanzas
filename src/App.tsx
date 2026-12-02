import { useEffect, useState } from 'react'
import { formatoCOP } from './lib/formato'

type EstadoAlmacenamiento = 'verificando' | 'persistente' | 'no-persistente' | 'no-soportado'

function App() {
  const [almacenamiento, setAlmacenamiento] = useState<EstadoAlmacenamiento>('verificando')
  const instalada =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true

  useEffect(() => {
    // Pedir almacenamiento persistente para que el sistema no borre los datos por falta de espacio.
    if (!navigator.storage?.persist) {
      setAlmacenamiento('no-soportado')
      return
    }
    navigator.storage
      .persist()
      .then((ok) => setAlmacenamiento(ok ? 'persistente' : 'no-persistente'))
      .catch(() => setAlmacenamiento('no-persistente'))
  }, [])

  return (
    <main className="app">
      <header>
        <h1>Finanzas</h1>
        <p className="sub">Fase 1 · base de la PWA</p>
      </header>

      <section className="tarjeta">
        <h2>Balance del mes</h2>
        <p className="monto">{formatoCOP(0)}</p>
      </section>

      <section className="tarjeta">
        <h2>Estado</h2>
        <ul>
          <li>Modo: {instalada ? 'app instalada' : 'navegador (agrégala a la pantalla de inicio)'}</li>
          <li>Almacenamiento: {almacenamiento}</li>
          <li>Conexión: {navigator.onLine ? 'en línea' : 'sin conexión'}</li>
        </ul>
      </section>
    </main>
  )
}

export default App
