import type { TipoMovimiento } from '../db/tipos'

/** Datos que se pueden sacar del texto de una alerta del banco (pensado para Bancolombia). */
export interface Comprobante {
  tipo: TipoMovimiento
  monto: number
  /** AAAA-MM-DD, si el texto trae fecha. */
  fecha?: string
  /** Comercio, persona o cuenta del otro lado. */
  contraparte?: string
  /** Transferencia, Compra, Pago… */
  accion: string
  /** La alerta menciona una tarjeta de crédito. */
  credito: boolean
}

/**
 * "$50,000.00", "$50.000,00", "$50.000" o "$1,500,000" → entero en pesos.
 * Si el último separador va seguido de exactamente dos dígitos, son centavos.
 */
export function leerMontoBanco(texto: string): number {
  const limpio = texto.trim()
  const m = limpio.match(/^(.*?)(?:[.,](\d{2}))?$/)
  if (!m) return 0
  const enteros = m[1].replace(/\D/g, '')
  if (!enteros) return 0
  const centavos = m[2] ? Number(m[2]) : 0
  return Math.round(Number(enteros) + centavos / 100)
}

const INGRESO =
  /\b(recibiste|te (?:enviaron|transfirieron|consignaron|abonaron|pagaron)|abono|consignaci[oó]n|recepci[oó]n de (?:una )?transferencia)\b/i

const ACCIONES: [RegExp, string][] = [
  [/\btransfer/i, 'Transferencia'],
  [/\bcompr/i, 'Compra'],
  [/\bpag/i, 'Pago'],
  [/\bretir/i, 'Retiro'],
  [/\bconsign|\babono/i, 'Consignación'],
]

const PATRONES_CONTRAPARTE: RegExp[] = [
  // "transferiste $X a la llave @x desde tu cuenta *5123 a MARÍA RESTREPO el 26/11/26"
  /\bdesde\s+tu\s+cuenta\s+\*?\d+\s+a\s+(.+?)\s+el\s+\d/i,
  // "Recibiste un pago de Nomina de ATENTO por $X", "recibiste una transferencia de JUAN por $X"
  /\b(?:pago|transferencia)\s+de\s+(.+?)\s+por\s+\$/i,
  // "Compraste $25.900 en RAPPI con tu T.Deb"
  /\ben\s+(.+?)\s+con\s+(?:tu|su)\b/i,
  // "Recibiste una transferencia por $X de JUAN PEREZ en tu cuenta"
  /\bde\s+(.+?)\s+(?:en|a)\s+(?:tu|su)\s+(?:cuenta|cta|producto)/i,
  // "Pagaste $X a EMPRESA desde tu cuenta"
  /\ba\s+(.+?)\s+desde\b/i,
  // "... a la cuenta *12345678"
  /\ba\s+(?:la\s+)?(?:cuenta|cta\.?|llave)\s+([*\w@.-]+)/i,
]

function buscarFecha(texto: string): string | undefined {
  // DD/MM/AAAA o DD/MM/AA (las alertas de llaves usan "26/11/26").
  const dmy = texto.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})\b/)
  if (dmy) {
    const anio = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3]
    return `${anio}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`
  }
  const ymd = texto.match(/\b(\d{4})[-/](\d{2})[-/](\d{2})\b/)
  if (ymd) return `${ymd[1]}-${ymd[2]}-${ymd[3]}`
  return undefined
}

function buscarContraparte(texto: string): string | undefined {
  for (const patron of PATRONES_CONTRAPARTE) {
    const m = texto.match(patron)
    if (!m) continue
    const valor = m[1].replace(/\$\s?[\d.,]+/g, '').trim()
    // Descarta capturas que son solo números de producto propios ("*1234") o frases largas.
    if (valor && valor.length <= 60 && !/^(?:tu|su)\b/i.test(valor)) return valor
  }
  return undefined
}

/**
 * El correo trae publicidad y consejos de seguridad (que mencionan "tarjeta de crédito", "compres"…).
 * Se queda solo con la frase de la alerta: desde "Bancolombia:" hasta "Si tienes dudas".
 * Si no encuentra ese inicio (texto pegado a mano, SMS), usa todo el texto.
 */
export function nucleoAlerta(texto: string): string {
  const inicio = texto.search(/\bBancolombia\s*:/i)
  if (inicio < 0) return texto
  const resto = texto.slice(inicio)
  // Cada tipo de alerta cierra distinto: "Si tienes dudas", "¿Dudas? Llamanos", "Dudas al 01800…",
  // "Con codigo QR es facil…"; "[image:" marca el inicio de la publicidad en el texto plano.
  const fin = resto.search(/\bSi tienes dudas\b|\bTienes dudas\b|\bDudas\b|\bSiempre a tu lado\b|\bCon (?:c[oó]digo QR|Bre-?b|llaves)\b|\[image:/i)
  return (fin < 0 ? resto : resto.slice(0, fin)).replace(/[\s¿]+$/, '')
}

/** Lee el texto de una alerta del banco. Devuelve null si no encuentra un monto. */
export function leerComprobante(textoOriginal: string): Comprobante | null {
  const texto = nucleoAlerta(textoOriginal.replace(/\s+/g, ' ').trim())
  const montoTexto = texto.match(/\$\s?(\d[\d.,]*\d|\d)/)
  if (!montoTexto) return null
  const monto = leerMontoBanco(montoTexto[1])
  if (monto <= 0) return null

  return {
    tipo: INGRESO.test(texto) ? 'ingreso' : 'gasto',
    monto,
    fecha: buscarFecha(texto),
    contraparte: buscarContraparte(texto),
    accion: ACCIONES.find(([re]) => re.test(texto))?.[1] ?? 'Movimiento',
    credito: /\bT\.?\s?Cred|tarjeta de cr[eé]dito/i.test(texto),
  }
}
