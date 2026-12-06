import { useState, useEffect } from "react"
import { calcularInvestimento, calcularFinanciamento, calcularCambioVET } from "./calculosFinanceiros"

const MOEDAS_SUPORTADAS = [
  { codigo: "USD", nome: "Dólar Americano (USD)" },
  { codigo: "EUR", nome: "Euro (EUR)" },
  { codigo: "GBP", nome: "Libra Esterlina (GBP)" },
  { codigo: "CAD", nome: "Dólar Canadense (CAD)" },
  { codigo: "CHF", nome: "Franco Suíço (CHF)" },
  { codigo: "JPY", nome: "Iene Japonês (JPY)" },
  { codigo: "ARS", nome: "Peso Argentino (ARS)" },
  { codigo: "BTC", nome: "Bitcoin (BTC)" }
]

export default function MotoresSaaSPanel({ 
  formatarMoeda = (val) => Number(val || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), 
  onOperacao 
}) {
  const [aporteInicial, setAporteInicial] = useState(5000)
  const [aporteMensal, setAporteMensal] = useState(800)
  const [taxaInv, setTaxaInv] = useState(11.65)
  const [mesesInv, setMesesInv] = useState(24)
  const [isentoIR, setIsentoIR] = useState(false)

  const [valorFin, setValorFin] = useState(80000)
  const [taxaFin, setTaxaFin] = useState(14.5)
  const [mesesFin, setMesesFin] = useState(48)

  const [valorBRL, setValorBRL] = useState(5000)
  const [moeda, setMoeda] = useState("USD")
  const [finalidadeCambio, setFinalidadeCambio] = useState("Disponibilidade no Exterior (IOF 1,10%)")
  const [cotacoesAoVivo, setCotacoesAoVivo] = useState({
    USD: { bid: 5.75, pctChange: "0.00" },
    EUR: { bid: 6.18, pctChange: "0.00" },
    GBP: { bid: 7.32, pctChange: "0.00" },
    CAD: { bid: 4.12, pctChange: "0.00" },
    CHF: { bid: 6.54, pctChange: "0.00" },
    JPY: { bid: 0.038, pctChange: "0.00" },
    ARS: { bid: 0.0056, pctChange: "0.00" },
    BTC: { bid: 540000, pctChange: "0.00" }
  })
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState("Sincronizando PTAX / Mercado...")

  async function buscarCotacoesReais() {
    setUltimaAtualizacao("Sincronizando com mercado cambial...")
    try {
      const pares = "USD-BRL,EUR-BRL,GBP-BRL,CAD-BRL,CHF-BRL,JPY-BRL,ARS-BRL,BTC-BRL"
      // URL corrigida da AwesomeAPI
      const res = await fetch(`https://economia.awesomeapi.com.br/last/${pares}`)
      const json = await res.json()
      const novas = {}
      MOEDAS_SUPORTADAS.forEach((m) => {
        const item = json[`${m.codigo}BRL`]
        if (item) novas[m.codigo] = { bid: parseFloat(item.bid), pctChange: item.pctChange }
      })
      setCotacoesAoVivo((prev) => ({ ...prev, ...novas }))
      setUltimaAtualizacao(`Mercado ao vivo • Atualizado às ${new Date().toLocaleTimeString("pt-BR")}`)
    } catch {
      setUltimaAtualizacao("Cotação Referencial Bacen (PTAX Fechamento)")
    }
  }

  useEffect(() => {
    let ativo = true

    async function sincronizarCotacoes() {
      try {
        const pares = "USD-BRL,EUR-BRL,GBP-BRL,CAD-BRL,CHF-BRL,JPY-BRL,ARS-BRL,BTC-BRL"
        const res = await fetch(`https://economia.awesomeapi.com.br/last/${pares}`)
        const json = await res.json()
        if (!ativo) return

        const novas = {}
        MOEDAS_SUPORTADAS.forEach((m) => {
          const item = json[`${m.codigo}BRL`]
          if (item) novas[m.codigo] = { bid: parseFloat(item.bid), pctChange: item.pctChange }
        })
        setCotacoesAoVivo((prev) => ({ ...prev, ...novas }))
        setUltimaAtualizacao(`Mercado ao vivo • Atualizado às ${new Date().toLocaleTimeString("pt-BR")}`)
      } catch {
        if (ativo) setUltimaAtualizacao("Cotação Referencial Bacen (PTAX Fechamento)")
      }
    }

    sincronizarCotacoes()
    return () => {
      ativo = false
    }
  }, [])

  const cotacaoAtual = cotacoesAoVivo[moeda]?.bid || 5.75

  // Fallbacks de segurança para cálculos
  const resInv = (typeof calcularInvestimento === "function") 
    ? calcularInvestimento({ aporteInicial: Number(aporteInicial), aporteMensal: Number(aporteMensal), taxaAnual: Number(taxaInv), meses: Number(mesesInv), isentoIR })
    : { totalInvestido: 0, impostoIR: 0, saldoLiquido: 0, aliquotaIR: 0 }

  const resFin = (typeof calcularFinanciamento === "function")
    ? calcularFinanciamento({ valorFinanciado: Number(valorFin), taxaAnual: Number(taxaFin), meses: Number(mesesFin) })
    : { primeiraParcelaSac: 0, ultimaParcelaSac: 0, parcelaPrice: 0, economiaSac: 0 }

  const resCambio = (typeof calcularCambioVET === "function")
    ? calcularCambioVET({ valorBRL: Number(valorBRL), moeda, cotacaoComercial: cotacaoAtual })
    : { spreadPercent: 1.5, iofPercent: 1.1, taxaEfetiva: cotacaoAtual * 1.026, valorEstrangeiro: Number(valorBRL) / (cotacaoAtual * 1.026) }

  function executarCambioNaConta() {
    const val = Number(valorBRL)
    if (!val || val <= 0 || !onOperacao) return
    const qtd = resCambio.valorEstrangeiro < 0.01 ? resCambio.valorEstrangeiro.toFixed(6) : resCambio.valorEstrangeiro.toFixed(2)
    onOperacao(
      { descricao: `Câmbio ${moeda} ${qtd} (VET R$ ${resCambio.taxaEfetiva.toFixed(4)})`, valor: val, modalidade: "Pix" }, 
      `Câmbio (${moeda} ${qtd}) liquidado via Mesa BCB!`
    )
  }

  function executarAplicacaoRendaFixa() {
    const val = Number(aporteInicial)
    if (!val || val <= 0 || !onOperacao) return
    const prod = isentoIR ? "LCI/LCA Isento IR" : "CDB 100% CDI"
    onOperacao(
      { descricao: `Aplicação ${prod} (${mesesInv}m • ${taxaInv}% a.a.)`, valor: val, modalidade: "Débito" }, 
      `Aporte de ${formatarMoeda(val)} aplicado em ${prod}!`
    )
  }

  return (
    <div>
      {/* CARD CONSOLIDADO TOPO */}
      <div className="card" style={{ marginBottom: "24px", background: "linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #0052cc 100%)", color: "#ffffff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <div style={{ fontSize: "12px", color: "#7dd3fc", fontWeight: 600 }}>BANKING-AS-A-SERVICE (BaaS) & MESA DE TESOURARIA BCB</div>
            <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "4px" }}>Infraestrutura Cambial, Renda Fixa & Motores de Crédito</div>
          </div>
          <span className="badge badge-in">Resolução BCB nº 277 • CVM 175</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "12px", marginTop: "16px", paddingTop: "14px", borderTop: "1px solid rgba(255,255,255,0.14)", fontSize: "13px" }}>
          <div><span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Selic Meta / CDI BCB</span><strong>11,75% / 11,65% a.a.</strong></div>
          <div><span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>MRR Plataforma SaaS</span><strong style={{ color: "#6ee7b7" }}>R$ 482.900,00 / mês</strong></div>
          <div><span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>ARR Recorrente Anual</span><strong>R$ 5.794.800,00</strong></div>
          <div><span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Churn Rate / Take Rate</span><strong style={{ color: "#7dd3fc" }}>0,85% a.m. • 1,45%</strong></div>
        </div>
      </div>

      {/* CARD CÂMBIO */}
      <div className="card" style={{ marginBottom: "26px" }}>
        <div className="section-title">
          <span>Mesa de Câmbio Internacional & Cálculo VET (Resolução BCB nº 277)</span>
          <button type="button" className="btn btn-navy" onClick={buscarCotacoesReais} style={{ padding: "8px 14px", fontSize: "13px" }}>Atualizar Taxas ao Vivo</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "10px", marginBottom: "18px" }}>
          {MOEDAS_SUPORTADAS.map((m) => {
            const info = cotacoesAoVivo[m.codigo]
            const positivo = parseFloat(info?.pctChange || 0) >= 0
            return (
              <div
                key={m.codigo}
                onClick={() => setMoeda(m.codigo)}
                style={{
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: moeda === m.codigo ? "2px solid var(--royal-vibrant, #0052cc)" : "1px solid var(--border-color, #e2e8f0)",
                  background: moeda === m.codigo ? "#f0f7ff" : "#ffffff",
                  cursor: "pointer"
                }}
              >
                <div style={{ fontSize: "11px", color: "var(--text-muted, #64748b)", fontWeight: 600 }}>{m.codigo} / BRL</div>
                <div style={{ fontSize: "15px", fontWeight: 700, color: "var(--slate-dark, #0f172a)", margin: "2px 0" }}>
                  R$ {info?.bid < 1 ? info?.bid?.toFixed(4) : info?.bid?.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <span className={`badge ${positivo ? "badge-in" : "badge-out"}`}>
                  {positivo ? `+${info?.pctChange}%` : `${info?.pctChange}%`}
                </span>
              </div>
            )
          })}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Valor a Converter em Reais (BRL)</label>
            <input type="number" min="1" value={valorBRL} onChange={(e) => setValorBRL(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Moeda de Destino</label>
            <select value={moeda} onChange={(e) => setMoeda(e.target.value)}>
              {MOEDAS_SUPORTADAS.map((m) => (
                <option key={m.codigo} value={m.codigo}>{m.nome}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>Enquadramento Cambial (IOF Decreto nº 6.306/2007)</label>
          <select value={finalidadeCambio} onChange={(e) => setFinalidadeCambio(e.target.value)}>
            <option value="Disponibilidade no Exterior (IOF 1,10%)">Disponibilidade no Exterior (IOF 1,10%)</option>
            <option value="Importação / Pagamento de Serviços SaaS (IOF 0,38%)">Importação / Pagamento de Serviços SaaS (IOF 0,38%)</option>
            <option value="Câmbio Comercial Exportação (IOF Isento 0,00%)">Câmbio Comercial Exportação (IOF Isento 0,00%)</option>
          </select>
        </div>

        <div className="alert alert-success" style={{ marginBottom: "14px" }}>
          <strong>Cálculo Institucional VET (Valor Efetivo Total — Resolução BCB nº 277):</strong><br />
          Cotação Comercial Real: R$ {cotacaoAtual < 1 ? cotacaoAtual.toFixed(4) : cotacaoAtual.toFixed(2)} • Spread Bancário: {resCambio.spreadPercent}% • IOF: {resCambio.iofPercent}% • Taxa Final VET: <strong>R$ {resCambio.taxaEfetiva.toFixed(4)}</strong><br />
          Valor Líquido Convertido: <strong style={{ fontSize: "16px" }}>{moeda} {resCambio.valorEstrangeiro < 0.01 ? resCambio.valorEstrangeiro.toFixed(6) : resCambio.valorEstrangeiro.toFixed(2)}</strong>
          <div style={{ fontSize: "11px", marginTop: "6px", opacity: 0.85 }}>{ultimaAtualizacao}</div>
        </div>

        <button type="button" className="btn btn-primary" onClick={executarCambioNaConta}>
          Liquidar Operação de Câmbio ({formatarMoeda(valorBRL)})
        </button>
      </div>

      {/* DASHBOARD GRID: RENDA FIXA E CRÉDITO */}
      <div className="dashboard-grid">
        {/* RENDA FIXA */}
        <div className="card">
          <div className="section-title">Renda Fixa & Tesouraria (Juros Compostos + IR)</div>
          <div className="form-row">
            <div className="form-group">
              <label>Aporte Inicial (R$)</label>
              <input type="number" value={aporteInicial} onChange={(e) => setAporteInicial(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Aporte Mensal (R$)</label>
              <input type="number" value={aporteMensal} onChange={(e) => setAporteMensal(e.target.value)} />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Rentabilidade (% a.a.)</label>
              <input type="number" step="0.05" value={taxaInv} onChange={(e) => setTaxaInv(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Prazo (Meses)</label>
              <input type="number" value={mesesInv} onChange={(e) => setMesesInv(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label>Modalidade Tributária (Receita Federal / FGC)</label>
            <select value={isentoIR ? "isento" : "tributado"} onChange={(e) => setIsentoIR(e.target.value === "isento")}>
              <option value="tributado">CDB / Tesouro Selic (Tabela Regressiva IR 22,5% a 15%)</option>
              <option value="isento">LCI / LCA / CRI / CRA (Isento de IR — Lei 11.033)</option>
            </select>
          </div>
          <div className="alert alert-success" style={{ marginBottom: "14px" }}>
            Total Investido: <strong>{formatarMoeda(resInv.totalInvestido)}</strong><br />
            Imposto de Renda ({resInv.aliquotaIR}%): <strong>{formatarMoeda(resInv.impostoIR)}</strong><br />
            Valor Líquido Final: <strong style={{ fontSize: "16px" }}>{formatarMoeda(resInv.saldoLiquido)}</strong>
          </div>
          <button type="button" className="btn btn-primary" onClick={executarAplicacaoRendaFixa}>
            Aplicar Aporte Inicial ({formatarMoeda(aporteInicial)})
          </button>
        </div>

        {/* CRÉDITO CORPORATIVO */}
        <div className="card">
          <div className="section-title">Crédito Corporativo (Comparativo SAC vs Price)</div>
          <div className="form-row">
            <div className="form-group">
              <label>Valor Financiado (R$)</label>
              <input type="number" value={valorFin} onChange={(e) => setValorFin(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Taxa Juros (% a.a.)</label>
              <input type="number" step="0.1" value={taxaFin} onChange={(e) => setTaxaFin(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label>Prazo (Meses)</label>
            <input type="number" value={mesesFin} onChange={(e) => setMesesFin(e.target.value)} />
          </div>
          <div className="alert alert-success" style={{ marginBottom: "12px" }}>
            <strong>Tabela SAC (Amortização Constante):</strong> 1ª {formatarMoeda(resFin.primeiraParcelaSac)} ➔ Última {formatarMoeda(resFin.ultimaParcelaSac)}<br />
            <strong>Tabela Price (Parcelas Fixas):</strong> Parcela fixa de {formatarMoeda(resFin.parcelaPrice)}<br />
            Economia total escolhendo SAC (Resolução CMN nº 4.881): <strong>{formatarMoeda(resFin.economiaSac)}</strong>
          </div>
          <div style={{ fontSize: "12px", color: "var(--text-muted, #64748b)", background: "#f8fbff", padding: "10px 12px", borderRadius: "8px", border: "1px solid var(--border-color, #e2e8f0)", lineHeight: 1.5 }}>
            <strong>Nota Regulatória BCB:</strong> Simulação sujeita à apuração de IOF operacional e Custo Efetivo Total (CET) conforme perfil de crédito SCR/Bacen.
          </div>
        </div>
      </div>
    </div>
  )
}