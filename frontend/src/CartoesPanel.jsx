import { useState } from "react"

const MODELOS_CARTOES = [
  {
    id: "black-infinite",
    nome: "Veltrix Black Infinite",
    categoria: "Alta Renda • Metal",
    bandeira: "Visa Infinite",
    gradiente: "linear-gradient(135deg, #090d16 0%, #1e293b 48%, #334155 100%)",
    bordaBrilho: "1px solid rgba(250, 204, 21, 0.55)",
    corDestaque: "#facc15",
    cashbackPct: 1.5,
    pontosPorDolar: 2.5,
    salasVip: "LoungeKey & DragonPass Ilimitado",
  },
  {
    id: "royal-platinum",
    nome: "Veltrix Royal Platinum",
    categoria: "Select • Executivo",
    bandeira: "Mastercard Black",
    gradiente: "linear-gradient(135deg, #001f5c 0%, #0052cc 52%, #0ea5e9 100%)",
    bordaBrilho: "1px solid rgba(125, 211, 252, 0.65)",
    corDestaque: "#7dd3fc",
    cashbackPct: 1.0,
    pontosPorDolar: 1.8,
    salasVip: "4 acessos anuais + Sala VIP GRU",
  },
  {
    id: "emerald-private",
    nome: "Veltrix Emerald Private",
    categoria: "Wealth • Private Bank",
    bandeira: "Visa Infinite",
    gradiente: "linear-gradient(135deg, #022c22 0%, #065f46 52%, #10b981 100%)",
    bordaBrilho: "1px solid rgba(110, 231, 183, 0.65)",
    corDestaque: "#6ee7b7",
    cashbackPct: 2.0,
    pontosPorDolar: 3.2,
    salasVip: "Ilimitado + 4 Convidados por visita",
  },
  {
    id: "ruby-corporate",
    nome: "Veltrix Ruby Business",
    categoria: "Corporativo • PJ",
    bandeira: "Elo Nanquim",
    gradiente: "linear-gradient(135deg, #3b0712 0%, #881337 52%, #e11d48 100%)",
    bordaBrilho: "1px solid rgba(253, 164, 175, 0.6)",
    corDestaque: "#fda4af",
    cashbackPct: 1.2,
    pontosPorDolar: 2.0,
    salasVip: "Priority Pass + Seguro Viagem Corporativo",
  },
]

export default function CartoesPanel({
  dados,
  onCadastrarCartao,
  onAlternarBloqueio,
  onResgatarCashback,
  onSimularCompraCartao,
  formatarMoeda,
}) {
  const [modeloSelecionado, setModeloSelecionado] = useState(MODELOS_CARTOES[0])
  const [titular, setTitular] = useState(dados?.conta?.titular || "JEFFERSON TELES")
  const [numero, setNumero] = useState("4532 8910 4421 8890")
  const [validade, setValidade] = useState("09/31")
  const [modalidade, setModalidade] = useState("Crédito & Débito (Múltiplo)")

  const [mostrarCvv, setMostrarCvv] = useState({})
  const [cvvDinamico, setCvvDinamico] = useState("847")
  const [cashbackResgatado, setCashbackResgatado] = useState(0)
  const [milhasTransferidas, setMilhasTransferidas] = useState(0)
  const [parceiroMilhas, setParceiroMilhas] = useState("Livelo (Bônus +30%)")

  const cartoes = dados?.cartoes || []
  const faturaAtual = dados?.conta?.faturaAtual || 0
  const limiteTotal = dados?.conta?.limiteCredito || 0
  const limiteDisponivel = Math.max(0, limiteTotal - faturaAtual)

  // Cálculo institucional de pontos e cashback baseado no volume transacionado + bônus inicial
  const volumeTotal = faturaAtual + 18450
  const pontosDisponiveis = Math.max(
    0,
    Math.round((volumeTotal / 5.75) * modeloSelecionado.pontosPorDolar) - milhasTransferidas
  )
  const cashbackDisponivel = Math.max(
    0,
    volumeTotal * (modeloSelecionado.cashbackPct / 100) - cashbackResgatado
  )

  function handleEmitirCartao(e) {
    e.preventDefault()
    if (!onCadastrarCartao) return
    onCadastrarCartao(
      {
        titular,
        numero,
        validade,
        modalidade: `${modeloSelecionado.nome} • ${modalidade}`,
      },
      () => {
        const blocoAleatorio = Math.floor(1000 + Math.random() * 9000)
        setNumero(`4532 8910 ${Math.floor(1000 + Math.random() * 9000)} ${blocoAleatorio}`)
      }
    )
  }

  function rotacionarCvvPCI() {
    const novoCvv = String(Math.floor(100 + Math.random() * 899))
    setCvvDinamico(novoCvv)
  }

  function handleResgateCashback() {
    if (cashbackDisponivel <= 1 || !onResgatarCashback) return
    const valor = Number(cashbackDisponivel.toFixed(2))
    onResgatarCashback(valor, `Resgate Cashback ${modeloSelecionado.nome}`)
    setCashbackResgatado((prev) => prev + valor)
  }

  function handleTransferirMilhas() {
    if (pontosDisponiveis < 500) return
    setMilhasTransferidas((prev) => prev + pontosDisponiveis)
  }

  function obterEstiloCartao(modStr = "") {
    const texto = modStr.toLowerCase()
    if (texto.includes("emerald") || texto.includes("private")) return MODELOS_CARTOES[2]
    if (texto.includes("ruby") || texto.includes("business")) return MODELOS_CARTOES[3]
    if (texto.includes("royal") || texto.includes("platinum")) return MODELOS_CARTOES[1]
    return MODELOS_CARTOES[0]
  }

  return (
    <div>
      {/* CABEÇALHO DE FIDELIDADE, MILHAS & CASHBACK */}
      <div
        className="card"
        style={{
          marginBottom: "24px",
          background: "linear-gradient(135deg, #090d16 0%, #1e293b 55%, #0052cc 100%)",
          color: "#ffffff",
          border: "1px solid rgba(250, 204, 21, 0.35)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <div style={{ fontSize: "12px", color: "#facc15", fontWeight: 700, letterSpacing: "0.6px" }}>
              VELTRIX REWARDS & PRIVATE CARDS • PCI-DSS LEVEL 1
            </div>
            <div style={{ fontSize: "23px", fontWeight: 700, marginTop: "4px" }}>
              Cartões Metálicos, Cashback Líquido & Programa de Milhas
            </div>
          </div>
          <span className="badge badge-in">Resolução BCB nº 96 • Tokenização EMV</span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
            gap: "14px",
            marginTop: "16px",
            paddingTop: "14px",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            fontSize: "13px",
          }}
        >
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Cashback Acumulado ({modeloSelecionado.cashbackPct}%)</span>
            <strong style={{ fontSize: "18px", color: "#6ee7b7" }}>{formatarMoeda(cashbackDisponivel)}</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Saldo Veltrix Points ({modeloSelecionado.pontosPorDolar} pts/US$)</span>
            <strong style={{ fontSize: "18px", color: "#facc15" }}>{pontosDisponiveis.toLocaleString("pt-BR")} pts</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Limite Crédito Disponível</span>
            <strong style={{ fontSize: "18px", color: "#7dd3fc" }}>{formatarMoeda(limiteDisponivel)}</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Salas VIP & Benefícios</span>
            <strong>{modeloSelecionado.salasVip}</strong>
          </div>
        </div>
      </div>

      {/* VITRINE DE MODELOS E CORES DE CARTÕES */}
      <div className="card" style={{ marginBottom: "24px" }}>
        <div className="section-title">
          <span>Escolha o Modelo & Acabamento Metálico do Cartão</span>
          <span className="badge badge-in">Clique no cartão para selecionar</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(255px, 1fr))", gap: "16px" }}>
          {MODELOS_CARTOES.map((m) => {
            const ativo = modeloSelecionado.id === m.id
            return (
              <div
                key={m.id}
                onClick={() => setModeloSelecionado(m)}
                style={{
                  background: m.gradiente,
                  border: ativo ? `2px solid ${m.corDestaque}` : m.bordaBrilho,
                  borderRadius: "16px",
                  padding: "18px",
                  color: "#ffffff",
                  cursor: "pointer",
                  position: "relative",
                  overflow: "hidden",
                  boxShadow: ativo
                    ? "0 14px 28px rgba(0, 82, 204, 0.32)"
                    : "0 8px 20px rgba(15, 23, 42, 0.18)",
                  transform: ativo ? "translateY(-3px)" : "none",
                  transition: "0.25s ease",
                }}
              >
                {/* REFLEXO METÁLICO BRILHANTE NO CANTO SUPERIOR */}
                <div
                  style={{
                    position: "absolute",
                    top: "-40px",
                    right: "-40px",
                    width: "130px",
                    height: "130px",
                    borderRadius: "50%",
                    background: "radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 70%)",
                    pointerEvents: "none",
                  }}
                />

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div
                      style={{
                        width: "30px",
                        height: "30px",
                        borderRadius: "8px",
                        background: "linear-gradient(135deg, #ffffff 0%, #38bdf8 50%, #0066ff 100%)",
                        color: "#0f172a",
                        fontWeight: 800,
                        fontSize: "16px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 0 14px rgba(125, 211, 252, 0.85)",
                      }}
                    >
                      V
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "13.5px", letterSpacing: "0.3px" }}>{m.nome}</div>
                      <div style={{ fontSize: "11px", marginTop: "4px", opacity: 0.8 }}>{m.categoria}</div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      marginTop: "18px",
                      fontSize: "11px",
                    }}
                  >
                    <span>{m.bandeira}</span>
                    <span>{m.cashbackPct}% cashback • {m.pontosPorDolar} pts/US$</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* GRID: CARTEIRA ATIVA + EMISSÃO E RESGATE DE PONTOS/CASHBACK */}
      <div className="dashboard-grid">
        {/* COLUNA 1: CARTEIRA DE CARTÕES ATIVOS */}
        <div className="card">
          <div className="section-title">
            <span>Carteira Digital & Cartões Emitidos ({cartoes.length})</span>
            <button
              type="button"
              className="btn btn-navy"
              style={{ padding: "6px 12px", fontSize: "12px" }}
              onClick={rotacionarCvvPCI}
            >
              Rotacionar CVV Dinâmico ({cvvDinamico})
            </button>
          </div>

          {cartoes.map((card) => {
            const estilo = obterEstiloCartao(card.modalidade)
            const visivel = !!mostrarCvv[card.id]

            return (
              <div
                key={card.id}
                style={{
                  background: estilo.gradiente,
                  border: estilo.bordaBrilho,
                  borderRadius: "16px",
                  padding: "20px",
                  color: "#ffffff",
                  marginBottom: "16px",
                  opacity: card.bloqueado ? 0.55 : 1,
                  filter: card.bloqueado ? "grayscale(0.75)" : "none",
                  boxShadow: "0 12px 26px rgba(15, 23, 42, 0.22)",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div
                      style={{
                        width: "28px",
                        height: "28px",
                        borderRadius: "7px",
                        background: "linear-gradient(135deg, #ffffff 0%, #38bdf8 50%, #0066ff 100%)",
                        color: "#0f172a",
                        fontWeight: 800,
                        fontSize: "15px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        boxShadow: "0 0 12px rgba(125, 211, 252, 0.85)",
                      }}
                    >
                      V
                    </div>
                    <strong style={{ fontSize: "13px", color: estilo.corDestaque }}>{card.modalidade}</strong>
                  </div>
                  <span style={{ background: "rgba(255,255,255,0.16)", padding: "4px 10px", borderRadius: "6px", fontSize: "11px", fontWeight: 700 }}>
                    {card.bandeira}
                  </span>
                </div>

                <div style={{ fontSize: "18px", letterSpacing: "2.5px", fontWeight: 600, marginBottom: "16px", fontFamily: "monospace" }}>
                  {visivel ? `4532 8910 4421 ${card.ultimosDigitos}` : `•••• •••• •••• ${card.ultimosDigitos}`}
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "10px", fontSize: "12px" }}>
                  <div>
                    <div style={{ opacity: 0.75, fontSize: "10.5px" }}>TITULAR</div>
                    <strong>{card.titular}</strong>
                  </div>
                  <div>
                    <div style={{ opacity: 0.75, fontSize: "10.5px" }}>VALIDADE • CVV PCI</div>
                    <strong>{card.validade} • {visivel ? cvvDinamico : "•••"}</strong>
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => setMostrarCvv({ ...mostrarCvv, [card.id]: !visivel })}
                    >
                      {visivel ? "Ocultar Dados" : "Ver Dados"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      onClick={() => onAlternarBloqueio && onAlternarBloqueio(card.id)}
                    >
                      {card.bloqueado ? "Desbloquear" : "Bloquear"}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}

          {onSimularCompraCartao && (
            <button
              type="button"
              className="btn btn-navy"
              style={{ width: "100%" }}
              onClick={() =>
                onSimularCompraCartao(
                  {
                    descricao: `Compra Internacional (${modeloSelecionado.nome})`,
                    valor: 450,
                    modalidade: "Crédito",
                    parcelas: 1,
                  },
                  `Compra de R$ 450,00 aprovada no ${modeloSelecionado.nome} (+Cashback e Milhas)!`
                )
              }
            >
              Simular Compra no Crédito (R$ 450,00) + Gerar Pontos
            </button>
          )}
        </div>

        {/* COLUNA 2: RESGATE CASHBACK/MILHAS + EMISSÃO DE NOVO CARTÃO */}
        <div className="card">
          <div className="section-title">
            <span>Central de Benefícios: Cashback & Milhas Aéreas</span>
          </div>

          <div
            style={{
              padding: "14px",
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: "10px",
              marginBottom: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <strong style={{ color: "#065f46" }}>Cashback Líquido Disponível</strong>
              <strong style={{ fontSize: "18px", color: "#059669" }}>{formatarMoeda(cashbackDisponivel)}</strong>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ background: "#059669", padding: "10px 14px", fontSize: "14px" }}
              disabled={cashbackDisponivel <= 1}
              onClick={handleResgateCashback}
            >
              Resgatar Cashback para Conta Corrente
            </button>
          </div>

          <div
            style={{
              padding: "14px",
              background: "#f8fbff",
              border: "1px solid var(--border-color)",
              borderRadius: "10px",
              marginBottom: "18px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <strong>Programa Veltrix Points (Sem Expiração)</strong>
              <strong style={{ color: "var(--royal-vibrant)" }}>{pontosDisponiveis.toLocaleString("pt-BR")} pts</strong>
            </div>
            <div className="form-group" style={{ marginBottom: "8px" }}>
              <label>Companhia Aérea / Parceiro</label>
              <select value={parceiroMilhas} onChange={(e) => setParceiroMilhas(e.target.value)}>
                <option>Livelo (Paridade 1:1 + Bônus 30%)</option>
                <option>Smiles GOL (Paridade 1:1 + Bônus 40%)</option>
                <option>LATAM Pass (Paridade 1:1 + Bônus 25%)</option>
                <option>Azul Fidelidade (Paridade 1:1 + Bônus 35%)</option>
              </select>
            </div>
            <button
              type="button"
              className="btn btn-navy"
              style={{ width: "100%" }}
              disabled={pontosDisponiveis < 500}
              onClick={handleTransferirMilhas}
            >
              Transferir Pontos para {parceiroMilhas.split(" ")[0]}
            </button>
          </div>

          <div className="section-title">
            <span>Emitir / Vincular Novo Cartão ({modeloSelecionado.nome})</span>
          </div>
          <form onSubmit={handleEmitirCartao}>
            <div className="form-row">
              <div className="form-group">
                <label>Nome Gravado no Cartão</label>
                <input type="text" value={titular} onChange={(e) => setTitular(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Modalidade</label>
                <select value={modalidade} onChange={(e) => setModalidade(e.target.value)}>
                  <option>Crédito & Débito (Múltiplo)</option>
                  <option>Cartão Virtual Online (PCI-DSS)</option>
                  <option>Cartão Adicional Familiar</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Numeração</label>
                <input type="text" value={numero} onChange={(e) => setNumero(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Validade</label>
                <input type="text" value={validade} onChange={(e) => setValidade(e.target.value)} required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary">
              Emitir {modeloSelecionado.nome}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}