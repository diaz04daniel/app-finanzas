# App de finanzas personales (PWA)

Especificación completa: [docs/especificacion.md](docs/especificacion.md) (migrada desde Claude Docs: https://claude.ai/artifact/LJUwQCXWUUjzGtX7AFPLbp).

## Resumen
- PWA para iPhone, un solo usuario, datos 100% locales (IndexedDB), sin servidor.
- Moneda: solo COP, montos como enteros. Fechas como texto `AAAA-MM-DD`.
- Stack: React + TypeScript con Vite, `vite-plugin-pwa`, Dexie.js, CSS propio mobile-first, sin gráficos en v1, Git + GitHub Pages.

## Estado
- Repo: https://github.com/diaz04daniel/app-finanzas (público). App: https://diaz04daniel.github.io/app-finanzas/ (cada push a `main` despliega con Actions).
- Fase 1: hecha y probada en iPhone. Fase 2: hecha (Dexie, semilla, registrar/listar/borrar movimientos).
- Fase 3: hecha (plantillas de gastos fijos con pendientes por mes, resumen con ahorro aparte, navegación y comparación con el mes anterior).
- Fase 4: hecha (respaldo JSON/CSV con importación atómica, editar/borrar movimientos, editar categorías y medios de pago, offline probado). Barra inferior con 5 pestañas: Resumen, Movimientos, Fijos, Categorías, Ajustes.

## Decisiones tomadas al implementar
- `GastoFijo.desdeMes` (no indexado, sin cambio de versión de esquema): la plantilla solo aparece como pendiente desde el mes en que se creó.
- Una plantilla está pagada en un mes si existe un movimiento de ese mes con su `gastoFijoId`; borrar ese movimiento la vuelve pendiente.
- Ahorro = gastos cuya categoría padre es `cat-ahorro`; no entra en "gastos" ni en fijos/variables, sí en "salidas por medio de pago".
- La maqueta original de las 5 vistas no se pudo exportar del doc; las 5 pestañas actuales son una decisión propia.
- Respaldo: formato `{ app: 'app-finanzas', formato: 1, exportadoEn, datos }`. Si cambia el esquema, subir `formato` y migrar al importar. La importación valida todo antes de tocar datos y reemplaza en una sola transacción.
- CSV con separador `;` y BOM (Excel en configuración regional de Colombia).
- Exportar usa la hoja de compartir (Web Share con archivos) en iPhone y descarga como alternativa. La fecha del último respaldo vive en `localStorage` (`ultimoRespaldo`); el Resumen avisa si nunca hubo copia o tiene más de 30 días.
- Comprobantes de Bancolombia (opción 2, sin servidor): un Atajo de iOS copia el correo al portapapeles y el formulario nuevo tiene "Pegar comprobante" (`src/lib/comprobante.ts` lee el texto, `src/db/comprobantes.ts` sugiere medio, categoría por contraparte y avisa duplicados). Configuración del iPhone en [docs/atajo-bancolombia.md](docs/atajo-bancolombia.md). Sin cambio de esquema.
- Alertas automáticas (reemplaza al Atajo, que sigue funcionando como alternativa): un Apps Script en la cuenta del usuario ([docs/gmail-bancolombia.gs](docs/gmail-bancolombia.gs), guía en [docs/gmail-bancolombia.md](docs/gmail-bancolombia.md)) entrega los correos por `GET <enlace /exec>?clave=…&desde=<unix>`. La app busca al abrir y al volver a primer plano (máx. 1 vez por minuto), guarda solo la frase de la alerta (`nucleoAlerta`) en la tabla `correosBanco` (esquema v2) como `pendiente`; el usuario clasifica (se registra el movimiento y queda `registrado`) o descarta. Los correos nunca se borran de la tabla para no volver a traerlos. Enlace, fecha "desde", última búsqueda y error viven en `localStorage` (`banco*`). `correosBanco` no va en el respaldo.
- Script instalado con `clasp` desde `.apps-script/` (ignorada por Git: `Clave.js` tiene la clave secreta `CLAVE_APP`; `.clasp.json` el id del proyecto). Para actualizarlo: copiar `docs/gmail-bancolombia.gs` a `.apps-script/Codigo.js`, `npx @google/clasp push --force` y `npx @google/clasp update-deployment <id>` (el id está en `npx @google/clasp list-deployments`) para no cambiar el enlace.
- El lector de comprobantes solo mira la frase de la alerta, desde "Bancolombia:" hasta el cierre ("Si tienes dudas", "¿Dudas?", "Dudas al…", "Con codigo QR…", "[image:"): el pie del correo menciona "tarjeta de crédito" y confundía el medio de pago. Probado con 61 alertas reales (compras T.Deb, pagos, transferencias por cuenta y por llave, QR, nómina). Las alertas sin monto se guardan descartadas.
- Categorías y medios de pago se ocultan, nunca se borran. Los selectores muestran el valor ya elegido aunque esté oculto.

## Estructura
- `src/db/`: tipos, esquema Dexie (`db.ts`, versionado), semilla de categorías y medios de pago, operaciones de movimientos.
- `src/lib/`: formato COP y fechas locales.
- `src/components/`: formulario y lista de movimientos.

## Fases
1. **Base:** proyecto Vite, repo en GitHub, manifiesto, ícono, publicación en GitHub Pages, probar instalación en iPhone.
2. **Datos:** Dexie, categorías iniciales, registrar y listar movimientos.
3. **Gastos fijos y resumen:** plantillas, pendientes del mes, resumen, navegación entre meses.
4. **Respaldo y pulido:** exportar/importar JSON y CSV, offline probado, ajustes visuales.

## Reglas
- Formato de moneda: `Intl.NumberFormat('es-CO', {style: 'currency', currency: 'COP'})`.
- Llamar `navigator.storage.persist()` al iniciar.
- Versionar el esquema de Dexie desde el inicio.
