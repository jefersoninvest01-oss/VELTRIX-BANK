import { useState } from "react"
import { abrirRascunhoEmail } from "./emailService"
import { lerDocumentoLocalmente } from "./leitorDocumentos"

export default function FaturaEnvioPanel({
  dados,
  onImportarFatura,
  onPagarFatura,
  formatarMoeda,
  onNotificar,
}) {
  const [textoFatura, setTextoFatura] = useState(
    "Uber Viagens; 48.90\nAmazon AWS; 210.00\nRestaurante Coco Bambu; 185.50"
  )
  const [emailDestino, setEmailDestino] = useState("")
  const [whatsDestino, setWhatsDestino] = useState("71984765758")
  const [parcelasFatura, setParcelasFatura] = useState(6)
  const [statusEmail, setStatusEmail] = useState("")
  const [statusOCR, setStatusOCR] = useState("")
  const [lendoArquivo, setLendoArquivo] = useState(false)

  const faturaAtual = dados?.conta?.faturaAtual || 0
  const limiteTotal = dados?.conta?.limiteCredito || 0
  const limiteDisponivel = Math.max(0, limiteTotal - faturaAtual)
  const pagamentoMinimo = faturaAtual * 0.15
  const itensFatura = (dados?.transacoes || []).filter((t) => t.modalidade === "Crédito")

  // Simulação regulatória de parcelamento de fatura (Resolução CMN nº 4.549)
  const taxaMensalParcelamento = 0.089 // 8,9% a.m.
  const fatorPrice =
    faturaAtual > 0
      ? (taxaMensalParcelamento * Math.pow(1 + taxaMensalParcelamento, parcelasFatura)) /
        (Math.pow(1 + taxaMensalParcelamento, parcelasFatura) - 1)
      : 0
  const valorParcelaFatura = faturaAtual * fatorPrice

  function converterValorFatura(valor) {
    const texto = String(valor || "").replace(/R\$\s?/gi, "").replace(/\s/g, "")
    const normalizado = texto.includes(",")
      ? texto.replace(/\./g, "").replace(",", ".")
      : texto
    return Number(normalizado)
  }

  async function lerArquivoFatura(evento) {
    const arquivo = evento.target.files?.[0]
    evento.target.value = ""
    if (!arquivo) return

    setLendoArquivo(true)
    setStatusOCR("Lendo o documento localmente no navegador...")
    try {
      const texto = await lerDocumentoLocalmente(arquivo, (progresso) => {
        setStatusOCR(`Reconhecendo texto localmente: ${progresso}%`)
      })
      const lancamentos = texto
        .split(/\r?\n/)
        .map((linha) => linha.trim().replace(/\s+/g, " "))
        .map((linha) => {
          const correspondencia = linha.match(/^(.+?)\s+(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*(?:,\d{2})|\d+(?:\.\d{2})?)\s*$/i)
          if (!correspondencia) return null
          const valor = converterValorFatura(correspondencia[2])
          return Number.isFinite(valor) && valor > 0
            ? `${correspondencia[1].replace(/[;]+/g, " ").trim()}; ${valor.toFixed(2)}`
            : null
        })
        .filter(Boolean)

      if (lancamentos.length) {
        setTextoFatura(lancamentos.join("\n"))
        setStatusOCR(`${lancamentos.length} lançamento(s) reconhecido(s). Revise e ajuste a lista antes de importar.`)
      } else {
        setTextoFatura(texto)
        setStatusOCR("Texto extraído. Não identifiquei lançamentos automaticamente; edite para “Estabelecimento; valor” antes de importar.")
      }
    } catch (error) {
      setStatusOCR(error instanceof Error ? error.message : "Não foi possível ler o arquivo.")
    } finally {
      setLendoArquivo(false)
    }
  }

  function processarLeituraFatura(e) {
    e.preventDefault()
    const linhas = textoFatura
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
    const lancamentos = linhas
      .map((linha) => {
        const [desc, val] = linha.split(";")
        return {
          descricao: (desc || "Compra Cartão").trim(),
          valor: converterValorFatura(val),
        }
      })
      .filter((item) => !isNaN(item.valor) && item.valor > 0)

    if (!lancamentos.length) {
      setStatusOCR("Nenhum lançamento válido. Use uma linha por compra no formato “Estabelecimento; 12,34”.")
      return
    }
    const importado = onImportarFatura(lancamentos)
    setStatusOCR(
      importado === false
        ? "Não foi possível incluir os lançamentos; confira o limite disponível."
        : `${lancamentos.length} lançamento(s) incluído(s) na simulação local.`,
    )
  }

  function gerarResumoTexto() {
    const lista = itensFatura.length
      ? itensFatura.map((i) => `- ${i.data}: ${i.descricao} (${formatarMoeda(i.valor)})`).join("\n")
      : "- Nenhum lançamento em aberto neste ciclo"

    return (
      `FATURA DIGITAL VELTRIX BANK (RESOLUÇÃO BCB Nº 96)\n` +
      `Titular: ${dados?.conta?.titular || "Cliente"}\n` +
      `Total da Fatura Fechada: ${formatarMoeda(faturaAtual)}\n` +
      `Pagamento Mínimo (15%): ${formatarMoeda(pagamentoMinimo)}\n` +
      `Limite Total: ${formatarMoeda(limiteTotal)} | Disponível: ${formatarMoeda(limiteDisponivel)}\n\n` +
      `Lançamentos Detalhados:\n${lista}`
    )
  }

  function enviarWhatsApp() {
    const digitos = whatsDestino.replace(/\D/g, "")
    if (!digitos) {
      return onNotificar("error", "Informe o número de WhatsApp com DDD.")
    }
    const numeroCompleto = digitos.startsWith("55") ? digitos : `55${digitos}`
    const urlWhats = `https://wa.me/${numeroCompleto}?text=${encodeURIComponent(gerarResumoTexto())}`
    window.open(urlWhats, "_blank", "noopener,noreferrer")
  }

  function enviarEmail(e) {
    e.preventDefault()
    try {
      abrirRascunhoEmail({
        emailDestino,
        titulo: `[Veltrix — Simulação] Fatura de ${dados?.conta?.titular || "Cliente"}`,
        mensagem: `${gerarResumoTexto()}\n\nEsta mensagem contém dados da simulação local. Revise e envie pelo seu aplicativo de e-mail.`,
      })
      setStatusEmail(`Rascunho aberto para ${emailDestino}. Confirme o envio no seu aplicativo de e-mail.`)
    } catch (error) {
      setStatusEmail(error instanceof Error ? error.message : "Não foi possível abrir o rascunho.")
    }
  }

  return (
    <div>
      {/* CABEÇALHO REGULATÓRIO DA FATURA (RESOLUÇÃO BCB Nº 96 & CMN 4.549) */}
      <div
        className="card"
        style={{
          marginBottom: "24px",
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 65%, #0052cc 100%)",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <div style={{ fontSize: "12px", color: "#7dd3fc", fontWeight: 600 }}>
              DEMONSTRATIVO ANALÍTICO DE FATURA • TRANSPARÊNCIA BCB / CMN
            </div>
            <div style={{ fontSize: "28px", fontWeight: 700, marginTop: "4px" }}>
              {formatarMoeda(faturaAtual)}
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <span className="badge badge-in">Fatura de demonstração</span>
            {faturaAtual > 0 && onPagarFatura && (
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: "auto", background: "#059669", padding: "10px 18px", fontSize: "14px" }}
                onClick={onPagarFatura}
              >
                Quitar Fatura Total ({formatarMoeda(faturaAtual)})
              </button>
            )}
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
            gap: "12px",
            marginTop: "16px",
            paddingTop: "14px",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            fontSize: "13px",
          }}
        >
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Pagamento Mínimo (15%)</span>
            <strong>{formatarMoeda(pagamentoMinimo)}</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Regra Crédito Rotativo</span>
            <strong style={{ color: "#7dd3fc" }}>Máx. 30 dias (CMN 4.549)</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Limite Disponível Pós-Ciclo</span>
            <strong style={{ color: "#6ee7b7" }}>{formatarMoeda(limiteDisponivel)}</strong>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* COLUNA 1: IMPORTADOR DE LANÇAMENTOS + SIMULADOR PARCELAMENTO */}
        <div className="card">
          <div className="section-title">
            <span>Importador de Lançamentos & Parcelamento BCB</span>
          </div>
          <form onSubmit={processarLeituraFatura}>
            <div className="form-group">
              <label>Cole os itens da fatura (Formato: Estabelecimento; Valor)</label>
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={lerArquivoFatura}
                disabled={lendoArquivo}
                aria-label="Ler fatura de cartão em PDF ou imagem"
              />
              <small>OCR local no navegador: o arquivo não é enviado. Revise cada valor reconhecido antes de importar.</small>
              <textarea
                rows="4"
                value={textoFatura}
                onChange={(e) => setTextoFatura(e.target.value)}
                style={{
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-color)",
                  fontFamily: "monospace",
                }}
              />
            </div>
            {statusOCR && <p role="status" aria-live="polite" style={{ fontSize: "12px", marginBottom: "10px" }}>{statusOCR}</p>}
            <button type="submit" className="btn btn-primary">
              Confirmar lançamentos na simulação
            </button>
          </form>

          {faturaAtual > 0 && (
            <div
              style={{
                marginTop: "18px",
                padding: "14px",
                background: "#f8fbff",
                border: "1px solid var(--border-color)",
                borderRadius: "10px",
              }}
            >
              <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "8px", color: "var(--slate-dark)" }}>
                Simulador Alternativo ao Rotativo (Resolução CMN nº 4.549)
              </div>
              <div className="form-group" style={{ marginBottom: "8px" }}>
                <label>Plano de Parcelamento da Fatura</label>
                <select value={parcelasFatura} onChange={(e) => setParcelasFatura(Number(e.target.value))}>
                  <option value={3}>3x fixas (8,90% a.m. • CET 185,4% a.a.)</option>
                  <option value={6}>6x fixas (8,90% a.m. • CET 189,1% a.a.)</option>
                  <option value={12}>12x fixas (8,90% a.m. • CET 194,8% a.a.)</option>
                </select>
              </div>
              <div style={{ fontSize: "12.5px", color: "var(--text-muted)" }}>
                Parcela Projetada: <strong style={{ color: "var(--royal-vibrant)" }}>{parcelasFatura}x de {formatarMoeda(valorParcelaFatura)}</strong> (Total: {formatarMoeda(valorParcelaFatura * parcelasFatura)})
              </div>
            </div>
          )}
        </div>

        {/* COLUNA 2: ENVIO DIGITAL E-MAIL E WHATSAPP */}
        <div className="card">
          <div className="section-title">
            <span>Compartilhar resumo demonstrativo por e-mail ou WhatsApp</span>
          </div>
          <form onSubmit={enviarEmail} style={{ marginBottom: "16px" }}>
            <div className="form-group">
              <label>E-mail do Titular / Financeiro</label>
              <input
                type="email"
                placeholder="cliente@email.com"
                value={emailDestino}
                onChange={(e) => setEmailDestino(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-navy" style={{ width: "100%" }}>
              Abrir rascunho da fatura por e-mail
            </button>
            <p role="status" aria-live="polite" style={{ fontSize: "12px", marginTop: "8px" }}>
              {statusEmail || "O rascunho incluirá os detalhes e valores da simulação; revise antes de enviar."}
            </p>
          </form>

                  <div className="form-group" style={{ borderTop: "1px solid var(--border-color)", paddingTop: "14px" }}>
            <label>WhatsApp com DDD</label>
            <input
              type="text"
              placeholder="Ex: 71984765758"
              value={whatsDestino}
              onChange={(e) => setWhatsDestino(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="btn btn-primary"
            style={{ background: "#059669" }}
            onClick={enviarWhatsApp}
          >
            Enviar Demonstrativo no WhatsApp
          </button>
        </div>
      </div>
    </div>
  )
}
