import { useState } from "react"
import { abrirRascunhoEmail } from "./emailService"

export default function TesourariaCfoPanel({ dados, onProcessarLote, formatarMoeda, onNotificar }) {
  const [loteTexto, setLoteTexto] = useState("Carlos Mendes (Engenharia); carlos@empresa.com; 4200.00\nMariana Silva (Design UI); mariana@empresa.com; 3800.00\nAWS Cloud Server; billing@aws.com; 1450.00")
  const [emailGerente, setEmailGerente] = useState("")
  const [whatsGerente, setWhatsGerente] = useState("")

  const entradas = dados.transacoes.filter((t) => t.categoria === "Entrada").reduce((a, b) => a + b.valor, 0)
  const saidas = dados.transacoes.filter((t) => t.categoria === "Saída").reduce((a, b) => a + b.valor, 0)
  const passivosCurtoPrazo = dados.conta.faturaAtual + (dados.boletosDDA || []).filter((b) => b.status === "Em aberto").reduce((a, b) => a + b.valor, 0)
  const liquidezImediata = passivosCurtoPrazo > 0 ? (dados.conta.saldo / passivosCurtoPrazo).toFixed(2) : "10.00"
  const caixaProjetado30d = dados.conta.saldo - passivosCurtoPrazo

  function gerarRelatorioExecutivo() {
    return [
      `RELATÓRIO EXECUTIVO DE TESOURARIA — VELTRIX BANK S.A.`,
      `Titular / Empresa: ${dados.conta.titular} (Ag ${dados.conta.agencia} | Cc ${dados.conta.numero})`,
      `Saldo Atual em Caixa: ${formatarMoeda(dados.conta.saldo)}`,
      `Total Entradas: ${formatarMoeda(entradas)} | Total Saídas: ${formatarMoeda(saidas)}`,
      `Passivos Curto Prazo (Fatura + DDA): ${formatarMoeda(passivosCurtoPrazo)}`,
      `Índice de Liquidez Imediata: ${liquidezImediata}x`,
      `Projeção Líquida (30 dias): ${formatarMoeda(caixaProjetado30d)}`,
      `Acesse o ambiente ao vivo: ${window.location.href}`,
      ``,
      `O Banco Veltrix agradece pela compreensão e confiança em nossa infraestrutura financeira.`
    ].join("\n")
  }

  function executarFolhaLote(e) {
    e.preventDefault()
    const itens = loteTexto.split("\n").map((l) => l.trim()).filter(Boolean).map((linha) => {
      const [nome, chave, val] = linha.split(";")
      return { nome: (nome || "Favorecido").trim(), chave: (chave || "Pix").trim(), valor: parseFloat((val || "0").replace(",", ".")) }
    }).filter((i) => !isNaN(i.valor) && i.valor > 0)

    if (!itens.length) return onNotificar("error", "Nenhum lançamento válido no lote CNAB.")
    onProcessarLote(itens)
  }

  function enviarParaEmailGerente(e) {
    e.preventDefault()
    if (!emailGerente) return
    try {
      abrirRascunhoEmail({
      emailDestino: emailGerente,
      titulo: "[Veltrix — Simulação] Relatório demonstrativo de tesouraria",
      mensagem: `${gerarRelatorioExecutivo()}\n\nRelatório de simulação local; revise e confirme o envio no seu aplicativo de e-mail.`,
      })
      onNotificar("success", `Rascunho aberto para ${emailGerente}. Confirme o envio no aplicativo de e-mail.`)
    } catch (error) {
      onNotificar("error", error instanceof Error ? error.message : "Não foi possível abrir o rascunho.")
    }
  }

  function enviarParaCelularWhats() {
    const num = whatsGerente.replace(/\D/g, "")
    if (!num) return onNotificar("error", "Informe o número do celular/WhatsApp com DDD.")
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(gerarRelatorioExecutivo())}`, "_blank", "noopener,noreferrer")
    onNotificar("success", "Rascunho do relatório aberto no WhatsApp. Revise e confirme o envio.")
  }

  return (
    <div>
      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Índice de Liquidez Imediata</div>
          <div className="kpi-value emerald">{liquidezImediata}x</div>
          <div className="kpi-sub">Cobertura de passivos de curto prazo</div>
        </div>
        <div className="card">
          <div className="kpi-label">Compromissos Futuros (Fatura + DDA)</div>
          <div className="kpi-value">{formatarMoeda(passivosCurtoPrazo)}</div>
          <div className="kpi-sub">Provisionamento automático ativo</div>
        </div>
        <div className="card">
          <div className="kpi-label">Caixa Líquido Projetado (30 dias)</div>
          <div className="kpi-value">{formatarMoeda(caixaProjetado30d)}</div>
          <div className="kpi-sub">Após liquidação integral de obrigações</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="section-title">Pagamento em Lote Corporativo (CNAB / Multi-Pix)</div>
          <form onSubmit={executarFolhaLote}>
            <div className="form-group">
              <label>Lista de Pagamentos (Formato: Favorecido; Chave Pix; Valor)</label>
              <textarea
                rows="5"
                value={loteTexto}
                onChange={(e) => setLoteTexto(e.target.value)}
                style={{ fontFamily: "monospace", fontSize: "12px" }}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Assinar e Liquidar Lote Bancário
            </button>
          </form>
        </div>

        <div className="card">
          <div className="section-title">Compartilhar relatório demonstrativo</div>
          <form onSubmit={enviarParaEmailGerente} style={{ marginBottom: "14px" }}>
            <div className="form-group">
              <label>E-mail do Gerente Financeiro / Diretor</label>
              <input type="email" placeholder="gerente.financeiro@empresa.com.br" value={emailGerente} onChange={(e) => setEmailGerente(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-navy" style={{ width: "100%" }}>
              Abrir rascunho do relatório por e-mail
            </button>
          </form>

          <div className="form-group" style={{ borderTop: "1px solid var(--border-color)", paddingTop: "12px" }}>
            <label>Celular / WhatsApp do Executivo (com DDD)</label>
            <input type="text" placeholder="Ex: 71984765758" value={whatsGerente} onChange={(e) => setWhatsGerente(e.target.value)} />
          </div>
          <button type="button" className="btn btn-primary" style={{ background: "#059669" }} onClick={enviarParaCelularWhats}>
            Abrir rascunho no WhatsApp
          </button>
        </div>
      </div>
    </div>
  )
}
