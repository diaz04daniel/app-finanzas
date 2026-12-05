/**
 * Apps Script para la app de finanzas: entrega a la app las alertas de Bancolombia
 * que llegan a tu Gmail. Se instala en script.google.com con tu cuenta (ver
 * docs/gmail-bancolombia.md). Solo lee; no borra ni marca correos.
 */

/** Dominio de las alertas: Bancolombia usa varias direcciones (p. ej. alertasynotificaciones@ayn.…, otras para transferencias recibidas). */
const REMITENTE = 'notificacionesbancolombia.com'
const MAXIMO = 200

/** Clave guardada con configurar() o, si se instaló con clasp, la de CLAVE_APP en otro archivo. */
function leerClave() {
  const guardada = PropertiesService.getScriptProperties().getProperty('CLAVE')
  if (guardada) return guardada
  return typeof CLAVE_APP !== 'undefined' ? CLAVE_APP : null
}

/** Ejecútala una vez después de implementar: crea la clave secreta y muestra el enlace para la app. */
function configurar() {
  const props = PropertiesService.getScriptProperties()
  let clave = leerClave()
  if (!clave) {
    clave = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '')
    props.setProperty('CLAVE', clave)
  }
  const url = ScriptApp.getService().getUrl() || ''
  if (/\/exec$/.test(url)) {
    Logger.log('Enlace para la app: ' + url + '?clave=' + clave)
  } else {
    Logger.log('Clave: ' + clave + ' — Copia la URL de la aplicación web (termina en /exec) desde Implementar → Gestionar implementaciones y agrégale ?clave=' + clave)
  }
}

/** Si el enlace llegó a otras manos: crea una clave nueva. Luego vuelve a conectar la app con el enlace nuevo. */
function nuevaClave() {
  PropertiesService.getScriptProperties().setProperty('CLAVE', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''))
  configurar()
}

/** La app llama: GET <enlace>?clave=...&desde=<segundos Unix>. */
function doGet(e) {
  const clave = leerClave()
  const p = (e && e.parameter) || {}
  if (!clave || p.clave !== clave) return responder({ error: 'clave' })

  const desde = Math.max(0, parseInt(p.desde, 10) || 0)
  let consulta = 'from:' + REMITENTE
  if (desde) consulta += ' after:' + desde

  const correos = []
  for (let inicio = 0; correos.length < MAXIMO; inicio += 50) {
    const hilos = GmailApp.search(consulta, inicio, 50)
    hilos.forEach(function (hilo) {
      hilo.getMessages().forEach(function (m) {
        if (m.getFrom().toLowerCase().indexOf(REMITENTE) < 0) return
        if (desde && m.getDate().getTime() / 1000 < desde) return
        correos.push({ id: m.getId(), fecha: m.getDate().toISOString(), texto: m.getPlainBody().slice(0, 4000) })
      })
    })
    if (hilos.length < 50) break
  }
  return responder({ correos: correos.slice(0, MAXIMO) })
}

function responder(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON)
}
