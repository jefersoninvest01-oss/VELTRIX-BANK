import { useState } from "react"

export default function ServicosSegurancaPanel({ dados, onDepositar, onOperacao, onAjustarLimite, formatarMoeda }) {
  const [valorDeposito, setValorDeposito] = useState("1500")
  const [operadora, setOperadora] = useState("Vivo")
  const [celular, setCelular] = useState("(71) 99999-9999")
  const [valorRecarga, setValorRecarga] = useState("30")
  const [cvvDinamico, setCvvDinamico] = useState("842")
  const [limiteNoturnoPix, setLimiteNoturnoPix] = useState(1000)
  const [token2FA, setToken2FA] = useState(true)
  const [novoLimiteCartao, setNovoLimiteCartao] = useState(dados.conta.limiteCredito)

  const gerarNovoCVV = () => setCvvDinamico(String(Math.floor(100 + Math.random() * 900)))

  return (
    <div>
      <div className="dashboard-grid">
        <div className="card">
          <div className="section-title">Depósito / Entrada em Conta & Recarga</div>
          <form onSubmit={(e) => { e.preventDefault(); onDepositar(valorDeposito, "Depósito TED / Pix Recebido"); setValorDeposito("") }} style={{ marginBottom: "18px" }}>
            <div className="form-group">
              <label>Valor para Creditar na Conta Corrente (R$)</label>
              <input type="number" step="0.01" value={valorDeposito} onChange={(e) => setValorDeposito(e.target.value)} required />
            </div>
            <button type="submit" className="btn btn-primary">Confirmar Entrada de Saldo</button>
          </form>

          <form onSubmit={(e) => { e.preventDefault(); onOperacao({ descricao: `Recarga ${operadora} - ${celular}`, valor: valorRecarga, modalidade: "Débito" }, "Recarga efetuada com sucesso!") }} style={{ borderTop: "1px solid var(--border-color)", paddingTop: "14px" }}>
            <div className="section-title">Recarga de Celular</div>
            <div className="form-row">
              <div className="form-group"><label>Operadora</label><select value={operadora} onChange={(e) => setOperadora(e.target.value)}><option>Vivo</option><option>Claro</option><option>TIM</option><option>Oi</option></select></div>
              <div className="form-group"><label>Número</label><input type="text" value={celular} onChange={(e) => setCelular(e.target.value)} required /></div>
            </div>
            <div className="form-group"><label>Valor da Recarga</label><select value={valorRecarga} onChange={(e) => setValorRecarga(e.target.value)}><option value="20">R$ 20,00</option><option value="30">R$ 30,00</option><option value="50">R$ 50,00</option><option value="100">R$ 100,00</option></select></div>
            <button type="submit" className="btn btn-navy" style={{ width: "100%" }}>Recarregar Agora</button>
          </form>
        </div>

        <div className="card">
          <div className="section-title">Cartão Virtual Online & Ajuste de Limite</div>
          <div className="bank-card" style={{ background: "linear-gradient(135deg, #0052cc 0%, #0f172a 100%)" }}>
            <div className="bank-card-top"><span>Cartão Virtual E-Commerce</span><strong>Mastercard Black</strong></div>
            <div className="bank-card-number">5412 7500 8841 9023</div>
            <div className="bank-card-bottom">
              <div><div style={{ opacity: 0.7, fontSize: "10px" }}>TITULAR</div><strong>{dados.conta.titular.toUpperCase()}</strong></div>
              <div><div style={{ opacity: 0.7, fontSize: "10px" }}>CVV DINÂMICO</div><strong>{cvvDinamico}</strong></div>
              <button type="button" className="btn btn-outline" onClick={gerarNovoCVV}>Novo CVV</button>
            </div>
          </div>

          <div className="form-group" style={{ marginTop: "14px" }}>
            <label>Ajustar Limite de Crédito: <strong>{formatarMoeda(Number(novoLimiteCartao))}</strong></label>
            <input type="range" min="2000" max="50000" step="500" value={novoLimiteCartao} onChange={(e) => setNovoLimiteCartao(e.target.value)} />
            <button type="button" className="btn btn-primary" style={{ marginTop: "8px" }} onClick={() => onAjustarLimite(Number(novoLimiteCartao))}>Salvar Novo Limite</button>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="section-title">Seguros Bancários Integrados</div>
          {[
            { nome: "Seguro Auto Total + Assistência 24h", valor: 149.90 },
            { nome: "Seguro Residencial & Bens Eletrônicos", valor: 49.90 },
            { nome: "Seguro Vida & Proteção Financeira", valor: 39.90 }
          ].map((seg) => (
            <div key={seg.nome} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", border: "1px solid var(--border-color)", borderRadius: "10px", marginBottom: "10px" }}>
              <div><strong>{seg.nome}</strong><div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Mensalidade: <strong>{formatarMoeda(seg.valor)}</strong></div></div>
              <button type="button" className="btn btn-navy" onClick={() => onOperacao({ descricao: `Apólice ${seg.nome}`, valor: seg.valor, modalidade: "Débito" }, `Seguro "${seg.nome}" contratado!`)}>Contratar</button>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="section-title">Segurança, Token 2FA & Limite Noturno BCB</div>
          <div className="form-group">
            <label>Limite Noturno Pix (20h às 06h - Norma Banco Central)</label>
            <input type="number" value={limiteNoturnoPix} onChange={(e) => setLimiteNoturnoPix(e.target.value)} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", background: "#f8fbff", borderRadius: "8px", border: "1px solid var(--border-color)", marginBottom: "12px" }}>
            <div><strong>Token de Autenticação 2FA (6 dígitos)</strong><div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Código ativo: <strong>739-104</strong></div></div>
            <button type="button" className={`btn ${token2FA ? "btn-primary" : "btn-navy"}`} style={{ width: "auto" }} onClick={() => setToken2FA(!token2FA)}>{token2FA ? "Ativo" : "Ativar"}</button>
          </div>
          <div style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
            Último acesso auditado: Salvador/BA • Navegador Web TLS 1.3 • Sessão Verificada
          </div>
        </div>
      </div>
    </div>
  )
}
