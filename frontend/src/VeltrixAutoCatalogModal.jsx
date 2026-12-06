import { useState } from "react"

const VITRINE_OFICIAL = [
  { cat: "Carro", marca: "BYD", modelo: "Seal AWD 530cv", ano: "2026", fipe: 299800, combustivel: "100% Elétrico", cor: "#0066ff" },
  { cat: "Carro", marca: "BYD", modelo: "Dolphin Plus 204cv", ano: "2026", fipe: 179800, combustivel: "100% Elétrico", cor: "#0ea5e9" },
  { cat: "Carro", marca: "GWM", modelo: "Haval H6 GT PHEV", ano: "2026", fipe: 319000, combustivel: "Híbrido Plug-in", cor: "#1e293b" },
  { cat: "Carro", marca: "Toyota", modelo: "Corolla Altis Hybrid", ano: "2026", fipe: 189900, combustivel: "Híbrido Flex", cor: "#0284c7" },
  { cat: "Carro", marca: "Toyota", modelo: "Hilux SRX 4x4", ano: "2026", fipe: 324000, combustivel: "Diesel", cor: "#0f172a" },
  { cat: "Carro", marca: "Honda", modelo: "Civic e:HEV Touring", ano: "2026", fipe: 265900, combustivel: "Híbrido", cor: "#0369a1" },
  { cat: "Carro", marca: "Jeep", modelo: "Compass Limited T270", ano: "2026", fipe: 216900, combustivel: "Turbo Flex", cor: "#1d4ed8" },
  { cat: "Carro", marca: "Volkswagen", modelo: "Nivus Highline TSI", ano: "2026", fipe: 154900, combustivel: "Turbo Flex", cor: "#2563eb" },
  { cat: "Moto", marca: "Honda", modelo: "CB 500F ABS", ano: "2026", fipe: 43500, combustivel: "Gasolina", cor: "#dc2626" },
  { cat: "Moto", marca: "Honda", modelo: "CRF 1100L Africa Twin", ano: "2026", fipe: 98500, combustivel: "Gasolina", cor: "#0284c7" },
  { cat: "Moto", marca: "Yamaha", modelo: "MT-07 ABS 689cc", ano: "2026", fipe: 48900, combustivel: "Gasolina", cor: "#1d4ed8" },
  { cat: "Moto", marca: "BMW", modelo: "R 1250 GS Triple Black", ano: "2026", fipe: 118500, combustivel: "Gasolina", cor: "#0f172a" },
  { cat: "Caminhão", marca: "Scania", modelo: "R 450 Highline 6x2", ano: "2026", fipe: 780000, combustivel: "Diesel S10", cor: "#0052cc" },
  { cat: "Caminhão", marca: "Volvo", modelo: "FH 540 Globetrotter 6x4", ano: "2026", fipe: 845000, combustivel: "Diesel S10", cor: "#1e293b" },
  { cat: "Caminhão", marca: "Mercedes-Benz", modelo: "Actros 2651 6x4", ano: "2026", fipe: 765000, combustivel: "Diesel S10", cor: "#0369a1" },
  { cat: "Caminhão", marca: "DAF", modelo: "XF 530 FTS Super Space", ano: "2026", fipe: 792000, combustivel: "Diesel S10", cor: "#0284c7" }
]

export function VeiculoIlustracaoHD({ tipo, marca, modelo, cor = "#0066ff" }) {
  return (
    <div style={{ width: "100%", height: "175px", borderRadius: "10px", background: `linear-gradient(135deg, #090f1d 0%, ${cor} 100%)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#fff", padding: "12px", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: "10px", left: "12px", fontSize: "10px", fontWeight: 700, letterSpacing: "1px", color: "#7dd3fc" }}>
        VELTRIX AUTO • FIPE OFICIAL
      </div>
      {tipo === "Moto" && (
        <svg width="130" height="72" viewBox="0 0 140 80" fill="none">
          <circle cx="32" cy="56" r="16" stroke="#38bdf8" strokeWidth="4" />
          <circle cx="108" cy="56" r="16" stroke="#38bdf8" strokeWidth="4" />
          <path d="M32 56 L58 34 L88 34 L108 56 M58 34 L48 20 H66 M84 24 L96 34" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {tipo === "Caminhão" && (
        <svg width="150" height="72" viewBox="0 0 160 80" fill="none">
          <rect x="14" y="18" width="84" height="38" rx="4" stroke="#38bdf8" strokeWidth="3.5" />
          <path d="M98 28 H128 L142 42 V56 H98 V28 Z" stroke="#ffffff" strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="34" cy="60" r="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="3.5" />
          <circle cx="80" cy="60" r="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="3.5" />
          <circle cx="124" cy="60" r="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="3.5" />
        </svg>
      )}
      {tipo === "Carro" && (
        <svg width="150" height="72" viewBox="0 0 160 80" fill="none">
          <path d="M22 48 L38 26 H112 L134 44 L144 48 V58 H16 V48 H22 Z" stroke="#ffffff" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M46 28 L42 42 H112 L104 28 H46 Z" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="42" cy="58" r="11" fill="#0f172a" stroke="#38bdf8" strokeWidth="3.5" />
          <circle cx="118" cy="58" r="11" fill="#0f172a" stroke="#38bdf8" strokeWidth="3.5" />
        </svg>
      )}
      <div style={{ marginTop: "6px", fontSize: "14px", fontWeight: 700, textAlign: "center" }}>{marca} {modelo}</div>
    </div>
  )
}

export default function VeltrixAutoCatalogModal({ aberto, onFechar, onSelecionarVeiculo, formatarMoeda }) {
  const [filtroCat, setFiltroCat] = useState("Todos")
  const [busca, setBusca] = useState("")

  if (!aberto) return null

  const listaFiltrada = VITRINE_OFICIAL.filter((v) => {
    const matchCat = filtroCat === "Todos" || v.cat === filtroCat
    const matchTexto = `${v.marca} ${v.modelo} ${v.combustivel}`.toLowerCase().includes(busca.toLowerCase())
    return matchCat && matchTexto
  })

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(9, 15, 29, 0.85)", zIndex: 10000, overflowY: "auto", padding: "24px" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto", background: "#f0f7ff", borderRadius: "16px", padding: "24px", border: "2px solid #38bdf8" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#0f172a", color: "#fff", padding: "16px 20px", borderRadius: "12px", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div className="brand-icon">V</div>
            <div>
              <h2 style={{ fontSize: "18px", margin: 0 }}>Veltrix Bank Auto — Vitrine Oficial de Veículos</h2>
              <span style={{ fontSize: "11.5px", color: "#7dd3fc" }}>Carros, Motos & Caminhões • Financiamento Direto com Tabela FIPE</span>
            </div>
          </div>
          <button type="button" className="btn btn-navy" style={{ background: "#e11d48" }} onClick={onFechar}>Fechar Vitrine</button>
        </div>

        <div style={{ display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" }}>
          {["Todos", "Carro", "Moto", "Caminhão"].map((c) => (
            <button key={c} type="button" className={`btn ${filtroCat === c ? "btn-primary" : "btn-navy"}`} style={{ width: "auto" }} onClick={() => setFiltroCat(c)}>
              {c === "Todos" ? "Todos os Veículos" : `${c}s`}
            </button>
          ))}
          <input
            type="text"
            placeholder="Buscar marca ou modelo (Ex: BYD, GWM, Honda, Scania, Volvo)..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{ flex: 1, minWidth: "240px", background: "#fff" }}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "16px" }}>
          {listaFiltrada.map((item, idx) => (
            <div key={idx} className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <VeiculoIlustracaoHD tipo={item.cat} marca={item.marca} modelo={item.modelo} cor={item.cor} />
                <div style={{ marginTop: "12px" }}>
                  <span className="badge badge-in">{item.cat} • {item.combustivel}</span>
                  <h4 style={{ margin: "8px 0 4px 0", color: "var(--slate-dark)" }}>{item.marca} {item.modelo}</h4>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Ano {item.ano} • Valor FIPE: <strong>{formatarMoeda(item.fipe)}</strong></div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ marginTop: "14px" }}
                onClick={() => {
                  onSelecionarVeiculo(item)
                  onFechar()
                }}
              >
                Simular Financiamento Deste Veículo
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
