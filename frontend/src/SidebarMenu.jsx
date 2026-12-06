const ABAS = [ { id: "ia", label: "Veltrix AI (Assistente)" },
  { id: "auditoria", label: "Score & Certificação" },
    { id: "tesouraria", label: "Tesouraria & CFO (CNAB)" },
 { id: "broker", label: "Home Broker & TED" },
  { id: "visao-geral", label: "Visão Geral" },
  { id: "planejamento", label: "Orçamento & Planejamento" },
  { id: "cartoes", label: "Cartões Crédito & Débito" },
  { id: "fatura", label: "Fatura & Envio Digital" },
  { id: "pix", label: "Área Pix & QR Code" },
  { id: "boletos", label: "Boletos & Código de Barras" },
  { id: "financiamentos", label: "Financiamentos & Consórcios" },
  { id: "seguros", label: "Seguros & Saúde" },
  { id: "saas", label: "Câmbio, Investimentos & SaaS" },
  { id: "open-finance", label: "Open Finance & Caixinhas" },
  { id: "suporte", label: "Fale Conosco & Suporte" }
]

export default function SidebarMenu({ abaAtiva, setAbaAtiva, conta }) {
  return (
    <aside className="sidebar">
      <div>
        <div className="brand"><div className="brand-icon">V</div><div><h1>Veltrix Bank</h1><span>Core Banking & SaaS</span></div></div>
        <nav className="nav-menu" aria-label="Navegação principal">
          {ABAS.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`nav-btn ${abaAtiva === a.id ? "active" : ""}`}
              aria-current={abaAtiva === a.id ? "page" : undefined}
              onClick={() => setAbaAtiva(a.id)}
            >
              {a.label}
            </button>
          ))}
        </nav>
      </div>
      <div className="sidebar-footer">Agência {conta.agencia} • Conta {conta.numero}</div>
    </aside>
  )
}
