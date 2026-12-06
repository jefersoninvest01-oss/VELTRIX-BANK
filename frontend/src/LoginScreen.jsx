import { useState } from "react"

export default function LoginScreen({ onEntrar }) {
  const [cpf, setCpf] = useState("048.912.340-72")
  const [senha, setSenha] = useState("••••••••")
  const [token, setToken] = useState("739104")

  function autenticar(e) {
    e.preventDefault()
    if (!cpf || !senha || token.length < 4) return
    onEntrar()
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #0052cc 100%)", padding: "20px" }}>
      <div className="card" style={{ width: "100%", maxWidth: "410px", padding: "32px" }}>
        <div className="brand" style={{ marginBottom: "20px" }}>
          <div className="brand-icon">V</div>
          <div>
            <h1 style={{ color: "var(--slate-dark)" }}>Veltrix Bank</h1>
            <span style={{ color: "var(--royal-vibrant)" }}>Internet Banking Institucional</span>
          </div>
        </div>

        <form onSubmit={autenticar}>
          <div className="form-group">
            <label htmlFor="login-username">CPF ou Conta Corporativa</label>
            <input id="login-username" name="username" type="text" autoComplete="username" value={cpf} onChange={(e) => setCpf(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="login-password">Senha de Acesso (8 dígitos)</label>
            <input id="login-password" name="password" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="login-token">Token de Segurança 2FA (Dispositivo Verificado)</label>
            <input id="login-token" name="token" type="text" autoComplete="one-time-code" inputMode="numeric" value={token} onChange={(e) => setToken(e.target.value)} maxLength={6} required />
          </div>
          <button type="submit" className="btn btn-primary" style={{ marginTop: "8px" }}>
            Acessar Conta Segura
          </button>
        </form>

        <div style={{ marginTop: "18px", fontSize: "11px", color: "var(--text-muted)", textAlign: "center" }}>
          Ambiente Criptografado TLS 1.3 • Autenticação Multifator BCB
        </div>
      </div>
    </div>
  )
}
