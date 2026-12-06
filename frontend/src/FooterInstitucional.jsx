export default function FooterInstitucional() {
  function restaurarDemo() {
    localStorage.removeItem("veltrix_db")
    window.location.reload()
  }

  return (
    <footer style={{ marginTop: "36px", padding: "24px", background: "#1e293b", color: "#cbd5e1", borderRadius: "14px", fontSize: "12px", lineHeight: 1.7 }}>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "20px", borderBottom: "1px solid rgba(255,255,255,0.12)", paddingBottom: "16px", marginBottom: "16px" }}>
        <div>
          <strong style={{ color: "#ffffff", fontSize: "14px" }}>VELTRIX BANK S.A. — INSTITUIÇÃO FINANCEIRA & SAAS</strong>
          <div>CNPJ: 48.912.340/0001-72 • Banco Múltiplo • Autorizado pelo Banco Central</div>
          <div>Sede Corporativa: Av. Tancredo Neves, Salvador - BA • CEP 41820-021</div>
        </div>
        <div>
          <strong style={{ color: "#7dd3fc" }}>CANAIS DE ATENDIMENTO & OUVIDORIA</strong>
          <div>Central WhatsApp 24h: +55 (71) 98476-5758</div>
          <div>Suporte & SAC Digital: jefersonr8w@gmail.com • Ouvidoria: 0800 770 8476</div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", color: "#94a3b8", fontSize: "11px" }}>
        <span>Ambiente Protegido por Criptografia TLS 1.3 • Certificação PCI-DSS Level 1 • Open Finance Brasil</span>
        <button type="button" onClick={restaurarDemo} style={{ background: "rgba(255,255,255,0.1)", color: "#7dd3fc", border: "1px solid rgba(125,211,252,0.3)", padding: "4px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "11px" }}>
          Restaurar Saldo Inicial Demo
        </button>
      </div>
    </footer>
  )
}
