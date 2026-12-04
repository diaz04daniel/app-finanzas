# Alertas de Bancolombia automáticas (Gmail → app)

Cada vez que abres la app (o vuelves a ella), trae de tu Gmail las alertas nuevas de Bancolombia y las deja en **Resumen → 🏦 Del banco**. Ahí tocas **Clasificar** (eliges categoría y guardas) o **Descartar**. Un movimiento solo cuenta cuando lo clasificas.

Cómo funciona: un script de Google (Apps Script) que corre en **tu** cuenta lee esos correos y se los entrega a la app por un enlace con una clave secreta. Los datos de la app siguen solo en el iPhone. No necesitas el Atajo ni reenviar correos a iCloud.

## 1. Crear el script (una vez, en un computador)

1. Entra a <https://script.google.com> con la cuenta de Gmail donde llegan las alertas → **Nuevo proyecto**. Ponle de nombre `Finanzas Bancolombia`.
2. Borra lo que hay en `Código.gs` y pega todo el contenido de [gmail-bancolombia.gs](gmail-bancolombia.gs). Guarda (💾).
3. **Implementar → Nueva implementación** → en el engranaje elige **Aplicación web**:
   - **Ejecutar como:** Yo
   - **Quién tiene acceso:** Cualquier usuario
   - **Implementar** → **Autorizar acceso** → elige tu cuenta. Google dirá *"Google no verificó esta app"*: es tu propio script; toca **Configuración avanzada → Ir a Finanzas Bancolombia (no seguro) → Permitir**. Solo pide leer el correo.
4. En el editor, arriba, elige la función **configurar** y toca **Ejecutar**. Abajo, en el **Registro de ejecución**, aparece:
   `Enlace para la app: https://script.google.com/macros/s/…/exec?clave=…`
   Copia ese enlace completo.

"Cualquier usuario" significa que cualquiera **con el enlace completo** podría leer tus alertas de Bancolombia; sin la clave el script no entrega nada. Trata el enlace como una contraseña. Si se filtra, ejecuta `nuevaClave` y vuelve a conectar la app con el enlace nuevo.

## 2. Pasar el enlace al iPhone

Envíatelo de forma privada (Notas de iCloud, AirDrop o un correo a ti mismo) y cópialo en el iPhone.

## 3. Conectar la app

1. Abre la app desde el ícono de la pantalla de inicio.
2. **Ajustes → Correos de Bancolombia** → pega el enlace.
3. **Traer correos desde:** la fecha desde la que quieres que lleguen alertas (por defecto, hoy). Si ya registraste a mano movimientos de días anteriores, no elijas una fecha más vieja o te llegarán repetidos.
4. **Conectar.** Si hay alertas, aparecen en Resumen.

## Uso diario

- No tienes que hacer nada: al abrir la app, las alertas nuevas aparecen en **Resumen → 🏦 Del banco**.
- **Clasificar** abre el formulario lleno (tipo, monto, fecha, nota y medio de pago; la categoría si ya usaste esa contraparte). Eliges lo que falte y **Guardar**. Ahí mismo puedes **Descartar movimiento**.
- **Descartar** lo saca de la bandeja para siempre (no vuelve a aparecer).
- **Ajustes → Buscar ahora** fuerza una búsqueda y muestra si hubo un error.

## Si cambias el script

Edita el código y luego **Implementar → Gestionar implementaciones → ✏️ → Versión: Nueva versión → Implementar**. Así el enlace no cambia. (Si creas una implementación nueva, el enlace cambia y debes volver a conectar la app).

## Problemas

- **"El script no respondió con datos"**: la implementación no está con acceso *Cualquier usuario*, o el enlace no es el que termina en `/exec`.
- **"La clave del enlace no coincide"**: se ejecutó `nuevaClave`; copia el enlace nuevo.
- **No llega nada**: revisa en Gmail que las alertas vengan de `alertasynotificaciones@ayn.notificacionesbancolombia.com` y que su fecha sea posterior a la de **Traer correos desde**.
- La app no puede revisar correos con la app cerrada (iOS no lo permite en apps web): llegan al abrirla.
