import { useState } from "react"
import { interpretarCodigoBoleto } from "./boletoUtils"
import { lerDocumentoLocalmente } from "./leitorDocumentos"

const BANCOS_FEBRABAN = {
  "001": "001 - Banco do Brasil S.A.",
  "033": "033 - Banco Santander Brasil S.A.",
  "104": "104 - Caixa Econômica Federal",
  "237": "237 - Banco Bradesco S.A.",
  "341": "341 - Itaú Unibanco S.A.",
  "260": "260 - Nu Pagamentos S.A. (Nubank)",
  "077": "077 - Banco Inter S.A.",
  "208": "208 - Banco BTG Pactual S.A.",
  "756": "756 - Sicoob (Banco Cooperativo)",
}

const LINHA_EXEMPLO_FEBRABAN = "34191.79001 01043.510047 91020.150008 8 16460000048590"

export default function BoletosPanel({ 
  boletosDDA = [], 
  onPagarCodigo, 
  formatarMoeda = (val) => Number(val || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
  saldo = 0,
}) {
  const [linha, setLinha] = useState("")
  const [leitura, setLeitura] = useState(null)
  const [erroLeitura, setErroLeitura] = useState("")
  const [statusOCR, setStatusOCR] = useState("")
  const [lendoArquivo, setLendoArquivo] = useState(false)
  const [textoReconhecido, setTextoReconhecido] = useState("")

  // Gerador de Boleto Registrado (CIP / NPC)
  const [pagadorNome, setPagadorNome] = useState("")
  const [valorEmissao, setValorEmissao] = useState("1250.00")
  const [boletoEmitido, setBoletoEmitido] = useState(null)

  function lerCodigoBarras(valorDigitado) {
    setLinha(valorDigitado)
    const resultado = interpretarCodigoBoleto(valorDigitado)
    if (!resultado) {
      setLeitura(null)
      setErroLeitura("")
      return
    }

    if (resultado.tipo === "Boleto bancário (FEBRABAN)") {
      const codigoBanco = resultado.codigoLimpo.slice(0, 3)
      resultado.banco = BANCOS_FEBRABAN[codigoBanco] || `${codigoBanco} - Instituição não identificada`
    }
    setLeitura(resultado)
    setErroLeitura("")
  }

  async function lerArquivoBoleto(evento) {
    const arquivo = evento.target.files?.[0]
    evento.target.value = ""
    if (!arquivo) return

    setLendoArquivo(true)
    setErroLeitura("")
    setStatusOCR("Lendo o documento localmente no navegador...")
    setTextoReconhecido("")
    try {
      const texto = await lerDocumentoLocalmente(arquivo, (progresso) => {
        setStatusOCR(`Reconhecendo texto localmente: ${progresso}%`)
      })
      setTextoReconhecido(texto)

      const candidato = [...texto.matchAll(/\d[\d\s.-]{42,70}\d/g)]
        .map((correspondencia) => correspondencia[0])
        .find((trecho) => [44, 47, 48].includes(trecho.replace(/\D/g, "").length))

      if (!candidato) {
        setStatusOCR("Leitura concluída, mas não encontrei um código. Confira o texto e digite a linha digitável.")
        return
      }

      lerCodigoBarras(candidato)
      const resultado = interpretarCodigoBoleto(candidato)
      if (!resultado) {
        setStatusOCR("Não consegui identificar uma linha FEBRABAN. Revise o texto reconhecido.")
      } else if (!resultado.valido) {
        setStatusOCR("Os dígitos verificadores não conferem. Revise a imagem e não prossiga com este código.")
      } else if (resultado.requerConsulta) {
        setStatusOCR("Código lido. Esta arrecadação não informa o valor; confira a guia original.")
      } else {
        setStatusOCR("Código validado matematicamente. Confira beneficiário, vencimento e valor.")
      }
    } catch (error) {
      setErroLeitura(error instanceof Error ? error.message : "Não foi possível ler o arquivo.")
      setStatusOCR("")
    } finally {
      setLendoArquivo(false)
    }
  }

  function confirmarPagamentoBoleto(e) {
    e.preventDefault()
    if (!leitura?.valido || leitura.valor <= 0 || leitura.requerConsulta) return
    if (Number(saldo) < leitura.valor) {
      setErroLeitura("Saldo insuficiente para concluir esta simulação de pagamento.")
      return
    }
    if (!onPagarCodigo) {
      setErroLeitura("A ação de pagamento demonstrativo não está disponível.")
      return
    }
    onPagarCodigo({
      descricao: `Boleto simulado • ${leitura.banco}`,
      valor: leitura.valor,
      modalidade: "Boleto",
    })
    setErroLeitura("")
    setStatusOCR("Pagamento demonstrativo processado localmente; nenhum boleto foi liquidado em uma câmara bancária.")
    setLinha("")
    setLeitura(null)
  }

  function gerarBoletoRegistrado(e) {
    e.preventDefault()
    const val = parseFloat(String(valorEmissao).replace(",", "."))
    if (isNaN(val) || val <= 0) return

    const nossoNumero = Math.floor(10000000 + Math.random() * 90000000)
    const centavosPad = String(Math.round(val * 100)).padStart(10, "0")
    const linhaGerada = `77790.00119 02000.${nossoNumero.toString().slice(0, 5)}4 ${nossoNumero.toString().slice(5)}00.100009 1 1655${centavosPad}`

    setBoletoEmitido({
      nossoNumero: `009/${nossoNumero}-7`,
      pagador: pagadorNome.trim() || "Cliente Corporativo Veltrix",
      valor: val,
      linhaDigitavel: linhaGerada,
      protocoloCIP: `NPC-${Date.now().toString().slice(-9)}`,
    })
  }

  // Prevenção contra crash se algum item vier sem valor
  const totalDdaAberto = boletosDDA
    .filter((b) => b.status === "Em aberto")
    .reduce((acc, b) => acc + (Number(b.valor) || 0), 0)

  return (
    <div>
      {/* CABEÇALHO REGULATÓRIO CIP / FEBRABAN */}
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
              AMBIENTE DEMONSTRATIVO • SEM CONEXÃO COM CIP / STR
            </div>
            <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "4px" }}>
              Leitor de Boletos & Simulação de Pagamentos
            </div>
          </div>
          <span className="badge badge-in">Simulação local</span>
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
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Câmara de Liquidação</span>
            <strong>Processamento local no navegador</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Total DDA em Aberto</span>
            <strong style={{ color: "#fda4af" }}>{formatarMoeda(totalDdaAberto)}</strong>
          </div>
          <div>
            <span style={{ color: "#94a3b8", display: "block", fontSize: "11.5px" }}>Janela de Compensação</span>
            <strong style={{ color: "#6ee7b7" }}>Nenhuma liquidação bancária real</strong>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* COLUNA 1: LEITOR FEBRABAN + EMISSOR */}
        <div className="card">
          <div className="section-title">
            <span>Leitor de Código de Barras (Padrão Febraban)</span>
            <button
              type="button"
              className="btn btn-navy"
              style={{ padding: "6px 12px", fontSize: "12px" }}
              onClick={() => lerCodigoBarras(LINHA_EXEMPLO_FEBRABAN)}
            >
              Simular Leitura (47 dígitos)
            </button>
          </div>

          <form onSubmit={confirmarPagamentoBoleto}>
            <div className="form-group">
              <label htmlFor="linha-boleto">Linha digitável (47/48 dígitos) ou código de barras (44 dígitos)</label>
              <input
                id="linha-boleto"
                type="text"
                placeholder="Ex: 34191.79001 01043.510047 91020.150008 8 16460000048590"
                value={linha}
                onChange={(e) => lerCodigoBarras(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="arquivo-boleto">Ler boleto de arquivo (PDF ou imagem, até 15 MB)</label>
              <input
                id="arquivo-boleto"
                type="file"
                accept="application/pdf,image/*"
                onChange={lerArquivoBoleto}
                disabled={lendoArquivo}
              />
              <small>O arquivo é processado neste navegador e não é enviado. Confira os dados reconhecidos antes de continuar.</small>
            </div>

            {(statusOCR || erroLeitura) && (
              <p role="status" aria-live="polite" className={erroLeitura ? "alert alert-error" : "alert"}>
                {erroLeitura || statusOCR}
              </p>
            )}
            {textoReconhecido && (
              <details style={{ marginBottom: "14px" }}>
                <summary>Conferir texto reconhecido</summary>
                <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", marginTop: "8px" }}>
                  {textoReconhecido}
                </pre>
              </details>
            )}

            {leitura && (
              <div className={leitura.valido ? "alert alert-success" : "alert alert-error"} style={{ marginBottom: "14px" }}>
                <strong>
                  {leitura.valido
                    ? "Código reconhecido — confira os dados:"
                    : leitura.validacaoPossivel === false
                      ? "Não foi possível validar este código de arrecadação:"
                      : "Dígitos verificadores inválidos:"}
                </strong><br />
                Modalidade: {leitura.tipo}<br />
                Instituição identificada: <strong>{leitura.banco}</strong><br />
                Vencimento lido: <strong>{leitura.vencimento}</strong> • Dígito verificador: <strong>{leitura.dvGeral}</strong><br />
                Valor: <strong style={{ fontSize: "16px" }}>
                  {leitura.valor === null ? "Não informado no código; consulte a guia original" : formatarMoeda(leitura.valor)}
                </strong>
                <br />Validação: {leitura.valido ? "aprovada matematicamente" : "não aprovada — use a linha digitável e confira a guia"}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={!leitura?.valido || !leitura.valor || leitura.requerConsulta || lendoArquivo}
            >
              Simular pagamento do boleto
            </button>
            <small style={{ display: "block", marginTop: "8px" }}>Simulação local: não há liquidação CIP/BCB.</small>
          </form>

          <hr style={{ border: 0, borderTop: "1px solid var(--border-color)", margin: "20px 0" }} />

          <div className="section-title">
            <span>Emitir Boleto de Cobrança Registrado</span>
          </div>
          <form onSubmit={gerarBoletoRegistrado}>
            <div className="form-row">
              <div className="form-group">
                <label>Pagador / Sacado</label>
                <input
                  type="text"
                  placeholder="Nome ou Razão Social"
                  value={pagadorNome}
                  onChange={(e) => setPagadorNome(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>Valor Nominal (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={valorEmissao}
                  onChange={(e) => setValorEmissao(e.target.value)}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn btn-navy" style={{ width: "100%" }}>
              Registrar Boleto na CIP
            </button>
          </form>

          {boletoEmitido && (
            <div
              style={{
                marginTop: "14px",
                padding: "12px",
                borderRadius: "10px",
                background: "#f8fbff",
                border: "1px solid var(--border-color)",
                fontSize: "12.5px",
              }}
            >
              <strong>Boleto Registrado • Protocolo {boletoEmitido.protocoloCIP}</strong><br />
              Nosso Número: <strong>{boletoEmitido.nossoNumero}</strong> • Valor: <strong>{formatarMoeda(boletoEmitido.valor)}</strong>
              <div
                style={{
                  marginTop: "8px",
                  padding: "8px",
                  background: "#ffffff",
                  border: "1px dashed #94a3b8",
                  borderRadius: "6px",
                  fontFamily: "monospace",
                  fontSize: "11.5px",
                  wordBreak: "break-all",
                }}
              >
                {boletoEmitido.linhaDigitavel}
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ marginTop: "8px", padding: "8px 12px", fontSize: "12.5px" }}
                onClick={() => {
                  if (onPagarCodigo) {
                    onPagarCodigo({
                      descricao: `Liquidação CIP • Boleto Registrado`,
                      valor: boletoEmitido.valor,
                      modalidade: "Boleto",
                    })
                  }
                  setBoletoEmitido(null)
                  setPagadorNome("")
                }}
              >
                Simular Pagamento deste Boleto
              </button>
            </div>
          )}
        </div>

        {/* COLUNA 2: DDA (DÉBITO DIRETO AUTORIZADO) */}
        <div className="card">
          <div className="section-title">
            <span>Boletos Recebidos no seu CPF/CNPJ (DDA)</span>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{boletosDDA.length} títulos</span>
          </div>

          {boletosDDA.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>Nenhum boleto pendente no DDA.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {boletosDDA.map((bol, indice) => (
                <div
                  key={bol.id || bol.linhaDigitavel || `${bol.beneficiario || bol.cedente || "boleto"}-${bol.vencimento || indice}`}
                  style={{
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid var(--border-color)",
                    background: "#ffffff",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "8px"
                  }}
                >
                  <div>
                    <strong style={{ fontSize: "13.5px" }}>{bol.cedente || bol.beneficiario || "Cedente não informado"}</strong>
                    <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                      Vencimento: {bol.vencimento} • Valor: <strong style={{ color: "var(--slate-dark)" }}>{formatarMoeda(bol.valor)}</strong>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-navy"
                    style={{ padding: "6px 12px", fontSize: "12px" }}
                    onClick={() => lerCodigoBarras(bol.linhaDigitavel || "")}
                  >
                    Carregar no Leitor
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}