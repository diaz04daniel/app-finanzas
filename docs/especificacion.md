# App de finanzas personales (PWA) — Especificación

Dec 1, 2026 · @Sebastian

## Resumen

Una app web instalable (PWA) para iPhone que registra ingresos y gastos de cada mes, separa gastos fijos de variables y los clasifica por categoría, subcategoría y medio de pago. Todo se guarda solo en el celular: sin servidor, sin cuenta y sin internet.

- **Usuario:** una sola persona (yo), en un solo dispositivo.
- **Moneda:** pesos colombianos (COP), sin decimales. Solo COP.
- **Objetivo de la v1:** saber cada mes cuánto entró, cuánto salió, cuánto fue fijo y cuánto variable, y en qué categorías se fue el dinero.
- **Fuera de la v1:** varias monedas, sincronización entre dispositivos, cuentas bancarias conectadas, contabilidad de negocio, presupuesto por categoría.

## Cómo funciona una PWA en iPhone

Una PWA es una página web que, agregada a la pantalla de inicio, se abre como una app: pantalla completa, ícono propio y funciona sin internet. El código vive en internet; los datos viven solo en el iPhone.

| Pieza | Qué hace | En esta app |
| --- | --- | --- |
| HTML, CSS y JavaScript | La interfaz y la lógica | Todo el programa |
| Manifiesto (`manifest.json`) | Nombre, ícono, colores y modo `standalone` | Hace que se abra como app y no como pestaña de Safari |
| Service worker | Guarda los archivos de la app en caché | Permite abrirla sin conexión |
| IndexedDB | Base de datos del navegador | Guarda movimientos y categorías en el celular |
| Hosting con HTTPS | Sirve los archivos la primera vez y en cada actualización | GitHub Pages, Netlify o Cloudflare Pages, gratis. Solo aloja código, nunca tus datos |

**Instalación:** abrir la URL en Safari → botón Compartir → «Agregar a pantalla de inicio». No necesita Mac, App Store ni cuenta de desarrollador.

**Lo que hay que saber del almacenamiento en iPhone:**

- Safari borra los datos de un sitio que no visitas en 7 días. Las apps agregadas a la pantalla de inicio están exentas: llevan su propio conteo de uso ([WebKit](https://webkit.org/tracking-prevention/)). Por eso la app se usa siempre desde el ícono, nunca desde Safari.
- Si borras el ícono de la pantalla de inicio, se borran los datos.
- Los datos no se sincronizan ni se respaldan solos. La app necesita un botón de exportar copia de seguridad (archivo que guardas en Archivos o iCloud Drive) y otro de importar.
- Sin notificaciones avanzadas ni widgets en la v1.

## Requisitos funcionales

La v1 cubre ocho requisitos; los marcados con «opción» tienen alternativas para elegir más abajo.

1. **RF1 – Registrar ingresos:** monto, fecha, categoría (Salario, Freelance, Otros…), medio por donde entra y nota opcional.
2. **RF2 – Registrar gastos:** monto, fecha, categoría y subcategoría, tipo fijo o variable, medio de pago y nota opcional.
3. **RF3 – Gastos fijos recurrentes (opción):** definir una vez los gastos que se repiten cada mes (arriendo, internet, celular, transporte) con monto y día de pago.
4. **RF4 – Categorías editables:** crear, renombrar, ocultar y asignar color o ícono a categorías, subcategorías y medios de pago. La app trae un set inicial.
5. **RF5 – Resumen mensual:** total ingresos, total gastos, fijos vs variables, balance del mes, y gasto por categoría, subcategoría y medio de pago. El ahorro se muestra aparte: ingresos − gastos − ahorro = lo que queda libre.
6. **RF6 – Navegar entre meses:** ver cualquier mes anterior y comparar con el anterior.
7. **RF7 – Editar y borrar movimientos**, con confirmación al borrar.
8. **RF8 – Copia de seguridad:** exportar todo a JSON (para restaurar) y a CSV (para abrir en Excel o Numbers), e importar el JSON.

### Opciones para elegir

| Tema | Opción A | Opción B | Opción C | Recomendada |
| --- | --- | --- | --- | --- |
| Gastos fijos (RF3) | ☑ Plantillas: cada mes aparecen como «pendientes» y los marcas pagados con un toque, ajustando el monto si cambió | Se registran solos el día de pago, sin confirmar | Sin plantillas: los anotas a mano y solo marcas «fijo» | A: no te olvidas ninguno y el monto real queda registrado |
| Clasificación | Tipo (fijo/variable) + categoría | ☑ A + subcategoría (Comida → Mercado, Restaurantes) | A + etiqueta «necesidad / gusto» | A para la v1; B o C se pueden agregar sin romper nada |
| Medio de pago | No se registra | ☑ Efectivo, débito, crédito, Nequi/Daviplata… | — | A para empezar; B si quieres controlar la tarjeta de crédito |
| Presupuesto por categoría | ☑ No en la v1 | Límite mensual por categoría con barra de progreso | — | A, y B como primera mejora |
| Ahorro | Se calcula como balance del mes | ☑ Categoría «Ahorro» que cuenta como salida | — | B: separa lo que ahorras de lo que gastas |

## Modelo de datos

Cuatro entidades: cada **Movimiento** apunta a una **Categoría** (que puede ser subcategoría de otra) y a un **MedioPago**, y un **GastoFijo** es la plantilla que genera un movimiento cada mes. Cada una es una tabla de Dexie sobre IndexedDB.

**Movimiento**

| Atributo | Tipo | Ejemplo | Nota |
| --- | --- | --- | --- |
| id | texto (UUID) | `a3f9…` | Generado por la app |
| tipo | `ingreso` \| `gasto` | gasto |  |
| monto | entero (COP) | 85000 | Entero para evitar errores de decimales |
| fecha | texto `AAAA-MM-DD` | 2026-12-05 | Índice para filtrar por mes |
| categoriaId | texto | `sub-mercado` | Apunta a la subcategoría; la categoría padre se deduce de ella |
| medioPagoId | texto | `mp-debito` | Referencia a MedioPago |
| naturaleza | `fijo` \| `variable` | variable | Solo para gastos |
| gastoFijoId | texto o vacío | `gf-arriendo` | Si vino de una plantilla |
| nota | texto | Éxito, semana 1 | Opcional |
| creadoEn | fecha-hora | 2026-12-05T19:20 | Para ordenar y auditar |

**Categoría**

| Atributo | Tipo | Ejemplo | Nota |
| --- | --- | --- | --- |
| id | texto | `sub-mercado` |  |
| nombre | texto | Mercado |  |
| tipo | `ingreso` \| `gasto` | gasto |  |
| padreId | texto o vacío | `cat-comida` | Vacío = categoría principal; con valor = subcategoría. Solo dos niveles |
| color / ícono | texto | `#4CAF50` / 🛒 | La subcategoría hereda el de su padre si no tiene |
| activa | sí/no | sí | Ocultar en vez de borrar, para no romper movimientos viejos |

**GastoFijo** (plantilla)

| Atributo | Tipo | Ejemplo |
| --- | --- | --- |
| id | texto | `gf-arriendo` |
| nombre | texto | Arriendo |
| montoEstimado | entero (COP) | 900000 |
| diaPago | número 1–31 | 5 |
| categoriaId | texto | `sub-arriendo` |
| medioPagoId | texto | `mp-debito` |
| activo | sí/no | sí |

**MedioPago**

| Atributo | Tipo | Ejemplo | Nota |
| --- | --- | --- | --- |
| id | texto | `mp-credito` |  |
| nombre | texto | Tarjeta de crédito |  |
| clase | `efectivo` \| `debito` \| `credito` \| `billetera` | credito | Permite sumar todo lo pagado con crédito en el mes |
| activo | sí/no | sí |  |

**Set inicial (confirmado).**

| Categoría | Subcategorías |
| --- | --- |
| Vivienda | Arriendo, Administración, Mantenimiento |
| Servicios | Energía, Agua, Gas, Internet, Celular |
| Comida | Mercado, Restaurantes, Domicilios |
| Transporte | Transporte público, Taxi / apps, Gasolina |
| Salud | Medicamentos, Citas |
| Educación | Matrícula, Materiales, Cursos |
| Entretenimiento | Salidas, Suscripciones, Juegos |
| Ropa y cuidado personal | Ropa, Peluquería |
| Ahorro | Ahorro programado |
| Otros | Imprevistos |
| Ingresos | Salario, Freelance, Otros ingresos |

Medios de pago iniciales: Efectivo, Tarjeta débito, Tarjeta de crédito, Nequi, Daviplata.

## Pantallas y flujo principal

La v1 tiene cinco vistas en una barra inferior; el resumen del mes es la pantalla de inicio y el botón + abre el formulario.

&#91;embedded content: pantallas de la v1 · 5 vistas en barra inferior\]

Flujo diario: abrir la app → + → escribir monto, elegir categoría y tipo → Guardar → vuelve al resumen ya actualizado. Al empezar cada mes, el resumen muestra los gastos fijos pendientes para marcarlos como pagados.

## Decisiones técnicas

Stack elegido: React + TypeScript con Vite, `vite-plugin-pwa`, Dexie.js sobre IndexedDB, CSS propio mobile-first, sin gráficos en la v1, y Git + GitHub Pages. Las opciones marcadas en la tabla son las elegidas.

| Decisión | Opción A | Opción B | Opción C | Recomendada y por qué |
| --- | --- | --- | --- | --- |
| Framework de interfaz | JavaScript puro (sin build) | ☑ React + TypeScript con Vite | Svelte + Vite | B: muy usado en el mercado laboral, mucha documentación, y TypeScript te avisa errores como Java. A si quieres aprender bases del DOM primero |
| Soporte PWA | Manifiesto y service worker escritos a mano | ☑ Plugin `vite-plugin-pwa` | — | B: genera el service worker y el manifiesto; A sirve para entender cómo funciona |
| Base de datos local | IndexedDB nativo | ☑ Dexie.js (librería sobre IndexedDB) | localStorage | B: consultas simples por fecha y categoría. C se queda corto y es menos confiable |
| Gráficos del resumen | ☑ Sin gráficos, solo números y barras CSS | Chart.js | SVG propio | A en la v1; B cuando quieras torta o barras por mes |
| Estilos | ☑ CSS propio, mobile-first | Pico.css (estilos listos, sin clases) | Tailwind CSS | A o B: la app tiene pocas pantallas |
| Hosting | ☑ GitHub Pages | Netlify | Cloudflare Pages | A: gratis, HTTPS incluido, y el repo te sirve de portafolio |
| Control de versiones | ☑ Git + GitHub | — | — | A, desde el primer commit |

**Reglas de implementación que no cambian con la opción elegida:**

- Montos como enteros en pesos; formato con `Intl.NumberFormat('es-CO', {style: 'currency', currency: 'COP'})`.
- Fechas como texto `AAAA-MM-DD` para evitar desfases de zona horaria.
- Pedir `navigator.storage.persist()` al iniciar para que el sistema no borre los datos por falta de espacio.
- Versionar el esquema de la base de datos desde el inicio, para poder agregar campos sin perder datos.

## Decisiones pendientes y próximos pasos

Todas las decisiones de producto están cerradas; el siguiente paso es la fase 1.

**Por decidir**

- [x] Moneda: solo COP
- [x] Gastos fijos: opción A, plantillas que aparecen como pendientes cada mes
- [x] Clasificación: categoría + subcategoría (dos niveles)
- [x] Medio de pago: sí se registra
- [x] Framework: React + TypeScript con Vite
- [x] Categorías y subcategorías iniciales: el set propuesto en Modelo de datos
- [x] Presupuesto por categoría: fuera de la v1
- [x] Ahorro: categoría propia que cuenta como salida y se muestra aparte del gasto

**Fases**

1. **Base:** proyecto con Vite, repo en GitHub, manifiesto, ícono y publicación en GitHub Pages. Probar que se instala en el iPhone.
2. **Datos:** base de datos con Dexie, categorías iniciales, registrar y listar movimientos.
3. **Gastos fijos y resumen:** plantillas, pendientes del mes, pantalla de resumen y navegación entre meses.
4. **Respaldo y pulido:** exportar e importar, modo sin conexión probado, ajustes visuales.

## Fuentes

- [WebKit – Tracking Prevention (exención de apps en pantalla de inicio)](https://webkit.org/tracking-prevention/)
- [WebKit – Updates to Storage Policy](https://webkit.org/blog/14403/updates-to-storage-policy/)
