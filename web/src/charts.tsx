import type { CSSProperties, ReactNode } from 'react'

export type Series = { name: string; color: string; values: number[] }
type ChartProps = {
  years: string[]
  series: Series[]
  selected: number
  onSelect: (index: number) => void
}

const number = new Intl.NumberFormat('tr-TR')
const percent = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 1 })
export const format = (n: number) => number.format(n)
export const formatPercent = (n: number) => percent.format(n)

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

// Eksen 0'dan başlar, yuvarlak sayılarla en büyük değerin üstüne çıkar.
function axisTicks(max: number) {
  const rough = Math.max(max, 1) / 4
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough)!
  const count = Math.ceil((max * 1.05) / step)
  return Array.from({ length: count + 1 }, (_, i) => i * step)
}

export function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {note && <p className="note">{note}</p>}
      {children}
    </section>
  )
}

function Swatch({ color }: { color: string }) {
  return <i className="swatch" style={{ background: color }} aria-hidden="true" />
}

function Legend({ series }: { series: Series[] }) {
  if (series.length < 2) return null
  return (
    <ul className="legend">
      {series.map((s) => (
        <li key={s.name}>
          <Swatch color={s.color} />
          {s.name}
        </li>
      ))}
    </ul>
  )
}

// Eksen, yıllar, ipucu ve yıl seçimi iki grafikte de ortaktır.
function Plot({
  years,
  series,
  selected,
  onSelect,
  max,
  total,
  overlay,
  children,
}: ChartProps & {
  max: number
  total?: boolean
  overlay?: ReactNode
  children: (index: number, top: number) => ReactNode
}) {
  const ticks = axisTicks(max)
  const top = ticks[ticks.length - 1]

  return (
    <>
      <Legend series={series} />
      <div className="plot">
        <div className="axis" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} style={{ bottom: `${(t / top) * 100}%` }}>
              {format(t)}
            </span>
          ))}
        </div>
        <div className="area">
          {ticks.map((t) => (
            <hr key={t} style={{ bottom: `${(t / top) * 100}%` }} />
          ))}
          <div className="bands">
            {years.map((year, i) => {
              const rows = series.map((s) => ({ ...s, value: s.values[i] }))
              const all = sum(rows.map((r) => r.value))
              const label = rows.map((r) => `${r.name} ${format(r.value)}`)
              if (total) label.push(`Toplam ${format(all)}`)
              return (
                <button
                  key={year}
                  type="button"
                  className="band"
                  aria-pressed={i === selected}
                  aria-label={`${year}: ${label.join(', ')}`}
                  onClick={() => onSelect(i)}
                >
                  {children(i, top)}
                  <span className="tick">
                    {year.split('-').map((part, j) => (
                      <span key={part}>{j ? `-${part}` : part}</span>
                    ))}
                  </span>
                  <span
                    className={i < years.length / 2 ? 'tip' : 'tip left'}
                    style={{ '--before': i, '--after': years.length - 1 - i } as CSSProperties}
                  >
                    <b>{year}</b>
                    {rows.map((r) => (
                      <span key={r.name}>
                        <Swatch color={r.color} />
                        {r.name}
                        <strong>{format(r.value)}</strong>
                      </span>
                    ))}
                    {total && (
                      <span className="sum">
                        Toplam <strong>{format(all)}</strong>
                      </span>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
          {overlay}
        </div>
      </div>
    </>
  )
}

export function ColumnChart(props: ChartProps) {
  const { years, series, selected } = props
  const totals = years.map((_, i) => sum(series.map((s) => s.values[i])))

  return (
    <Plot {...props} max={Math.max(...totals)} total={series.length > 1}>
      {(i, top) => (
        <span className="column" style={{ height: `${(totals[i] / top) * 100}%` }}>
          {i === selected && <span className="value">{format(totals[i])}</span>}
          <span className="stack" style={{ '--i': i } as CSSProperties}>
            {series.map((s) => (
              <span key={s.name} style={{ flexGrow: s.values[i], background: s.color }} />
            ))}
          </span>
        </span>
      )}
    </Plot>
  )
}

export function LineChart(props: ChartProps) {
  const { years, series, selected } = props
  const max = Math.max(...series.flatMap((s) => s.values))
  const ticks = axisTicks(max)
  const top = ticks[ticks.length - 1]
  const x = (i: number) => ((i + 0.5) / years.length) * 100

  return (
    <Plot
      {...props}
      max={max}
      overlay={
        <svg className="lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {series.map((s) => (
            <polyline
              key={s.name}
              points={s.values.map((v, i) => `${x(i)},${100 - (v / top) * 100}`).join(' ')}
              stroke={s.color}
            />
          ))}
        </svg>
      }
    >
      {(i) =>
        series.map((s) => (
          <span
            key={s.name}
            className="dot"
            style={{ bottom: `${(s.values[i] / top) * 100}%`, background: s.color }}
          >
            {i === selected && <span className="value">{format(s.values[i])}</span>}
          </span>
        ))
      }
    </Plot>
  )
}

export function Donut({
  label,
  parts,
}: {
  label: string
  parts: { name: string; color: string; value: number }[]
}) {
  const total = sum(parts.map((p) => p.value))
  let start = 0

  return (
    <div className="donut">
      <div className="ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {parts.map((p) => {
            const share = (p.value / total) * 100
            const offset = -start
            start += share
            return (
              <circle
                key={p.name}
                cx="60"
                cy="60"
                r="51"
                pathLength="100"
                stroke={p.color}
                strokeDasharray={`${Math.max(share - 0.7, 0)} 100`}
                strokeDashoffset={offset}
              />
            )
          })}
        </svg>
        <p>
          <strong>{format(total)}</strong>
          {label}
        </p>
      </div>
      <ul>
        {parts.map((p) => (
          <li key={p.name}>
            <Swatch color={p.color} />
            <span>{p.name}</span>
            <strong>{formatPercent(p.value / total)}</strong>
            <small>{format(p.value)}</small>
          </li>
        ))}
      </ul>
    </div>
  )
}
