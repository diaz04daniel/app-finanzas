# App de finanzas personales (PWA)

Especificación completa: [docs/especificacion.md](docs/especificacion.md) (migrada desde Claude Docs: https://claude.ai/artifact/LJUwQCXWUUjzGtX7AFPLbp).

## Resumen
- PWA para iPhone, un solo usuario, datos 100% locales (IndexedDB), sin servidor.
- Moneda: solo COP, montos como enteros. Fechas como texto `AAAA-MM-DD`.
- Stack: React + TypeScript con Vite, `vite-plugin-pwa`, Dexie.js, CSS propio mobile-first, sin gráficos en v1, Git + GitHub Pages.

## Fases
1. **Base:** proyecto Vite, repo en GitHub, manifiesto, ícono, publicación en GitHub Pages, probar instalación en iPhone.
2. **Datos:** Dexie, categorías iniciales, registrar y listar movimientos.
3. **Gastos fijos y resumen:** plantillas, pendientes del mes, resumen, navegación entre meses.
4. **Respaldo y pulido:** exportar/importar JSON y CSV, offline probado, ajustes visuales.

## Reglas
- Formato de moneda: `Intl.NumberFormat('es-CO', {style: 'currency', currency: 'COP'})`.
- Llamar `navigator.storage.persist()` al iniciar.
- Versionar el esquema de Dexie desde el inicio.
