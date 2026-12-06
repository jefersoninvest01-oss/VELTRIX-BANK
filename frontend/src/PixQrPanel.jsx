import { useState } from "react"
import { QRCodeSVG } from "qrcode.react"

const codificadorUtf8 = new TextEncoder()

function formatarCampoEMV(id, valor) {
  const conteudo = String(valor)
  const tamanho = codificadorUtf8.encode(conteudo).length
  return `${id}${String(tamanho).padStart(2, "0")}${conteudo}`
}

function calcularCRC16(payload) {
  let crc = 0xffff
  const bytes = codificadorUtf8.encode(payload)

  for (const byte of bytes) {
    crc ^= byte << 8
    for (let bit = 0; bit < 8; bit++) {
      if ((crc & 0x8000) !== 0) crc = (crc << 1) ^ 0x1021
      else crc <<= 1
      crc &= 0xffff
    }
  }

  return crc.toString(16).toUpperCase().padStart(4, "0")
}

function truncarUtf8(valor, limite) {
  let resultado = ""

  for (const caractere of valor) {
    if (codificadorUtf8.encode(resultado + caractere).length > limite) break
    resultado += caractere
  }

  return resultado
}

function converterValor(valor) {
  const numero = Number(String(valor ?? "").trim().replace(",", "."))
  return Number.isFinite(numero) ? numero : NaN
}

function gerarPayloadPix({ chave, nome, cidade, valor }) {
  const chaveLimpa = String(chave ?? "").trim() || "pix@veltrixbank.com.br"
  const nomeInformado = String(nome ?? "").trim().toUpperCase() || "VELTRIX BANK"
  const cidadeInformada = String(cidade ?? "").trim().toUpperCase() || "SALVADOR"
  const nomeLimpo = truncarUtf8(nomeInformado, 25)
  const cidadeLimpa = truncarUtf8(cidadeInformada, 15)
  const valorNum = converterValor(valor)

  const gui = formatarCampoEMV("00", "br.gov.bcb.pix")
  const campoChave = formatarCampoEMV("01", chaveLimpa)
  const merchantAccount = formatarCampoEMV("26", `${gui}${campoChave}`)
  const payloadSemCRC = [
    formatarCampoEMV("00", "01"),
    merchantAccount,
    formatarCampoEMV("52", "0000"),
    formatarCampoEMV("53", "986"),
    Number.isFinite(valorNum) && valorNum > 0
      ? formatarCampoEMV("54", valorNum.toFixed(2))
      : "",
    formatarCampoEMV("58", "BR"),
    formatarCampoEMV("59", nomeLimpo),
    formatarCampoEMV("60", cidadeLimpa),
    formatarCampoEMV("62", formatarCampoEMV("05", "***")),
    "6304",
  ].join("")

  return `${payloadSemCRC}${calcularCRC16(payloadSemCRC)}`
}

function gerarIdSimulacao() {
  const aleatorio = Math.random().toString(36).substring(2, 10).toUpperCase()
  return `SIM-${Date.now()}-${aleatorio}`
}

export default function PixQrPanel({ onEnviarPix, onReceberPix, formatarMoeda }) {
  const [tipoChave, setTipoChave] = useState("E-mail / EVP")
  const [chaveDestino, setChaveDestino] = useState("")
  const [valorEnvio, setValorEnvio] = useState("")
  const [descricaoPix, setDescricaoPix] = useState("")
  const [comprovante, setComprovante] = useState(null)

  const [suaChavePix, setSuaChavePix] = useState("pix@veltrixbank.com.br")
  const [nomeRecebedor, setNomeRecebedor] = useState("JEFFERSON TELES")
  const [valorCobrar, setValorCobrar] = useState("150.00")
  const [statusCopia, setStatusCopia] = useState("")

  const codigoCopiaCola = gerarPayloadPix({
    chave: suaChavePix,
    nome: nomeRecebedor,
    cidade: "SALVADOR",
    valor: valorCobrar,
  })

  function transferir(event) {
    event.preventDefault()
    const valor = converterValor(valorEnvio)
    const destino = chaveDestino.trim()
    if (!destino || !Number.isFinite(valor) || valor <= 0) return

    onEnviarPix({
      descricao: `Pix (simulação) • ${destino}${descricaoPix.trim() ? ` (${descricaoPix.trim()})` : ""}`,
      valor,
      modalidade: "Pix",
    })

    setComprovante({
      id: gerarIdSimulacao(),
      dataHora: new Date().toLocaleString("pt-BR"),
      destino,
      tipoChave,
      valor,
    })
    setChaveDestino("")
    setValorEnvio("")
    setDescricaoPix("")
  }

  function simularRecebimentoQrCode() {
    const valor = converterValor(valorCobrar)
    if (!Number.isFinite(valor) || valor <= 0 || !onReceberPix) return
    onReceberPix(valor, `Pix simulado via QR Code (${suaChavePix.trim() || "Chave Padrão"})`)
  }

  function enviarComprovanteWhats() {
    if (!comprovante) return

    const texto = [
      "COMPROVANTE DE SIMULAÇÃO PIX - VELTRIX BANK",
      `ID da simulação: ${comprovante.id}`,
      `Data/Hora: ${comprovante.dataHora}`,
      `Chave de destino: ${comprovante.destino}`,
      `Valor: ${formatarMoeda(comprovante.valor)}`,
      "Status: Simulação local; não liquidado via SPI/BCB.",
    ].join("\n")

    window.open(
      `https://wa.me/?text=${encodeURIComponent(texto)}`,
      "_blank",
      "noopener,noreferrer",
    )
  }

  async function copiarCodigo() {
    if (!navigator.clipboard?.writeText) {
      setStatusCopia("erro")
      return
    }

    try {
      await navigator.clipboard.writeText(codigoCopiaCola)
      setStatusCopia("copiado")
      window.setTimeout(() => setStatusCopia(""), 2500)
    } catch {
      setStatusCopia("erro")
    }
  }

  return (
    <div>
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
              DEMONSTRAÇÃO • SEM CONEXÃO COM SPI OU DICT
            </div>
            <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "4px" }}>
              Simulação Pix e geração de QR Code EMV
            </div>
          </div>
          <span className="badge badge-in">Ambiente demonstrativo</span>
        </div>
        <div
          style={{
            marginTop: "16px",
            paddingTop: "14px",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            fontSize: "13px",
          }}
        >
          QR Code gerado localmente para demonstração. Nenhum pagamento é liquidado.
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="section-title">
            <span>Simular envio Pix</span>
          </div>
          <form onSubmit={transferir}>
            <div className="form-row">
              <div className="form-group">
                <label>Tipo de chave</label>
                <select value={tipoChave} onChange={(event) => setTipoChave(event.target.value)}>
                  <option>CPF / CNPJ</option>
                  <option>E-mail / EVP</option>
                  <option>Celular (+55)</option>
                  <option>Chave Aleatória (UUID)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="250.00"
                  value={valorEnvio}
                  onChange={(event) => setValorEnvio(event.target.value)}
                  required
                />
              </div>
            </div>
            <div className="form-group">
              <label>Chave Pix de destino</label>
              <input
                type="text"
                placeholder="Ex: cliente@empresa.com.br"
                value={chaveDestino}
                onChange={(event) => setChaveDestino(event.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Identificador / descrição (opcional)</label>
              <input
                type="text"
                placeholder="Ex: Pagamento fornecedor"
                value={descricaoPix}
                onChange={(event) => setDescricaoPix(event.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              Confirmar simulação
            </button>
          </form>

          {comprovante && (
            <div
              style={{
                marginTop: "18px",
                padding: "14px",
                background: "#f0f9ff",
                border: "1px solid #bae6fd",
                borderRadius: "10px",
                fontSize: "12.5px",
              }}
            >
              <strong style={{ color: "var(--slate-dark)" }}>Comprovante de simulação</strong>
              <div style={{ margin: "6px 0", lineHeight: 1.6 }}>
                ID: <strong style={{ fontFamily: "monospace", fontSize: "11px" }}>{comprovante.id}</strong><br />
                Data/Hora: {comprovante.dataHora}<br />
                Destinatário ({comprovante.tipoChave}): <strong>{comprovante.destino}</strong><br />
                Valor: <strong>{formatarMoeda(comprovante.valor)}</strong><br />
                Status: Simulado localmente; sem liquidação via SPI/BCB.
              </div>
              <button
                type="button"
                className="btn btn-navy"
                style={{ width: "100%", marginTop: "6px" }}
                onClick={enviarComprovanteWhats}
              >
                Compartilhar comprovante no WhatsApp
              </button>
            </div>
          )}
        </div>

        <div className="card" style={{ textAlign: "center" }}>
          <div className="section-title">
            <span>Receber Pix (payload EMV de demonstração)</span>
          </div>

          <div className="form-group" style={{ textAlign: "left" }}>
            <label>Chave Pix recebedora</label>
            <input
              type="text"
              placeholder="Ex: seuemail@gmail.com ou +5571984765758"
              value={suaChavePix}
              onChange={(event) => setSuaChavePix(event.target.value)}
            />
          </div>

          <div className="form-row" style={{ textAlign: "left" }}>
            <div className="form-group">
              <label>Nome do beneficiário</label>
              <input
                type="text"
                value={nomeRecebedor}
                onChange={(event) => setNomeRecebedor(event.target.value)}
              />
            </div>
            <div className="form-group">
              <label>Valor a cobrar (R$)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={valorCobrar}
                onChange={(event) => setValorCobrar(event.target.value)}
              />
            </div>
          </div>

          <div
            style={{
              padding: "16px",
              background: "#ffffff",
              display: "inline-block",
              borderRadius: "12px",
              border: "1px solid var(--border-color, #e2e8f0)",
              margin: "14px 0",
              boxShadow: "0 2px 4px rgba(0,0,0,0.04)",
            }}
          >
            <QRCodeSVG
              value={codigoCopiaCola}
              size={180}
              level="M"
              title="QR Code Pix de demonstração"
            />
          </div>

          <div
            style={{
              padding: "8px 12px",
              background: "#f8fafc",
              border: "1px dashed #cbd5e1",
              borderRadius: "6px",
              fontFamily: "monospace",
              fontSize: "11px",
              wordBreak: "break-all",
              marginBottom: "12px",
            }}
          >
            {codigoCopiaCola}
          </div>

          <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
            <button
              type="button"
              className="btn btn-navy"
              style={{ flex: 1, padding: "8px 12px" }}
              onClick={copiarCodigo}
            >
              {statusCopia === "copiado"
                ? "✓ Código copiado!"
                : statusCopia === "erro"
                  ? "Falha ao copiar"
                  : "Copiar código Pix"}
            </button>

            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1, padding: "8px 12px" }}
              onClick={simularRecebimentoQrCode}
              disabled={!onReceberPix || !Number.isFinite(converterValor(valorCobrar)) || converterValor(valorCobrar) <= 0}
            >
              Simular recebimento
            </button>
          </div>
          {statusCopia === "erro" && (
            <div role="status" style={{ marginTop: "8px", color: "#b91c1c" }}>
              Não foi possível copiar. Verifique a permissão de área de transferência do navegador.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
