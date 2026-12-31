import { useEffect, useState } from 'react'
import { PersonnelDashboard, StudentDashboard } from './Dashboard'

const pages = [
  { hash: '#/obs', nav: 'OBS', title: 'Öğrenci verileri', View: StudentDashboard },
  { hash: '#/personel', nav: 'Personel', title: 'Personel verileri', View: PersonnelDashboard },
]

// Bilinmeyen adreslerde ilk sayfa (OBS) açılır.
function currentPage() {
  return Math.max(0, pages.findIndex((p) => p.hash === location.hash))
}

export function App() {
  const [index, setIndex] = useState(currentPage)
  const { title, View } = pages[index]

  useEffect(() => {
    const onChange = () => {
      setIndex(currentPage())
      scrollTo(0, 0)
    }
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [])

  useEffect(() => {
    document.title = `${title} | Kırşehir Ahi Evran Üniversitesi`
  }, [title])

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <a className="brand" href="#/obs">
            <img src="/ahi-evran-logo.svg" alt="" width="72" height="72" />
            <span>Kırşehir Ahi Evran Üniversitesi</span>
          </a>
          <nav aria-label="Sayfalar">
            {pages.map((p, i) => (
              <a key={p.hash} href={p.hash} aria-current={i === index ? 'page' : undefined}>
                {p.nav}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <View />
      </main>
    </>
  )
}
