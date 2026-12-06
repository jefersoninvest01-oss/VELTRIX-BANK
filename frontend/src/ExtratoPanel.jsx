import { useState } from "react"

export default function ExtratoPanel({
  dados,
  onDepositar,
  setAbaAtiva,
  formatarMoeda,
}) {
  const [filtroModalidade, setFiltroModalidade] = useState("Todos")
  const [busca, setBusca] = useState("")
  const [valorDepositoRapido, setValorDepositoRapido] = useState("")

  const transacoes = dados?.transacoes || []
  const modalidades = [...new Set(transacoes.map((transacao) => transacao.modalidade).filter(Boolean))]
  const conta = dados?.conta || {}

  const totalEntradas = transacoes
    .filter((t) => t.categoria === "Entrada")
    .reduce((acc, t) => acc + Number(t.valor || 0), 0)

  const totalSaidas = transacoes
    .filter((t) => t.categoria === "Saída")
    .reduce((acc, t) => acc + Number(t.valor || 0), 0)

  const saldoInvestido = (dados?.caixinhas || []).reduce((acc, c) => acc + Number(c.saldo || 0), 0)
  const saldoOpenFinance = (dados?.openFinance || [])
    .filter((b) => b.conectado)
    .reduce((acc, b) => acc + Number(b.saldo || 0), 0)

  const transacoesFiltradas = transacoes.filter((t) => {
    const bateMod = filtroModalidade === "Todos" || t.modalidade === filtroModalidade
    const termo = busca.trim().toLowerCase()
    const bateBusca =
      !termo ||
      (t.descricao || "").toLowerCase().includes(termo) ||
      (t.id || "").toLowerCase().includes(termo)
    return bateMod && bateBusca
  })

  function handleDepositoRapido(e) {
    e.preventDefault()
    const val = parseFloat(String(valorDepositoRapido).replace(",", "."))
    if (isNaN(val) || val <= 0 || !onDepositar) return
    onDepositar(val, "TED / Pix Recebido — Crédito em Conta")
    setValorDepositoRapido("")
  }

  function exportarExtratoCSV() {
    const cabecalho = "Autenticacao;Data;Descricao;Modalidade;Tipo;Valor_BRL\n"
    const linhas = transacoesFiltradas
      .map(
        (t) =>
          `${t.id};${t.data};"${(t.descricao || "").replace(/"/g, "")}";${t.modalidade};${t.categoria};${Number(
            t.valor || 0
          ).toFixed(2)}`
      )
      .join("\n")

    const blob = new Blob(["\uFEFF" + cabecalho + linhas], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", `Extrato_Veltrix_Bank_${new Date().toLocaleDateString("pt-BR").replace(/\//g, "-")}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div>
      {/* COCKPIT EXECUTIVO DA CONTA (PADRÃO CORE BANKING BCB) */}
      <div
        className="card"
        style={{
          marginBottom: "24px",
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 58%, #0052cc 100%)",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <div style={{ fontSize: "12px", color: "#7dd3fc", fontWeight: 600, letterSpacing: "0.5px" }}>
              CORE BANKING VELTRIX • CONTA DIGITAL & TESOURARIA (ISPB 77700001)
            </div>
            <div style={{ fontSize: "23px", fontWeight: 700, marginTop: "4px" }}>
              Posição Consolidada & Fluxo de Caixa em Tempo Real
            </div>
          </div>
          <div style={{ textAlign: "right", fontSize: "12px", color: "#bae6fd" }}>
            <div>Agência: <strong>{conta.agencia || "0001"}</strong> • Conta: <strong>{conta.numero || "774920-8"}</strong></div>
            <div>Supervisão: <strong>Banco Central do Brasil (SPB / SPI)</strong></div>
          </div>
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
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Entradas no Período</span>
            <strong style={{ fontSize: "17px", color: "#6ee7b7" }}>+ {formatarMoeda(totalEntradas)}</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Saídas & Liquidações</span>
            <strong style={{ fontSize: "17px", color: "#fda4af" }}>- {formatarMoeda(totalSaidas)}</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Reservas RDB (100% CDI)</span>
            <strong style={{ fontSize: "17px", color: "#7dd3fc" }}>{formatarMoeda(saldoInvestido)}</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Patrimônio Total (c/ Open Finance)</span>
            <strong style={{ fontSize: "17px", color: "#facc15" }}>
              {formatarMoeda((conta.saldo || 0) + saldoInvestido + saldoOpenFinance)}
            </strong>
          </div>
        </div>
      </div>

      {/* BARRA DE ACESSO RÁPIDO + APORTE INSTANTÂNEO */}
      <div className="dashboard-grid" style={{ marginBottom: "24px" }}>
        <div className="card">
          <div className="section-title">
            <span>Acesso Rápido — Operações Bancárias</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: "10px" }}>
            {[
              { id: "pix", titulo: "Área Pix & QR", sub: "Liquidação SPI 24/7" },
              { id: "boletos", titulo: "Pagar Boletos", sub: "Câmara CIP & DDA" },
              { id: "cartoes", titulo: "Cartões Black", sub: "Cashback & Milhas" },
              { id: "open-finance", titulo: "Caixinhas CDI", sub: "100% CDI + FGC" },
              { id: "saas", titulo: "Mesa de Câmbio", sub: "PTAX & VET BCB" },
              { id: "fatura", titulo: "Fatura Digital", sub: "E-mail & WhatsApp" },
            ].map((atalho) => (
              <button
                key={atalho.id}
                type="button"
                onClick={() => setAbaAtiva && setAbaAtiva(atalho.id)}
                style={{
                  textAlign: "left",
                  padding: "12px",
                  borderRadius: "10px",
                  border: "1px solid var(--border-color)",
                  background: "#f8fbff",
                  cursor: "pointer",
                  transition: "0.2s",
                }}
              >
                <div style={{ fontWeight: 700, fontSize: "13.5px", color: "var(--royal-vibrant)" }}>
                  {atalho.titulo}
                </div>
                <div style={{ fontSize: "11.5px", color: "var(--text-muted)", marginTop: "2px" }}>
                  {atalho.sub}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="section-title">
            <span>Receber Liquidez / Crédito Instantâneo (Pix / TED)</span>
          </div>
          <p style={{ fontSize: "12.5px", color: "var(--text-muted)", marginBottom: "12px", lineHeight: 1.5 }}>
            Simule o recebimento de recursos na conta corrente para testar liquidações, pagamentos DDA, aplicações em RDB e câmbio.
          </p>
          <form onSubmit={handleDepositoRapido} style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <input
              type="number"
              step="0.01"
              min="1"
              placeholder="Valor do crédito (R$)"
              value={valorDepositoRapido}
              onChange={(e) => setValorDepositoRapido(e.target.value)}
              style={{ flex: 1, minWidth: "150px" }}
              required
            />
            <button type="submit" className="btn btn-primary" style={{ width: "auto", padding: "12px 18px" }}>
              Creditar na Conta
            </button>
          </form>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "10px" }}>
            {[1000, 5000, 15000].map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => onDepositar && onDepositar(v, "Aporte de Liquidez Recebido via STR/SPI")}
                style={{
                  padding: "5px 10px",
                  fontSize: "12px",
                  fontWeight: 600,
                  borderRadius: "6px",
                  border: "1px solid var(--border-color)",
                  background: "#ffffff",
                  color: "var(--royal-vibrant)",
                  cursor: "pointer",
                }}
              >
                + {formatarMoeda(v)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* EXTRATO BANCÁRIO OFICIAL AUDITÁVEL */}
      <div className="card">
        <div className="section-title">
          <span>Extrato Bancário Analítico & Autenticação Digital ({transacoesFiltradas.length} lançamentos)</span>
          <button
            type="button"
            className="btn btn-navy"
            style={{ padding: "8px 14px", fontSize: "13px" }}
            onClick={exportarExtratoCSV}
          >
            Exportar Extrato (.CSV)
          </button>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "16px" }}>
          <input
            type="text"
            placeholder="Buscar por descrição ou código TX-..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{ flex: 1, minWidth: "200px" }}
          />
          <select
            value={filtroModalidade}
            onChange={(e) => setFiltroModalidade(e.target.value)}
            style={{ width: "auto", minWidth: "180px" }}
          >
            <option value="Todos">Todas as Modalidades</option>
            <option value="Pix">Pix (SPI)</option>
            {modalidades.map((modalidade) => (
              <option key={modalidade} value={modalidade}>
                {modalidade}
              </option>
            ))}
          </select>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: "680px", borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr>
                {["Autenticação", "Data", "Descrição", "Modalidade", "Tipo", "Valor"].map((titulo) => (
                  <th
                    key={titulo}
                    style={{
                      padding: "10px 8px",
                      borderBottom: "1px solid var(--border-color)",
                      color: "var(--text-muted)",
                      fontSize: "12px",
                    }}
                  >
                    {titulo}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {transacoesFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: "18px 8px", textAlign: "center", color: "var(--text-muted)" }}>
                    Nenhuma transação encontrada.
                  </td>
                </tr>
              ) : (
                transacoesFiltradas.map((transacao) => (
                  <tr key={transacao.id}>
                    <td style={{ padding: "10px 8px", borderBottom: "1px solid var(--border-color)" }}>
                      {transacao.id || "—"}
                    </td>
                    <td style={{ padding: "10px 8px", borderBottom: "1px solid var(--border-color)" }}>
                      {transacao.data || "—"}
                    </td>
                    <td style={{ padding: "10px 8px", borderBottom: "1px solid var(--border-color)" }}>
                      {transacao.descricao || "—"}
                    </td>
                    <td style={{ padding: "10px 8px", borderBottom: "1px solid var(--border-color)" }}>
                      {transacao.modalidade || "—"}
                    </td>
                    <td style={{ padding: "10px 8px", borderBottom: "1px solid var(--border-color)" }}>
                      {transacao.categoria || "—"}
                    </td>
                    <td style={{ padding: "10px 8px", borderBottom: "1px solid var(--border-color)", whiteSpace: "nowrap" }}>
                      {formatarMoeda(Number(transacao.valor || 0))}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
