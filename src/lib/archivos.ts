export type ResultadoGuardar = 'compartido' | 'descargado' | 'cancelado'

/**
 * Entrega un archivo al usuario. En iPhone abre la hoja de compartir
 * («Guardar en Archivos», iCloud Drive, AirDrop…); si el navegador no la
 * soporta, lo descarga.
 */
export async function guardarArchivo(nombre: string, contenido: string, tipo: string): Promise<ResultadoGuardar> {
  const archivo = new File([contenido], nombre, { type: tipo })
  if (navigator.canShare?.({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo] })
      return 'compartido'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelado'
      // Cualquier otro error: intentar con la descarga.
    }
  }
  const url = URL.createObjectURL(archivo)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'descargado'
}

const CLAVE_RESPALDO = 'ultimoRespaldo'

export function marcarRespaldo(): void {
  localStorage.setItem(CLAVE_RESPALDO, new Date().toISOString())
}

/** Días desde la última copia de seguridad; null si nunca se hizo. */
export function diasDesdeRespaldo(): number | null {
  const iso = localStorage.getItem(CLAVE_RESPALDO)
  if (!iso) return null
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
}
