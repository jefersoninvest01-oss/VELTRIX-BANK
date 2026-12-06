import { useState } from "react"
import VeiculosEmprestimosSubPanel from "./VeiculosEmprestimosSubPanel"
import ImoveisFinanciamentoPanel from "./ImoveisFinanciamentoPanel"

const LINHAS_EMPRESTIMO = [
  {
    id: "pessoal-cdc",
    nome: "Crédito Pessoal Express (CDC)",
    publico: "Pessoa Física • Liberação Imediata",
    taxaMensal: 2.49,
    prazoMax: 60,
    carenciaMax: 60,
    garantia: "Sem Garantia Real (Aval Comportamental SCR)",
    regraBcb: "Resolução CMN nº 4.881 • IOF Decreto 6.306",
  },
  {
    id: "consignado-inss",
    nome: "Crédito Consignado Público & INSS",
    publico: "Servidores, Aposentados & Pensionistas",
    taxaMensal: 1.66,
    prazoMax: 84,
    carenciaMax: 45,
    garantia: "Desconto em Folha (Margem 35% - Lei 14.509)",
    regraBcb: "Instrução Normativa PRES/INSS • Teto Regulado",
  },
  {
    id: "cgi-lombard",
    nome: "Crédito com Garantia de Investimentos (CGI)",
    publico: "Investidores Veltrix (Lombard Loan)",
    taxaMensal: 1.09,
    prazoMax: 48,
    carenciaMax: 90,
    garantia: "Alienação Fiduciária de RDB / Caixinhas CDI",
    regraBcb: "Resolução CMN nº 4.966 • Spread Reduzido",
  },
  {
    id: "giro-pj",
    nome: "Capital de Giro PJ (FGI PEAC / Pronampe)",
    publico: "Empresas, MEI & Corporativo",
    taxaMensal: 1.45,
    prazoMax: 60,
    carenciaMax: 90,
    garantia: "Fundo Garantidor FGI / Recebíveis Cartão",
    regraBcb: "Lei nº 14.042 • Operação Estruturada PJ",
  },
  {
    id: "home-equity",
    nome: "Home Equity (Garantia de Imóvel)",
    publico: "PF & PJ • Taxa Mais Baixa do Mercado",
    taxaMensal: 0.95,
    prazoMax: 240,
    carenciaMax: 120,
    garantia: "Alienação Fiduciária de Imóvel (LTV até 60%)",
    regraBcb: "Lei nº 9.514/1997 • Registro Cartorário",
  },
]

const GRUPOS_CONSORCIO = [
  { id: "CONS-IMOV", categoria: "Imóveis Residenciais & Comerciais", carta: 350000, prazo: 180, taxaAdm: 14.5, fundoReserva: 2.0 },
  { id: "CONS-AUTO", categoria: "Veículos Leves & 100% Elétricos", carta: 120000, prazo: 80, taxaAdm: 12.0, fundoReserva: 2.0 },
  { id: "CONS-PES", categoria: "Frota Pesada, Caminhões & Agro", carta: 480000, prazo: 120, taxaAdm: 11.5, fundoReserva: 1.5 },
  { id: "CONS-SOL", categoria: "Energia Solar & Eficiência", carta: 85000, prazo: 60, taxaAdm: 13.0, fundoReserva: 2.0 },
]

function calcularTaxaInternaMensal(parcelas, valorRecebido) {
  const valorPresente = (taxa) =>
    parcelas.reduce((total, parcela, indice) => total + parcela / Math.pow(1 + taxa, indice + 1), 0)

  if (!parcelas.length || valorPresente(0) <= valorRecebido) return 0

  let limiteInferior = 0
  let limiteSuperior = 1
  while (valorPresente(limiteSuperior) > valorRecebido && limiteSuperior < 1024) {
    limiteSuperior *= 2
  }

  for (let indice = 0; indice < 80; indice++) {
    const taxaMedia = (limiteInferior + limiteSuperior) / 2
    if (valorPresente(taxaMedia) > valorRecebido) limiteInferior = taxaMedia
    else limiteSuperior = taxaMedia
  }

  return (limiteInferior + limiteSuperior) / 2
}

export default function CreditoConsorciosPanel({
  dados,
  onContratarConsorcio,
  onSimularEmprestimo,
  onEnviarProposta,
  formatarMoeda,
}) {
  const [subAba, setSubAba] = useState("emprestimos")

  // Estados da Esteira de Empréstimos
  const [linhaSel, setLinhaSel] = useState(LINHAS_EMPRESTIMO[0])
  const [valorSolicitado, setValorSolicitado] = useState(25000)
  const [prazoMeses, setPrazoMeses] = useState(36)
  const [sistemaAmortizacao, setSistemaAmortizacao] = useState("PRICE")
  const [rendaMensal, setRendaMensal] = useState(12000)
  const contratosAtivos = dados?.creditosAtivos || []
  const ccbEmitida = contratosAtivos[0] || null

  // Estados de Consórcio
  const [lancePct, setLancePct] = useState(25)

  const fmt =
    formatarMoeda ||
    ((v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }))

  const saldoCaixinhas = (dados?.caixinhas || []).reduce((acc, c) => acc + Number(c.saldo || 0), 0)

  // Motor Matemático Regulatório (IOF Decreto 6.306/2007 + CET CMN 4.881)
  const principal = Math.max(500, Number(valorSolicitado || 0))
  const n = Math.min(linhaSel.prazoMax, Math.max(3, Number(prazoMeses || 12)))
  const i = linhaSel.taxaMensal / 100

  // IOF: 0,38% fixo + 0,0082% ao dia (limitado a 365 dias = 3,00% + 0,38% = 3,38% teto regulatório)
  const diasIof = Math.min(365, n * 30)
  const aliquotaIofTotal = Math.min(0.0338, 0.0038 + diasIof * 0.000082)
  const valorIof = principal * aliquotaIofTotal
  const tarifaRegistroCCB = 145.0
  const valorFinanciadoTotal = principal + valorIof + tarifaRegistroCCB

  // Cálculo Parcelas (Tabela Price vs. SAC)
  const fatorPrice = (i * Math.pow(1 + i, n)) / (Math.pow(1 + i, n) - 1)
  const parcelaPrice = valorFinanciadoTotal * fatorPrice

  const amortizacaoSac = valorFinanciadoTotal / n
  const primeiraParcelaSac = amortizacaoSac + valorFinanciadoTotal * i
  const ultimaParcelaSac = amortizacaoSac + amortizacaoSac * i
  const parcelasSimuladas =
    sistemaAmortizacao === "PRICE"
      ? Array(n).fill(parcelaPrice)
      : Array.from(
          { length: n },
          (_, indice) => amortizacaoSac + (valorFinanciadoTotal - indice * amortizacaoSac) * i,
        )

  const parcelaReferencia = sistemaAmortizacao === "PRICE" ? parcelaPrice : primeiraParcelaSac
  const totalPagar = parcelasSimuladas.reduce((total, parcela) => total + parcela, 0)
  const jurosTotais = Math.max(0, totalPagar - valorFinanciadoTotal)

  // Estima a taxa interna mensal das parcelas sobre o valor líquido recebido.
  const cetMensal = calcularTaxaInternaMensal(parcelasSimuladas, principal) * 100
  const cetAnual = ((Math.pow(1 + cetMensal / 100, 12) - 1) * 100)
  const comprometimentoRenda = rendaMensal > 0 ? (parcelaReferencia / Number(rendaMensal)) * 100 : 0
  const aprovadoPolitica = comprometimentoRenda <= 35

  function handleContratarEmprestimo() {
    if (!aprovadoPolitica) return

    const numeroCcb = `CCB-${Date.now().toString().slice(-8)}`
    const novoContrato = {
      id: numeroCcb,
      linha: linhaSel.nome,
      valorLiquido: principal,
      valorBruto: valorFinanciadoTotal,
      parcelas: n,
      valorParcela: parcelaReferencia,
      cetAnual: cetAnual.toFixed(2),
      data: new Date().toLocaleDateString("pt-BR"),
    }

    const registrado = onSimularEmprestimo?.(novoContrato)
    if (!registrado) return
    if (onEnviarProposta) {
      onEnviarProposta(
        `Cédula de Crédito Bancário ${numeroCcb} (${fmt(principal)} em ${n}x de ${fmt(parcelaReferencia)}) assinada e creditada!`
      )
    }
  }

  return (
    <div>
      {/* CABEÇALHO INSTITUCIONAL DA ESTEIRA DE CRÉDITO */}
      <div
        className="card"
        style={{
          marginBottom: "24px",
          background: "linear-gradient(135deg, #090d16 0%, #0f172a 58%, #0052cc 100%)",
          color: "#ffffff",
          border: "1px solid rgba(125, 211, 252, 0.3)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <div style={{ fontSize: "12px", color: "#7dd3fc", fontWeight: 700, letterSpacing: "0.5px" }}>
              SIMULAÇÃO LOCAL • CRÉDITO, CONSÓRCIOS E CUSTOS ESTIMADOS
            </div>
            <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "4px" }}>
              Crédito, Financiamento de Veículos e Imóveis & Consórcios
            </div>
          </div>
          <span className="badge badge-in">Sem consulta SCR ou aprovação real</span>
        </div>

        {/* NAVEGAÇÃO ENTRE AS MODALIDADES DE CRÉDITO */}
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "16px", paddingTop: "14px", borderTop: "1px solid rgba(255,255,255,0.14)" }}>
          <button
            type="button"
            className={`btn ${subAba === "emprestimos" ? "btn-primary" : "btn-navy"}`}
            style={{ width: "auto", padding: "9px 16px", fontSize: "13px" }}
            onClick={() => setSubAba("emprestimos")}
          >
            1. Empréstimos & Linhas de Crédito (CCB)
          </button>
          <button
            type="button"
            className={`btn ${subAba === "veiculos" ? "btn-primary" : "btn-navy"}`}
            style={{ width: "auto", padding: "9px 16px", fontSize: "13px" }}
            onClick={() => setSubAba("veiculos")}
          >
            2. Financiamento Veículos & Tabela FIPE
          </button>
          <button
            type="button"
            className={`btn ${subAba === "imoveis" ? "btn-primary" : "btn-navy"}`}
            style={{ width: "auto", padding: "9px 16px", fontSize: "13px" }}
            onClick={() => setSubAba("imoveis")}
          >
            3. Financiamento Imobiliário
          </button>
          <button
            type="button"
            className={`btn ${subAba === "consorcios" ? "btn-primary" : "btn-navy"}`}
            style={{ width: "auto", padding: "9px 16px", fontSize: "13px" }}
            onClick={() => setSubAba("consorcios")}
          >
            4. Consórcios Nacionais (Lei 11.795)
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* SUB-ABA 1: EMPRÉSTIMOS INSTITUCIONAIS & CCB                          */}
      {/* ==================================================================== */}
      {subAba === "emprestimos" && (
        <div>
          {/* SELETOR DE MODALIDADES DE CRÉDITO */}
          <div className="card" style={{ marginBottom: "24px" }}>
            <div className="section-title">
              <span>Selecione a Modalidade de Crédito Institucional</span>
              <span className="badge badge-in">Caixinhas no cenário: {fmt(saldoCaixinhas)}</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "12px" }}>
              {LINHAS_EMPRESTIMO.map((linha) => {
                const selecionada = linha.id === linhaSel.id
                return (
                  <button
                    type="button"
                    key={linha.id}
                    onClick={() => {
                      setLinhaSel(linha)
                      if (prazoMeses > linha.prazoMax) setPrazoMeses(linha.prazoMax)
                    }}
                    aria-pressed={selecionada}
                    style={{
                      width: "100%",
                      padding: "14px",
                      borderRadius: "12px",
                      cursor: "pointer",
                      border: selecionada ? "2px solid var(--royal-vibrant)" : "1px solid var(--border-color)",
                      background: selecionada ? "#f0f7ff" : "#ffffff",
                      color: "var(--text-main)",
                      textAlign: "left",
                    }}
                  >
                    <strong style={{ fontSize: "13.5px", color: "var(--slate-dark)", display: "block", marginBottom: "4px" }}>
                      {linha.nome}
                    </strong>
                    <div style={{ fontSize: "11.5px", color: "var(--text-muted)", marginBottom: "8px" }}>
                      {linha.publico}
                    </div>
                    <div style={{ fontSize: "12px", lineHeight: 1.5 }}>
                      Taxa demonstrativa: <strong>{linha.taxaMensal.toFixed(2)}% a.m.</strong><br />
                      Prazo máximo: {linha.prazoMax} meses
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>
                      {selecionada ? "Modalidade selecionada" : "Selecionar modalidade"}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="dashboard-grid" style={{ marginBottom: "24px" }}>
            <div className="card">
              <div className="section-title">
                <span>Dados da simulação de crédito</span>
                <span className="badge badge-in">Limite de comprometimento: 35%</span>
              </div>
              <div className="form-group">
                <label htmlFor="credito-valor">Valor solicitado (R$)</label>
                <input
                  id="credito-valor"
                  type="number"
                  min="500"
                  step="100"
                  value={valorSolicitado}
                  onChange={(evento) => setValorSolicitado(Number(evento.target.value))}
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="credito-prazo">Prazo (meses)</label>
                  <input
                    id="credito-prazo"
                    type="number"
                    min="3"
                    max={linhaSel.prazoMax}
                    value={prazoMeses}
                    onChange={(evento) => setPrazoMeses(Number(evento.target.value))}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="credito-renda">Renda mensal informada (R$)</label>
                  <input
                    id="credito-renda"
                    type="number"
                    min="1"
                    step="100"
                    value={rendaMensal}
                    onChange={(evento) => setRendaMensal(Number(evento.target.value))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="credito-amortizacao">Sistema de amortização</label>
                <select
                  id="credito-amortizacao"
                  value={sistemaAmortizacao}
                  onChange={(evento) => setSistemaAmortizacao(evento.target.value)}
                >
                  <option value="PRICE">Price — parcela constante (estimativa)</option>
                  <option value="SAC">SAC — parcelas decrescentes (estimativa)</option>
                </select>
              </div>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", lineHeight: 1.5 }}>
                Cenário ilustrativo, sem consulta de crédito ou aprovação real. A contratação abaixo altera apenas o saldo local demonstrativo.
              </p>
            </div>
            {/* COLUNA 2: MEMÓRIA DE CÁLCULO CET, IOF & EMISSÃO DE CCB */}
            <div className="card">
              <div className="section-title">
                <span>CET estimado e custos do crédito (simulação)</span>
                <span className={`badge ${aprovadoPolitica ? "badge-in" : "badge-out"}`}>
                  {aprovadoPolitica ? "Margem dentro do limite simulado" : "Excede margem simulada de 35%"}
                </span>
              </div>

              <div
                style={{
                  padding: "14px",
                  borderRadius: "10px",
                  background: "#f0f9ff",
                  border: "1px solid #bae6fd",
                  fontSize: "13px",
                  lineHeight: 1.65,
                  marginBottom: "14px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Valor Líquido Liberado ao Cliente:</span>
                  <strong>{fmt(principal)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>IOF Financiado ({(aliquotaIofTotal * 100).toFixed(2)}% • Decreto 6.306):</span>
                  <strong>{fmt(valorIof)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Tarifa Registro CCB / Gravame:</span>
                  <strong>{fmt(tarifaRegistroCCB)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #bae6fd", paddingTop: "6px", marginTop: "6px" }}>
                  <span>Valor Bruto da Operação:</span>
                  <strong>{fmt(valorFinanciadoTotal)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Taxa Nominal vs. CET Efetivo:</span>
                  <strong>{linhaSel.taxaMensal.toFixed(2)}% a.m. | CET {cetMensal.toFixed(2)}% a.m. ({cetAnual.toFixed(1)}% a.a.)</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: "6px", fontSize: "15px", color: "#0052cc" }}>
                  <span>{sistemaAmortizacao === "PRICE" ? `Parcela Fixa (${n}x):` : `1ª Parcela SAC (${n}x):`}</span>
                  <strong>{fmt(parcelaReferencia)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Juros estimados:</span>
                  <strong>{fmt(jurosTotais)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Total estimado a pagar:</span>
                  <strong>{fmt(totalPagar)}</strong>
                </div>
                {sistemaAmortizacao === "SAC" && (
                  <div style={{ fontSize: "11.5px", color: "var(--text-muted)", textAlign: "right" }}>
                    Última parcela decrescente: {fmt(ultimaParcelaSac)} • Total a pagar: {fmt(totalPagar)}
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn btn-primary"
                style={{ background: aprovadoPolitica ? "#059669" : "#94a3b8" }}
                disabled={!aprovadoPolitica}
                onClick={handleContratarEmprestimo}
              >
                {aprovadoPolitica
                  ? `Simular crédito de ${fmt(principal)} no saldo local`
                  : "Reduza o valor ou aumente o prazo (Comprometimento > 35%)"}
              </button>

              {ccbEmitida && (
                <div
                  style={{
                    marginTop: "14px",
                    padding: "12px",
                    borderRadius: "10px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    fontSize: "12px",
                    lineHeight: 1.6,
                  }}
                >
                  <strong style={{ color: "#065f46" }}>✓ CONTRATO DEMONSTRATIVO REGISTRADO ({ccbEmitida.id})</strong><br />
                  Linha: <strong>{ccbEmitida.linha}</strong> • Registro local de simulação<br />
                  Crédito demonstrativo: <strong>{fmt(ccbEmitida.valorLiquido)}</strong> • Plano: <strong>{ccbEmitida.parcelas}x de {fmt(ccbEmitida.valorParcela)}</strong> (CET estimado {ccbEmitida.cetAnual}% a.a.)
                </div>
              )}
            </div>
          </div>

          {contratosAtivos.length > 0 && (
            <div className="card">
              <div className="section-title">
                <span>Carteira de Contratos de Crédito Ativos (SCR / Bacen)</span>
                <span className="badge badge-in">{contratosAtivos.length} CCB(s)</span>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Nº CCB</th>
                      <th>Modalidade</th>
                      <th>Valor Liberado</th>
                      <th>Plano</th>
                      <th>CET Anual</th>
                      <th>Data Contratação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contratosAtivos.map((c) => (
                      <tr key={c.id}>
                        <td style={{ fontFamily: "monospace" }}><strong>{c.id}</strong></td>
                        <td>{c.linha}</td>
                        <td><strong>{fmt(c.valorLiquido)}</strong></td>
                        <td>{c.parcelas}x de {fmt(c.valorParcela)}</td>
                        <td>{c.cetAnual}% a.a.</td>
                        <td>{c.data}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-ABA 2: FINANCIAMENTO DE VEÍCULOS & TABELA FIPE                   */}
      {/* ==================================================================== */}
      {subAba === "veiculos" && (
        <div className="card">
          <div className="section-title">
            <span>Catálogo e pré-simulação de veículos, elétricos e frota pesada</span>
            <span className="badge badge-in">Valores demonstrativos • sem aprovação</span>
          </div>
          <VeiculosEmprestimosSubPanel
            formatarMoeda={fmt}
          />
        </div>
      )}

      {subAba === "imoveis" && (
        <div className="card">
          <div className="section-title">
            <span>Financiamento imobiliário • cobertura nacional</span>
            <span className="badge badge-in">Simulação demonstrativa • sem contratação</span>
          </div>
          <ImoveisFinanciamentoPanel
            formatarMoeda={fmt}
            onAbrirConsorcio={() => setSubAba("consorcios")}
          />
        </div>
      )}

      {/* ==================================================================== */}
      {/* SUB-ABA 4: CONSÓRCIOS NACIONAIS (LEI 11.795 / CIRCULAR BCB 3.432)     */}
      {/* ==================================================================== */}
      {subAba === "consorcios" && (
        <div className="card">
          <div className="section-title">
            <span>Simulador de grupos de consórcio • Valores demonstrativos</span>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12.5px" }}>
              <span>Simular Lance (%):</span>
              <input
                type="number"
                min="0"
                max="70"
                value={lancePct}
                onChange={(e) => setLancePct(Number(e.target.value))}
                style={{ width: "75px", padding: "6px" }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "14px" }}>
            {GRUPOS_CONSORCIO.map((g) => {
              const taxaTotalPct = (g.taxaAdm + g.fundoReserva) / 100
              const valorTotalCarta = g.carta * (1 + taxaTotalPct)
              const parcelaMensal = valorTotalCarta / g.prazo
              const valorLance = g.carta * (lancePct / 100)

              return (
                <div
                  key={g.id}
                  style={{
                    padding: "16px",
                    borderRadius: "12px",
                    border: "1px solid var(--border-color)",
                    background: "#f8fbff",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                    <span className="badge badge-in">{g.id}</span>
                    <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>{g.prazo} meses</span>
                  </div>
                  <strong style={{ fontSize: "15px", color: "var(--slate-dark)", display: "block", marginBottom: "8px" }}>
                    {g.categoria}
                  </strong>
                  <div style={{ fontSize: "12.5px", lineHeight: 1.6, marginBottom: "12px" }}>
                    Carta de Crédito: <strong>{fmt(g.carta)}</strong><br />
                    Taxa Adm. Total: <strong>{g.taxaAdm}%</strong> + Fundo Reserva: <strong>{g.fundoReserva}%</strong><br />
                    Parcela Integral: <strong style={{ color: "#0052cc", fontSize: "14px" }}>{fmt(parcelaMensal)}/mês</strong><br />
                    Lance Simulado ({lancePct}%): <strong>{fmt(valorLance)}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                                  const contratada = onContratarConsorcio?.({
                          categoria: g.categoria,
                          carta: g.carta,
                          parcela: parcelaMensal,
                          totalParcelas: g.prazo,
                        })
                      if (contratada && onEnviarProposta) {
                        onEnviarProposta(`Cota de Consórcio (${g.categoria} — Carta ${fmt(g.carta)}) aderida com sucesso!`)
                      }
                    }}
                  >
                    Simular adesão ao Grupo {g.id}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
