import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { db } from '../db/db'
import { crearRespaldo, movimientosCSV, restaurarRespaldo, validarRespaldo } from '../db/respaldo'
import { diasDesdeRespaldo, guardarArchivo, marcarRespaldo } from '../lib/archivos'
import { hoy } from '../lib/fechas'
import { AjustesBanco } from './AjustesBanco'

type Mensaje = { tipo: 'ok' | 'error'; texto: string } | null

export function VistaAjustes() {
  const [mensaje, setMensaje] = useState<Mensaje>(null)
  const [dias, setDias] = useState(diasDesdeRespaldo())
  const [ocupado, setOcupado] = useState(false)
  const archivo = useRef<HTMLInputElement>(null)
  const conteo = useLiveQuery(async () => ({
    movimientos: await db.movimientos.count(),
    fijos: await db.gastosFijos.count(),
  }))

  async function exportarJSON() {
    setMensaje(null)
    const r = await crearRespaldo()
    const resultado = await guardarArchivo(`finanzas-respaldo-${hoy()}.json`, JSON.stringify(r, null, 1), 'application/json')
    if (resultado === 'cancelado') return
    marcarRespaldo()
    setDias(0)
    setMensaje({ tipo: 'ok', texto: `Copia creada con ${r.datos.movimientos.length} movimientos. Guárdala en Archivos o iCloud Drive.` })
  }

  async function exportarCSV() {
    setMensaje(null)
    const csv = await movimientosCSV()
    const resultado = await guardarArchivo(`finanzas-movimientos-${hoy()}.csv`, csv, 'text/csv')
    if (resultado !== 'cancelado') setMensaje({ tipo: 'ok', texto: 'CSV listo para abrir en Excel o Numbers.' })
  }

  async function importar(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = '' // permite volver a elegir el mismo archivo
    if (!f) return
    setMensaje(null)
    setOcupado(true)
    try {
      let json: unknown
      try {
        json = JSON.parse(await f.text())
      } catch {
        throw new Error('El archivo no es un JSON válido.')
      }
      const r = validarRespaldo(json)
      const fecha = new Date(r.exportadoEn).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })
      const ok = confirm(
        `Esto reemplaza TODOS los datos actuales (${conteo?.movimientos ?? 0} movimientos) por la copia del ${fecha} ` +
          `(${r.datos.movimientos.length} movimientos, ${r.datos.gastosFijos.length} gastos fijos). ¿Continuar?`,
      )
      if (!ok) return
      await restaurarRespaldo(r)
      setMensaje({ tipo: 'ok', texto: `Copia restaurada: ${r.datos.movimientos.length} movimientos.` })
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err instanceof Error ? err.message : 'No se pudo importar la copia.' })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <section className="tarjeta">
        <h2>Copia de seguridad</h2>
        <p className="texto">
          Los datos viven solo en este iPhone. Si borras la app o cambias de celular se pierden, salvo que tengas una copia.
        </p>
        <p className={`estado-respaldo ${dias === null || dias > 30 ? 'alerta' : ''}`}>
          {dias === null ? 'Aún no has hecho ninguna copia.' : dias === 0 ? 'Última copia: hoy.' : `Última copia: hace ${dias} ${dias === 1 ? 'día' : 'días'}.`}
        </p>
        <button className="boton-principal" onClick={exportarJSON}>
          Exportar copia (JSON)
        </button>
        <button className="boton-secundario" onClick={exportarCSV}>
          Exportar movimientos (CSV para Excel)
        </button>
        <button className="boton-secundario" disabled={ocupado} onClick={() => archivo.current?.click()}>
          {ocupado ? 'Importando…' : 'Importar copia (JSON)'}
        </button>
        <input ref={archivo} type="file" accept="application/json,.json" hidden onChange={importar} />
        {mensaje && <p className={mensaje.tipo === 'ok' ? 'exito' : 'error'}>{mensaje.texto}</p>}
      </section>

      <AjustesBanco />

      <EstadoApp movimientos={conteo?.movimientos} fijos={conteo?.fijos} />
    </>
  )
}

function EstadoApp({ movimientos, fijos }: { movimientos?: number; fijos?: number }) {
  const [persistente, setPersistente] = useState<boolean | null>(null)
  const [enLinea, setEnLinea] = useState(navigator.onLine)
  const instalada =
    window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersistente).catch(() => setPersistente(false))
    const cambio = () => setEnLinea(navigator.onLine)
    window.addEventListener('online', cambio)
    window.addEventListener('offline', cambio)
    return () => {
      window.removeEventListener('online', cambio)
      window.removeEventListener('offline', cambio)
    }
  }, [])

  return (
    <section className="tarjeta">
      <h2>Estado de la app</h2>
      <ul className="lista-datos">
        <li>
          <span>Modo</span>
          <span>{instalada ? 'App instalada' : 'Navegador'}</span>
        </li>
        <li>
          <span>Almacenamiento persistente</span>
          <span>{persistente === null ? '…' : persistente ? 'Sí' : 'No'}</span>
        </li>
        <li>
          <span>Conexión</span>
          <span>{enLinea ? 'En línea' : 'Sin conexión'}</span>
        </li>
        <li>
          <span>Movimientos guardados</span>
          <span>{movimientos ?? '…'}</span>
        </li>
        <li>
          <span>Gastos fijos</span>
          <span>{fijos ?? '…'}</span>
        </li>
      </ul>
      {!instalada && <p className="nota-pie">Ábrela desde el ícono de la pantalla de inicio para que Safari no borre los datos.</p>}
    </section>
  )
}
