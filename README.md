# Finanzas personales (PWA)

App web instalable para iPhone que registra ingresos y gastos del mes en pesos colombianos (COP). Los datos se guardan solo en el dispositivo (IndexedDB): no hay servidor ni cuenta.

Especificación: [docs/especificacion.md](docs/especificacion.md)

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm run build    # build de producción en dist/
npm run preview  # probar el build (incluye service worker)
```

## Publicación

Cada push a `main` se publica en GitHub Pages con el workflow `.github/workflows/deploy.yml`.

## Instalar en el iPhone

Abrir la URL de GitHub Pages en Safari → Compartir → «Agregar a pantalla de inicio». Usar siempre la app desde el ícono: así Safari no borra los datos por inactividad.
