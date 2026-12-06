import { useState } from "react"

const WEB3FORMS_KEY = "47b2d5b5-74e0-4f42-8499-b7408c00efed"
const WHATSAPP_URL = "https://wa.me/5571984765758"

export default function SuportePanel({ dados, onNotificar }) {
  const [assunto, setAssunto] = useState("Financiamento de Veículos / Imóveis")
  const [nomeCliente, setNomeCliente] = useState(dados.conta.titular)
  const [contatoCliente, setContatoCliente] = useState("")
  const [mensagem, setMensagem] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [result, setResult] = useState("")

  const [protocolo] = useState(() => `PRT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`)

  function abrirWhatsAppSuporte() {
    const texto = mensagem.trim()
      ? `Olá! Preciso de atendimento sobre ${assunto}.\nProtocolo: ${protocolo}\nNome: ${nomeCliente}\n\nMensagem: ${mensagem.trim()}`
      : `Olá! Gostaria de saber mais sobre os serviços do Veltrix Bank.\nProtocolo: ${protocolo}`
    const url = new URL(WHATSAPP_URL)
    url.searchParams.set("text", texto)
    window.open(url.toString(), "_blank", "noopener,noreferrer")
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    setEnviando(true)
    setResult("")

    try {
      const formData = new FormData(event.target)
      formData.append("access_key", WEB3FORMS_KEY)
      formData.set("subject", `Atendimento Veltrix Bank | ${assunto} | ${protocolo}`)
      formData.set(
        "message",
        [
          `Protocolo: ${protocolo}`,
          `Departamento: ${assunto}`,
          `Nome: ${nomeCliente}`,
          `Contato para retorno: ${contatoCliente}`,
          "",
          "Descrição da solicitação:",
          mensagem.trim(),
        ].join("\n"),
      )

      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: formData,
      })

      const data = await response.json()

      if (data.success) {
        setResult("Solicitação aceita pelo Web3Forms. Confira o e-mail de destino configurado e a pasta de spam.")
        if (onNotificar) {
          onNotificar("success", `Chamado ${protocolo} aceito pelo Web3Forms. A entrega depende da configuração da conta.`)
        }
        setMensagem("")
      } else {
        setResult("Erro ao enviar chamado.")
        if (onNotificar) {
          onNotificar("error", data.message || "Não foi possível enviar o chamado agora.")
        }
      }
    } catch {
      setResult("Falha de conexão ao enviar e-mail.")
      if (onNotificar) {
        onNotificar("error", "Falha de conexão ao enviar e-mail.")
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="dashboard-grid">
      <div className="card">
        <div className="section-title">Fale Conosco & Central de Atendimento SAC</div>
        <form onSubmit={onSubmit}>
          <input type="hidden" name="protocolo" value={protocolo} />

          <div className="form-row">
            <div className="form-group">
              <label>Seu Nome Completo</label>
              <input
                type="text"
                name="name"
                value={nomeCliente}
                onChange={(e) => setNomeCliente(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Seu E-mail ou Telefone</label>
              <input
                type="text"
                name="email"
                placeholder="Ex: cliente@email.com"
                value={contatoCliente}
                onChange={(e) => setContatoCliente(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Departamento / Assunto</label>
            <select
              name="departamento"
              value={assunto}
              onChange={(e) => setAssunto(e.target.value)}
            >
              <option>Financiamento de Veículos / Imóveis</option>
              <option>Consórcios & Lances</option>
              <option>Cartões de Crédito & Débito</option>
              <option>Pix, Boletos & Contestações</option>
              <option>Ouvidoria Institucional</option>
            </select>
          </div>

          <div className="form-group">
            <label>Descrição da Solicitação</label>
            <textarea
              name="message"
              rows="4"
              placeholder="Descreva como nossa equipe pode ajudar..."
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? "Registrando Protocolo..." : "Enviar Chamado para E-mail do Suporte"}
          </button>

          {result && (
            <p style={{ marginTop: "10px", fontWeight: 600, color: "#059669" }}>
              {result}
            </p>
          )}
        </form>
      </div>

      <div className="card">
        <div className="section-title">Atendimento por WhatsApp e e-mail</div>
        <div className="alert alert-success">
          <strong>Contato demonstrativo do responsável pelo projeto:</strong><br />
          WhatsApp: <strong>+55 (71) 98476-5758</strong><br />
          E-mail de suporte configurado: <strong>jefersonr8w@gmail.com</strong><br />
          Protocolo da Sessão: <strong>{protocolo}</strong>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ marginBottom: "14px", background: "#059669" }}
          onClick={abrirWhatsAppSuporte}
        >
          Abrir conversa no WhatsApp
        </button>

        <div
          style={{
            fontSize: "12.5px",
            color: "var(--text-muted)",
            lineHeight: 1.6,
            padding: "12px",
            background: "#f8fbff",
            borderRadius: "8px",
            border: "1px solid var(--border-color)",
          }}
        >
          O botão abre o WhatsApp com uma mensagem pronta; você revisa e envia manualmente. O formulário encaminha os dados à conta Web3Forms associada à chave configurada no site.
        </div>
      </div>
    </div>
  )
}
