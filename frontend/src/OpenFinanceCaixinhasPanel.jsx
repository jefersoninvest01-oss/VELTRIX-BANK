import { useState } from "react"

export default function OpenFinanceCaixinhasPanel({
  dados,
  onMovimentarCaixinha,
  onCriarCaixinha,
  onAlternarBanco,
  formatarMoeda = (val) =>
    Number(val || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
}) {
  const [valores, setValores] = useState({})
  const [novaMetaNome, setNovaMetaNome] = useState("")
  const [novaMetaAlvo, setNovaMetaAlvo] = useState("")
  const [novaMetaTipo, setNovaMetaTipo] = useState("CDB Liquidez Diária (100% CDI • FGC)")
  const [mostrarFormCaixinha, setMostrarFormCaixinha] = useState(false)

  const [modalConsentimento, setModalConsentimento] = useState(null)
  const [prazoConsentimento, setPrazoConsentimento] = useState("12 meses")
  const [escopos, setEscopos] = useState({
    cadastral: true,
    contas: true,
    cartao: true,
    credito: false,
  })

  const bancos = dados?.openFinance || []
  const caixinhas = dados?.caixinhas || []

  const saldoExterno = bancos.filter((b) => b.conectado).reduce((acc, b) => acc + (b.saldo || 0), 0)
  const saldoCaixinhas = caixinhas.reduce((acc, c) => acc + (c.saldo || 0), 0)
  const patrimonioTotal = (dados?.conta?.saldo || 0) + saldoCaixinhas + saldoExterno

  function handleCriarCaixinha(e) {
    e.preventDefault()
    const alvo = parseFloat(String(novaMetaAlvo).replace(",", "."))
    if (!novaMetaNome.trim() || isNaN(alvo) || alvo <= 0) return

    if (onCriarCaixinha) {
      onCriarCaixinha({
        nome: novaMetaNome.trim(),
        meta: alvo,
        produto: novaMetaTipo,
      })
    }
    setNovaMetaNome("")
    setNovaMetaAlvo("")
    setMostrarFormCaixinha(false)
  }

  function handleMovimentar(cxId, tipo, valorDireto = null) {
    const bruto = valorDireto !== null ? valorDireto : parseFloat(String(valores[cxId] || "0").replace(",", "."))
    if (!bruto || bruto <= 0) return

    if (onMovimentarCaixinha) {
      onMovimentarCaixinha(cxId, bruto, tipo)
    }
    setValores({ ...valores, [cxId]: "" })
  }

  function confirmarConsentimentoBCB() {
    if (!modalConsentimento) return
    const escoposAtivos = Object.entries(escopos)
      .filter(([, ativo]) => ativo)
      .map(([chave]) => {
        if (chave === "cadastral") return "Dados Cadastrais"
        if (chave === "contas") return "Saldos e Extratos"
        if (chave === "cartao") return "Faturas e Limites Cartão"
        return "Operações de Crédito"
      })

    if (onAlternarBanco) {
      onAlternarBanco(modalConsentimento.id, {
        prazo: prazoConsentimento,
        escopos: escoposAtivos,
        protocoloBCB: `urn:veltrix:bcb:${Date.now().toString().slice(-8)}`,
      })
    }
    setModalConsentimento(null)
  }

  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: "1200px", margin: "0 auto", padding: "16px" }}>
      {/* CARD CONSOLIDADO */}
      <div
        className="card"
        style={{
          marginBottom: "24px",
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #0052cc 100%)",
          color: "#ffffff",
          padding: "20px",
          borderRadius: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div>
            <div style={{ fontSize: "12px", color: "#7dd3fc", fontWeight: 600 }}>
              VISÃO CONSOLIDADA — SISTEMA FINANCEIRO ABERTO (BCB)
            </div>
            <div style={{ fontSize: "32px", fontWeight: 700, marginTop: "4px" }}>
              {formatarMoeda(patrimonioTotal)}
            </div>
          </div>
          <div style={{ textAlign: "right", fontSize: "12px", color: "#bae6fd" }}>
            <div>Garantia FGC: Até R$ 250.000,00 por CPF</div>
            <div>
              CDI Referência BCB: <strong>11,65% a.a.</strong>
            </div>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "12px",
            marginTop: "16px",
            paddingTop: "14px",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            fontSize: "13px",
          }}
        >
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>
              Conta Corrente Veltrix
            </span>
            <strong>{formatarMoeda(dados?.conta?.saldo || 0)}</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>
              Reservas & Caixinhas RDB
            </span>
            <strong style={{ color: "#6ee7b7" }}>{formatarMoeda(saldoCaixinhas)}</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>
              Saldos Externos (Open Finance)
            </span>
            <strong style={{ color: "#7dd3fc" }}>{formatarMoeda(saldoExterno)}</strong>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
        {/* COLUNA 1: CAIXINHAS */}
        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <span style={{ fontWeight: 600 }}>Caixinhas & Metas (RDB)</span>
            <button
              type="button"
              style={{
                padding: "8px 14px",
                fontSize: "13px",
                background: "#0f172a",
                color: "#fff",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
              }}
              onClick={() => setMostrarFormCaixinha(!mostrarFormCaixinha)}
            >
              {mostrarFormCaixinha ? "Fechar" : "+ Nova Caixinha"}
            </button>
          </div>

          {mostrarFormCaixinha && (
            <form
              onSubmit={handleCriarCaixinha}
              style={{
                padding: "14px",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                marginBottom: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Nome da Meta</label>
                <input
                  type="text"
                  placeholder="Ex: Reserva de Emergência"
                  value={novaMetaNome}
                  onChange={(e) => setNovaMetaNome(e.target.value)}
                  style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #cbd5e1" }}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Valor Meta (R$)</label>
                <input
                  type="text"
                  placeholder="Ex: 5000"
                  value={novaMetaAlvo}
                  onChange={(e) => setNovaMetaAlvo(e.target.value)}
                  style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #cbd5e1" }}
                  required
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", marginBottom: "4px" }}>Tipo de Aplicação</label>
                <select
                  value={novaMetaTipo}
                  onChange={(e) => setNovaMetaTipo(e.target.value)}
                  style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #cbd5e1" }}
                >
                  <option value="CDB Liquidez Diária (100% CDI • FGC)">CDB Liquidez Diária (100% CDI)</option>
                  <option value="RDB Reserva Imediata">RDB Reserva Imediata</option>
                  <option value="Tesouro Selic 2029">Tesouro Selic 2029</option>
                </select>
              </div>

              <button
                type="submit"
                style={{
                  padding: "8px",
                  background: "#0052cc",
                  color: "#fff",
                  border: "none",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: 600,
                  marginTop: "6px",
                }}
              >
                Salvar Caixinha
              </button>
            </form>
          )}

          {/* LISTA DE CAIXINHAS */}
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {caixinhas.length === 0 ? (
              <p style={{ color: "#64748b", fontSize: "13px" }}>Nenhuma caixinha cadastrada ainda.</p>
            ) : (
              caixinhas.map((cx) => {
                const pct = Math.min(100, Math.round(((cx.saldo || 0) / (cx.meta || 1)) * 100))
                return (
                  <div
                    key={cx.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "8px",
                      padding: "12px",
                      background: "#ffffff",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                      <strong>{cx.nome}</strong>
                      <span style={{ fontSize: "12px", color: "#64748b" }}>{pct}%</span>
                    </div>

                    <div style={{ fontSize: "13px", marginBottom: "8px", color: "#334155" }}>
                      Saldo: <strong>{formatarMoeda(cx.saldo || 0)}</strong> / Meta: {formatarMoeda(cx.meta || 0)}
                    </div>

                    {/* BARRA DE PROGRESSO */}
                    <div
                      style={{
                        width: "100%",
                        height: "8px",
                        background: "#e2e8f0",
                        borderRadius: "4px",
                        overflow: "hidden",
                        marginBottom: "12px",
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          background: "#10b981",
                          transition: "width 0.3s ease",
                        }}
                      />
                    </div>

                    {/* BOTÕES RÁPIDOS */}
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "10px" }}>
                      {[100, 500, 1000].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => handleMovimentar(cx.id, "guardar", v)}
                          style={{
                            padding: "4px 8px",
                            fontSize: "12px",
                            fontWeight: 600,
                            borderRadius: "6px",
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                            color: "#0052cc",
                            cursor: "pointer",
                          }}
                        >
                          + {formatarMoeda(v)}
                        </button>
                      ))}
                      {cx.saldo > 0 && (
                        <button
                          type="button"
                          onClick={() => handleMovimentar(cx.id, "resgatar", cx.saldo)}
                          style={{
                            padding: "4px 8px",
                            fontSize: "12px",
                            fontWeight: 600,
                            borderRadius: "6px",
                            border: "1px solid #fca5a5",
                            background: "#fff1f2",
                            color: "#e11d48",
                            cursor: "pointer",
                          }}
                        >
                          Resgatar Total
                        </button>
                      )}
                    </div>

                    {/* INPUT PERSONALIZADO */}
                    <div style={{ display: "flex", gap: "6px" }}>
                      <input
                        type="number"
                        placeholder="Outro valor (R$)"
                        value={valores[cx.id] || ""}
                        onChange={(e) => setValores({ ...valores, [cx.id]: e.target.value })}
                        style={{ flex: 1, padding: "6px", fontSize: "12px", borderRadius: "4px", border: "1px solid #cbd5e1" }}
                      />
                      <button
                        type="button"
                        onClick={() => handleMovimentar(cx.id, "guardar")}
                        style={{
                          padding: "6px 10px",
                          fontSize: "12px",
                          background: "#0f172a",
                          color: "#fff",
                          border: "none",
                          borderRadius: "4px",
                          cursor: "pointer",
                        }}
                      >
                        Guardar
                      </button>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* COLUNA 2: OPEN FINANCE */}
        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
          <span style={{ fontWeight: 600, display: "block", marginBottom: "16px" }}>
            Contas Conectadas (Open Finance)
          </span>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {bancos.map((banco) => (
              <div
                key={banco.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "12px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: "14px" }}>{banco.nome}</div>
                  <div style={{ fontSize: "12px", color: banco.conectado ? "#16a34a" : "#64748b" }}>
                    {banco.conectado ? `Saldo: ${formatarMoeda(banco.saldo || 0)}` : "Desconectado"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (banco.conectado) {
                      onAlternarBanco(banco.id, { desconectar: true })
                    } else {
                      setModalConsentimento(banco)
                    }
                  }}
                  style={{
                    padding: "6px 12px",
                    fontSize: "12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    background: banco.conectado ? "#fee2e2" : "#f0fdf4",
                    color: banco.conectado ? "#dc2626" : "#16a34a",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {banco.conectado ? "Desconectar" : "Conectar"}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* MODAL OPEN FINANCE */}
      {modalConsentimento && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              padding: "20px",
              borderRadius: "10px",
              maxWidth: "420px",
              width: "100%",
            }}
          >
            <h3 style={{ marginTop: 0 }}>Compartilhar dados com {modalConsentimento.nome}</h3>
            <p style={{ fontSize: "13px", color: "#64748b" }}>
              Ambiente regulado pelo Banco Central do Brasil.
            </p>

            <div style={{ margin: "14px 0", display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px" }}>
              <label>
                <input
                  type="checkbox"
                  checked={escopos.cadastral}
                  onChange={(e) => setEscopos({ ...escopos, cadastral: e.target.checked })}
                />{" "}
                Dados Cadastrais
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={escopos.contas}
                  onChange={(e) => setEscopos({ ...escopos, contas: e.target.checked })}
                />{" "}
                Saldos e Extratos
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={escopos.cartao}
                  onChange={(e) => setEscopos({ ...escopos, cartao: e.target.checked })}
                />{" "}
                Faturas e Cartões
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={escopos.credito}
                  onChange={(e) => setEscopos({ ...escopos, credito: e.target.checked })}
                />{" "}
                Operações de Crédito
              </label>
            </div>

            <div style={{ marginBottom: "16px" }}>
              <label style={{ fontSize: "12px", display: "block", marginBottom: "4px" }}>Validade:</label>
              <select
                value={prazoConsentimento}
                onChange={(e) => setPrazoConsentimento(e.target.value)}
                style={{ width: "100%", padding: "6px", borderRadius: "4px", border: "1px solid #cbd5e1" }}
              >
                <option value="6 meses">6 meses</option>
                <option value="12 meses">12 meses</option>
              </select>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setModalConsentimento(null)}
                style={{ padding: "8px 12px", border: "1px solid #cbd5e1", background: "#fff", borderRadius: "6px" }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarConsentimentoBCB}
                style={{ padding: "8px 12px", background: "#0052cc", color: "#fff", border: "none", borderRadius: "6px" }}
              >
                Autorizar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}