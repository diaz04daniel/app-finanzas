# Comprobantes de Bancolombia → app de finanzas (con Atajo)

> Alternativa manual. La forma automática está en [gmail-bancolombia.md](gmail-bancolombia.md).

Flujo: llega el correo de Bancolombia → un Atajo de iOS copia su texto y te avisa → abres la app, tocas **+** y luego **📋 Pegar comprobante del banco** → revisas y guardas.

La app nunca lee el correo directamente: solo lee lo que hay en el portapapeles cuando tocas el botón.

## 1. Que el correo llegue a la app Mail de Apple

Las automatizaciones de Atajos solo se activan con la app **Mail** de Apple, no con la app de Gmail. Elige una de estas dos formas:

### A. Reenviar a iCloud (recomendada: llega al instante)
1. En un computador, abre Gmail en la web → ⚙️ **Ver todos los ajustes** → **Reenvío y correo POP/IMAP** → **Añadir una dirección de reenvío** → escribe tu correo `@icloud.com` y confírmalo con el código que llega.
2. Crea un filtro: en la barra de búsqueda escribe `from:alertasynotificaciones@ayn.notificacionesbancolombia.com` → **Crear filtro** → marca **Reenviarlo a** tu correo de iCloud → **Crear filtro**.
   (No actives el reenvío de *todo* el correo; solo el filtro).
3. En el iPhone, verifica que Mail tenga activo iCloud (Ajustes → [tu nombre] → iCloud → Correo de iCloud).

### B. Agregar la cuenta de Gmail a Mail
Ajustes → Apps → Mail → Cuentas → Añadir cuenta → Google. Gmail no tiene *push* en Mail: los correos se descargan cada 15 minutos o más (Ajustes → Mail → Cuentas → Obtener datos), así que el aviso puede tardar.

Con cualquiera de las dos, si no quieres notificaciones dobles, apaga las notificaciones de Mail (Ajustes → Notificaciones → Mail).

## 2. Crear la automatización en Atajos

1. App **Atajos** → pestaña **Automatización** → **+** → **Correo**.
2. **Remitente:** `alertasynotificaciones@ayn.notificacionesbancolombia.com` (con el reenvío a iCloud el remitente se conserva).
3. Elige **Ejecutar inmediatamente** (y desactiva "Notificar al ejecutar" si aparece).
4. **Nueva automatización en blanco** y agrega estas acciones:
   1. **Copiar al portapapeles** → toca el campo y elige la variable **Entrada del atajo**. Toca otra vez la variable y elige la propiedad **Contenido** (el cuerpo del correo).
   2. **Mostrar notificación** → texto: `Comprobante Bancolombia copiado. Abre Finanzas → + → Pegar comprobante`.
5. Guarda.

Los nombres de las acciones pueden variar un poco según la versión de iOS.

## 3. Registrar el movimiento

1. Abre la app desde su ícono en la pantalla de inicio (no desde Safari: cada una guarda sus datos por separado).
2. Toca **+** → **📋 Pegar comprobante del banco** → iOS muestra la burbuja **Pegar**: tócala.
3. La app llena tipo, monto, fecha, nota (comercio o destinatario) y medio de pago. Si ya usaste ese comercio antes, también la categoría.
4. Revisa, elige la categoría si falta y **Guardar**.

Si la app avisa de un posible duplicado, es porque ya hay un movimiento del mismo tipo, monto y fecha.

Si no se puede leer el portapapeles, aparece una caja para pegar el texto a mano. También sirve sin el Atajo: copia el texto del correo desde Gmail y pégalo ahí.

## Qué detecta

- **Monto:** el primer `$...` del texto (acepta `$50,000.00`, `$50.000,00` y `$50.000`).
- **Fecha:** `DD/MM/AAAA`; si no hay, la del formulario.
- **Ingreso** si dice "recibiste", "te transfirieron", "abono", "consignación"…; si no, **gasto**.
- **Medio de pago:** si menciona tarjeta de crédito, el primer medio de crédito; si no, un medio activo cuyo nombre contenga "Bancolombia" o, si no hay, el de débito. Conviene crear un medio llamado **Bancolombia** en Categorías → medios de pago.
