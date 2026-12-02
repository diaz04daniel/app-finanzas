import { hoy, mesDe, moverMes, nombreMes } from '../lib/fechas'

interface Props {
  mes: string
  onCambiar: (mes: string) => void
}

export function SelectorMes({ mes, onCambiar }: Props) {
  const actual = mesDe(hoy())
  return (
    <div className="selector-mes">
      <button aria-label="Mes anterior" onClick={() => onCambiar(moverMes(mes, -1))}>
        ‹
      </button>
      <div className="selector-mes-centro">
        <strong>{nombreMes(mes)}</strong>
        {mes !== actual && (
          <button className="boton-texto" onClick={() => onCambiar(actual)}>
            Ir al mes actual
          </button>
        )}
      </div>
      <button aria-label="Mes siguiente" onClick={() => onCambiar(moverMes(mes, 1))}>
        ›
      </button>
    </div>
  )
}
