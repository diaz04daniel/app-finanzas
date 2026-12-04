import { leerComprobante, nucleoAlerta } from '../lib/comprobante'
import { hoy } from '../lib/fechas'
import { db } from './db'
import { agregarMovimiento, type MovimientoNuevo } from './movimientos'
import type { CorreoBanco } from './tipos'

/**
 * Trae las alertas de Bancolombia desde Gmail a través del Apps Script del usuario
 * (docs/gmail-bancolombia.md). Los datos de la app siguen en el iPhone: el script
 * solo entrega el texto de los correos.
 */

const CLAVE_ENLACE = 'bancoEnlace'
const CLAVE_DESDE = 'bancoDesde'
const CLAVE_ULTIMA = 'bancoUltimaBusqueda'
const CLAVE_ERROR = 'bancoError'
/** Margen al pedir correos desde la última búsqueda, por si Gmail tarda en indexar. */
const MARGEN_MS = 3 * 86_400_000

export interface ConfigBanco {
  enlace: string
  /** AAAA-MM-DD: no se traen correos anteriores a esta fecha. */
  desde: string
}

export interface EstadoBanco {
  /** Fecha-hora ISO de la última búsqueda que funcionó. */
  ultima: string | null
  error: string | null
}

export function leerConfigBanco(): ConfigBanco | null {
  const enlace = localStorage.getItem(CLAVE_ENLACE)
  if (!enlace) return null
  return { enlace, desde: localStorage.getItem(CLAVE_DESDE) ?? hoy() }
}

/** Revisa que el enlace sea el de una aplicación web de Apps Script con su clave. */
export function validarEnlace(texto: string): string {
  let url: URL
  try {
    url = new URL(texto.trim())
  } catch {
    throw new Error('El enlace no es válido. Cópialo completo, empieza por https://script.google.com/')
  }
  if (url.protocol !== 'https:' || !/(^|\.)script\.google\.com$/.test(url.hostname) || !url.pathname.endsWith('/exec')) {
    throw new Error('El enlace debe ser el de la aplicación web del script (https://script.google.com/…/exec?clave=…).')
  }
  if (!url.searchParams.get('clave')) throw new Error('Al enlace le falta la parte ?clave=… que muestra configurar().')
  return url.toString()
}

export function guardarConfigBanco(c: ConfigBanco): void {
  localStorage.setItem(CLAVE_ENLACE, validarEnlace(c.enlace))
  localStorage.setItem(CLAVE_DESDE, c.desde)
  localStorage.removeItem(CLAVE_ULTIMA)
  localStorage.removeItem(CLAVE_ERROR)
}

export function quitarConfigBanco(): void {
  for (const k of [CLAVE_ENLACE, CLAVE_DESDE, CLAVE_ULTIMA, CLAVE_ERROR]) localStorage.removeItem(k)
}

export function leerEstadoBanco(): EstadoBanco {
  return { ultima: localStorage.getItem(CLAVE_ULTIMA), error: localStorage.getItem(CLAVE_ERROR) }
}

interface RespuestaScript {
  correos?: { id: string; fecha: string; texto: string }[]
  error?: string
}

let enCurso: Promise<number> | null = null

/**
 * Busca correos nuevos y los deja en la bandeja como pendientes. Devuelve cuántos llegaron.
 * Sin configuración no hace nada. Si ya hay una búsqueda en curso, devuelve esa misma.
 */
export function buscarCorreosBanco(): Promise<number> {
  enCurso ??= buscar().finally(() => {
    enCurso = null
  })
  return enCurso
}

async function buscar(): Promise<number> {
  const config = leerConfigBanco()
  if (!config) return 0
  const inicioDia = new Date(`${config.desde}T00:00:00`).getTime()
  const ultima = localStorage.getItem(CLAVE_ULTIMA)
  const desdeMs = ultima ? Math.max(inicioDia, new Date(ultima).getTime() - MARGEN_MS) : inicioDia
  const empezo = new Date().toISOString()

  try {
    const url = new URL(config.enlace)
    url.searchParams.set('desde', String(Math.floor(desdeMs / 1000)))
    // Evita respuestas en caché con un parámetro distinto cada vez. No usar `cache: 'no-store'`:
    // Safari agrega entonces Cache-Control a la petición, eso exige una consulta OPTIONS previa
    // y Apps Script la responde sin cabeceras CORS, así que la petición falla.
    url.searchParams.set('t', String(Date.now()))
    let r: Response
    try {
      r = await fetch(url)
    } catch (e) {
      if (!navigator.onLine) throw new Error('Sin conexión.')
      throw new Error(`No se pudo conectar con el script (${e instanceof Error ? e.message : String(e)}).`)
    }
    const cuerpo = await r.text()
    let respuesta: RespuestaScript
    try {
      respuesta = JSON.parse(cuerpo) as RespuestaScript
    } catch {
      const titulo = cuerpo.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim()
      throw new Error(
        `El script respondió ${r.status} sin datos${titulo ? ` ("${titulo}")` : ''}. Revisa que esté implementado con acceso "Cualquier usuario".`,
      )
    }
    if (respuesta.error === 'clave') throw new Error('La clave del enlace no coincide con la del script. Vuelve a copiar el enlace.')
    if (!Array.isArray(respuesta.correos)) throw new Error('El script respondió algo inesperado.')

    const recibidos = respuesta.correos.filter(
      (c) => typeof c.id === 'string' && typeof c.texto === 'string' && new Date(c.fecha).getTime() >= inicioDia,
    )
    const nuevos = await db.transaction('rw', db.correosBanco, async () => {
      const existentes = await db.correosBanco.bulkGet(recibidos.map((c) => c.id))
      const agregar: CorreoBanco[] = recibidos
        .filter((_, i) => !existentes[i])
        .map((c): CorreoBanco => {
          const texto = nucleoAlerta(c.texto.replace(/\s+/g, ' ').trim()).slice(0, 1000)
          // Sin monto no es un movimiento (p. ej. "Ya registraste tu llave"): se guarda descartado.
          return leerComprobante(texto)
            ? { id: c.id, recibidoEn: new Date(c.fecha).toISOString(), texto, estado: 'pendiente' }
            : { id: c.id, recibidoEn: new Date(c.fecha).toISOString(), texto: '', estado: 'descartado' }
        })
      await db.correosBanco.bulkPut(agregar)
      return agregar.filter((c) => c.estado === 'pendiente').length
    })
    localStorage.setItem(CLAVE_ULTIMA, empezo)
    localStorage.removeItem(CLAVE_ERROR)
    return nuevos
  } catch (e) {
    localStorage.setItem(CLAVE_ERROR, e instanceof Error ? e.message : 'No se pudieron traer los correos.')
    throw e
  }
}

/** Correos por clasificar, del más reciente al más antiguo. */
export async function correosPendientes(): Promise<CorreoBanco[]> {
  const lista = await db.correosBanco.where('estado').equals('pendiente').toArray()
  return lista.sort((a, b) => b.recibidoEn.localeCompare(a.recibidoEn))
}

export async function descartarCorreo(id: string): Promise<void> {
  await db.correosBanco.update(id, { estado: 'descartado', texto: '' })
}

/** Guarda el movimiento y saca el correo de la bandeja en una sola transacción. */
export async function registrarDesdeCorreo(correoId: string, datos: MovimientoNuevo): Promise<void> {
  await db.transaction('rw', db.movimientos, db.correosBanco, async () => {
    await agregarMovimiento(datos)
    await db.correosBanco.update(correoId, { estado: 'registrado', texto: '' })
  })
}
