import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import type { TipoMovimiento } from '../db/tipos'

interface SelectProps {
  value: string
  onChange: (id: string) => void
}

/** Subcategorías agrupadas por categoría principal (el movimiento apunta a la subcategoría). */
export function SelectCategoria({ tipo, value, onChange }: SelectProps & { tipo: TipoMovimiento }) {
  const categorias = useLiveQuery(() => db.categorias.where('tipo').equals(tipo).toArray(), [tipo]) ?? []
  const principales = categorias.filter((c) => !c.padreId && c.activa)
  const subDe = (padreId: string) => categorias.filter((c) => c.padreId === padreId && c.activa)

  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Elegir…</option>
      {principales.map((p) => (
        <optgroup key={p.id} label={`${p.icono ?? ''} ${p.nombre}`}>
          {subDe(p.id).map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

export function SelectMedio({ value, onChange }: SelectProps) {
  const medios = useLiveQuery(() => db.mediosPago.toArray(), []) ?? []
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Elegir…</option>
      {medios
        .filter((m) => m.activo)
        .map((m) => (
          <option key={m.id} value={m.id}>
            {m.nombre}
          </option>
        ))}
    </select>
  )
}
