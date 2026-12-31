import { useState } from 'react'
import { Card, ColumnChart, Donut, format, formatPercent, LineChart, type Series } from './charts'
import { personnel, students } from './sampleData'

// Renkler logodan; lacivert zeminde ve renk körlüğünde ayırt edilecek tonlar seçildi.
const blue = '#3b93e6'
const orange = '#d98a0b'
const green = '#4a9e36'
const gray = '#8fa3bd'

type Metric = { name: string; values: number[] }

function Header({
  title,
  intro,
  years,
  selected,
  onSelect,
}: {
  title: string
  intro: string
  years: string[]
  selected: number
  onSelect: (index: number) => void
}) {
  return (
    <div className="heading">
      <div>
        <h1>{title}</h1>
        <p>{intro}</p>
      </div>
      <label className="year">
        Yıl
        <select value={selected} onChange={(e) => onSelect(Number(e.target.value))}>
          {years.map((y, i) => (
            <option key={y} value={i}>
              {y}
            </option>
          )).reverse()}
        </select>
      </label>
    </div>
  )
}

function SampleNote() {
  return (
    <p className="sample">
      <strong>Örnek veri</strong> Bu sayılar tasarım için uyduruldu, üniversitenin gerçek verisi değildir.
    </p>
  )
}

function change(values: number[], i: number) {
  if (i === 0) return 'İlk yıl, karşılaştırma yok'
  const diff = values[i] - values[i - 1]
  if (diff === 0) return 'Önceki yılla aynı'
  const rate = formatPercent(Math.abs(diff) / values[i - 1])
  return `${diff > 0 ? '▲' : '▼'} ${format(Math.abs(diff))} (${rate}) ${diff > 0 ? 'arttı' : 'azaldı'}`
}

function Metrics({ items, selected }: { items: Metric[]; selected: number }) {
  return (
    <dl className="metrics">
      {items.map((m) => (
        <div key={m.name}>
          <dt>{m.name}</dt>
          <dd>{format(m.values[selected])}</dd>
          <dd className="change">{change(m.values, selected)}</dd>
        </div>
      ))}
    </dl>
  )
}

function YearTable({
  years,
  items,
  selected,
}: {
  years: string[]
  items: Metric[]
  selected: number
}) {
  return (
    <div className="scroll" tabIndex={0} role="region" aria-label="Yıllara göre tablo">
      <table className="numbers">
        <thead>
          <tr>
            <th scope="col">Yıl</th>
            {items.map((m) => (
              <th key={m.name} scope="col">
                {m.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {years
            .map((year, i) => (
              <tr key={year} className={i === selected ? 'selected' : undefined}>
                <th scope="row">{year}</th>
                {items.map((m) => (
                  <td key={m.name}>{format(m.values[i])}</td>
                ))}
              </tr>
            ))
            .reverse()}
        </tbody>
      </table>
    </div>
  )
}

const at = (series: Series[], i: number) =>
  series.map(({ name, color, values }) => ({ name, color, value: values[i] }))

export function StudentDashboard() {
  const [selected, setSelected] = useState(students.length - 1)
  const years = students.map((s) => s.year)
  const women = students.map((s) => s.women)
  const men = students.map((s) => s.men)
  const total = students.map((s) => s.women + s.men)
  const graduates = students.map((s) => s.graduates)

  const gender: Series[] = [
    { name: 'Kadın', color: orange, values: women },
    { name: 'Erkek', color: blue, values: men },
  ]
  const chart = { years, selected, onSelect: setSelected }

  return (
    <>
      <Header title="Öğrenci verileri" intro="Öğrenci ve mezun sayıları, yıllara göre." {...chart} />
      <SampleNote />
      <Metrics
        selected={selected}
        items={[
          { name: 'Öğrenci', values: total },
          { name: 'Kadın öğrenci', values: women },
          { name: 'Erkek öğrenci', values: men },
          { name: selected === years.length - 1 ? 'Son dönem mezunu' : 'Dönem mezunu', values: graduates },
        ]}
      />
      <div className="cards">
        <Card title="Yıllara göre öğrenci sayısı" note="Bir yıla tıklayınca sayfa o yılı gösterir.">
          <ColumnChart {...chart} series={gender} />
        </Card>
        <Card title="Kadın ve erkek öğrenci oranı" note={years[selected]}>
          <Donut label="öğrenci" parts={at(gender, selected)} />
        </Card>
        <Card title="Tüm yıllar">
          <YearTable
            years={years}
            selected={selected}
            items={[
              { name: 'Kadın', values: women },
              { name: 'Erkek', values: men },
              { name: 'Toplam', values: total },
              { name: 'Mezun', values: graduates },
            ]}
          />
        </Card>
        <Card title="Yıllara göre mezun sayısı">
          <ColumnChart {...chart} series={[{ name: 'Mezun', color: green, values: graduates }]} />
        </Card>
      </div>
    </>
  )
}

export function PersonnelDashboard() {
  const [selected, setSelected] = useState(personnel.length - 1)
  const years = personnel.map((p) => p.year)
  const professors = personnel.map((p) => p.professors)
  const associates = personnel.map((p) => p.associates)
  const staff = personnel.map((p) => p.staff)
  const others = personnel.map((p) => p.staff - p.professors - p.associates)

  const titles: Series[] = [
    { name: 'Profesör', color: blue, values: professors },
    { name: 'Doçent', color: orange, values: associates },
  ]
  const all: Series[] = [...titles, { name: 'Diğer', color: gray, values: others }]
  const chart = { years, selected, onSelect: setSelected }

  return (
    <>
      <Header title="Personel verileri" intro="Öğretim elemanı sayıları, yıllara göre." {...chart} />
      <SampleNote />
      <Metrics
        selected={selected}
        items={[
          { name: 'Öğretim elemanı', values: staff },
          { name: 'Profesör', values: professors },
          { name: 'Doçent', values: associates },
        ]}
      />
      <div className="cards">
        <Card title="Yıllara göre profesör ve doçent sayısı" note="Bir yıla tıklayınca sayfa o yılı gösterir.">
          <LineChart {...chart} series={titles} />
        </Card>
        <Card title="Unvan dağılımı" note={years[selected]}>
          <Donut label="öğretim elemanı" parts={at(all, selected)} />
        </Card>
        <Card title="Tüm yıllar">
          <YearTable
            years={years}
            selected={selected}
            items={[
              { name: 'Profesör', values: professors },
              { name: 'Doçent', values: associates },
              { name: 'Diğer', values: others },
              { name: 'Toplam', values: staff },
            ]}
          />
        </Card>
        <Card title="Yıllara göre öğretim elemanı sayısı">
          <ColumnChart {...chart} series={[{ name: 'Öğretim elemanı', color: green, values: staff }]} />
        </Card>
      </div>
    </>
  )
}
