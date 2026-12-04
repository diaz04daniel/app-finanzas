import { useState } from 'react'
import {
  buscarCorreosBanco,
  guardarConfigBanco,
  leerConfigBanco,
  leerEstadoBanco,
  quitarConfigBanco,
} from '../db/correosBanco'
import { fechaCorta, hoy } from '../lib/fechas'

type Mensaje = { tipo: 'ok' | 'error'; texto: string } | null

/** Conexión con el Apps Script que entrega las alertas de Bancolombia desde Gmail. */
export function AjustesBanco() {
  const [config, setConfig] = useState(leerConfigBanco())
  const [estado, setEstado] = useState(leerEstadoBanco())
  const [enlace, setEnlace] = useState('')
  const [desde, setDesde] = useState(hoy())
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState<Mensaje>(null)

  async function buscarAhora() {
    setOcupado(true)
    setMensaje(null)
    try {
      const n = await buscarCorreosBanco()
      setMensaje({
        tipo: 'ok',
        texto: n === 0 ? 'No hay movimientos nuevos.' : `${n} ${n === 1 ? 'movimiento nuevo' : 'movimientos nuevos'} en Resumen para clasificar.`,
      })
    } catch (e) {
      setMensaje({ tipo: 'error', texto: e instanceof Error ? e.message : 'No se pudieron traer los correos.' })
    } finally {
      setEstado(leerEstadoBanco())
      setOcupado(false)
    }
  }

  async function conectar() {
    setMensaje(null)
    try {
      guardarConfigBanco({ enlace, desde })
    } catch (e) {
      setMensaje({ tipo: 'error', texto: e instanceof Error ? e.message : 'El enlace no es válido.' })
      return
    }
    setConfig(leerConfigBanco())
    setEnlace('')
    await buscarAhora()
  }

  function desconectar() {
    if (!confirm('¿Dejar de traer los correos del banco? Lo que ya está en la bandeja se conserva.')) return
    quitarConfigBanco()
    setConfig(null)
    setEstado(leerEstadoBanco())
    setMensaje(null)
  }

  return (
    <section className="tarjeta">
      <h2>Correos de Bancolombia</h2>
      {config ? (
        <>
          <p className="texto">
            Al abrir la app se traen las alertas nuevas de tu Gmail (desde el {fechaCorta(config.desde)}) y quedan en Resumen
            para clasificarlas o descartarlas.
          </p>
          <p className={`estado-respaldo ${estado.error ? 'alerta' : ''}`}>
            {estado.error
              ? `Último intento falló: ${estado.error}`
              : estado.ultima
                ? `Última búsqueda: ${new Date(estado.ultima).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })}`
                : 'Aún no se ha buscado.'}
          </p>
          <button className="boton-principal" disabled={ocupado} onClick={buscarAhora}>
            {ocupado ? 'Buscando…' : 'Buscar ahora'}
          </button>
          <button className="boton-secundario" onClick={desconectar}>
            Desconectar
          </button>
        </>
      ) : (
        <>
          <p className="texto">
            Pega el enlace que muestra el script de Google al ejecutar <code>configurar()</code>. Los pasos están en
            docs/gmail-bancolombia.md.
          </p>
          <label className="campo">
            <span>Enlace del script</span>
            <input
              type="url"
              placeholder="https://script.google.com/macros/s/…/exec?clave=…"
              value={enlace}
              onChange={(e) => setEnlace(e.target.value)}
            />
          </label>
          <label className="campo">
            <span>Traer correos desde</span>
            <input type="date" value={desde} max={hoy()} onChange={(e) => setDesde(e.target.value)} />
          </label>
          <button className="boton-principal" disabled={ocupado || !enlace.trim() || !desde} onClick={conectar}>
            {ocupado ? 'Conectando…' : 'Conectar'}
          </button>
        </>
      )}
      {mensaje && <p className={mensaje.tipo === 'ok' ? 'exito' : 'error'}>{mensaje.texto}</p>}
    </section>
  )
}
