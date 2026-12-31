import { useState } from 'react'
import type { Cell, Data, Table } from './useData'

const number = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 20 })
const time = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'long', timeStyle: 'short' })
const pageSize = 100

function text(value: Cell) {
  if (value === null || value === '') return 'Veri yok'
  if (typeof value === 'boolean') return value ? 'Evet' : 'Hayır'
  return String(value)
}

function DataTable({ table }: { table: Table }) {
  const [limit, setLimit] = useState(pageSize)
  const { title, columns, rows } = table

  return (
    <section className="table">
      <p className="caption">
        {title && <strong>{title}</strong>} {number.format(rows.length)} kayıt
      </p>
      {rows.length > 0 && (
        <div className="scroll" tabIndex={0} role="region" aria-label={title || 'Kayıtlar'}>
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.field} scope="col">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map((row, i) => (
                <tr key={i}>
                  {/* Yıl ve numaralar bozulmasın diye tablodaki sayılar olduğu gibi yazılır. */}
                  {row.map((cell, j) => (
                    <td key={columns[j].field}>{text(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > limit && (
        <button className="secondary" onClick={() => setLimit(limit + pageSize)}>
          Daha fazla göster ({number.format(rows.length - limit)} kaldı)
        </button>
      )}
    </section>
  )
}

export function DataView({ data, setting }: { data: Data; setting: string }) {
  const { values, tables, hidden, missing } = data
  const empty = values.length === 0 && tables.length === 0

  return (
    <>
      {missing.length > 0 && (
        <p className="alert">Seçili ama yanıtta bulunmayan alanlar: {missing.join(', ')}</p>
      )}

      {values.length > 0 && (
        <dl>
          {values.map((v) => (
            <div key={v.field}>
              <dt>{v.label}</dt>
              <dd className={typeof v.value === 'number' ? undefined : 'text'}>
                {typeof v.value === 'number' ? number.format(v.value) : text(v.value)}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {tables.map((t) => (
        <DataTable key={t.name} table={t} />
      ))}

      {empty && hidden.length === 0 && <p className="empty">Ahi Terminal boş yanıt gönderdi.</p>}

      {hidden.length > 0 && (
        <details open={empty}>
          <summary>Gizli alanlar ({number.format(hidden.length)})</summary>
          <p>
            Ahi Terminal bu alanları da gönderdi. Göstermek istediklerinizi <code>api/.env</code>{' '}
            dosyasındaki <code>{setting}</code> satırına ekleyip API'yi yeniden başlatın.
          </p>
          <ul>
            {hidden.map((h) => (
              <li key={h}>
                <code>{h}</code>
              </li>
            ))}
          </ul>
        </details>
      )}

      <p className="source">
        Kaynak: Ahi Terminal. Son istek: {time.format(new Date(data.fetchedAt))}
      </p>
    </>
  )
}
