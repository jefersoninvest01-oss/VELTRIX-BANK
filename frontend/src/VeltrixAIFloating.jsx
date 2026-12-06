import { useState } from "react"
import VeltrixAIPanel from "./VeltrixAIPanel"

export default function VeltrixAIFloating({ dados, acoes, setAbaAtiva, formatarMoeda }) {
  const [aberto, setAberto] = useState(false)

  return (
    <>
      {aberto && (
        <div
          style={{
            position: "fixed",
            bottom: "88px",
            right: "24px",
            width: "420px",
            maxWidth: "calc(100vw - 32px)",
            zIndex: 9999,
            boxShadow: "0 20px 50px rgba(15, 23, 42, 0.35)",
            borderRadius: "16px"
          }}
        >
          <VeltrixAIPanel dados={dados} acoes={acoes} setAbaAtiva={setAbaAtiva} formatarMoeda={formatarMoeda} />
        </div>
      )}

      <button
        type="button"
        onClick={() => setAberto(!aberto)}
        style={{
          position: "fixed",
          bottom: "24px",
          right: "24px",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          gap: "10px",
          background: "linear-gradient(135deg, #0066ff 0%, #0f172a 100%)",
          color: "#ffffff",
          border: "2px solid #7dd3fc",
          borderRadius: "99px",
          padding: "12px 20px",
          fontSize: "13.5px",
          fontWeight: 600,
          cursor: "pointer",
          boxShadow: "0 10px 25px rgba(0, 102, 255, 0.45)"
        }}
      >
        <span style={{ fontSize: "16px" }}>✦</span>
        <span>{aberto ? "Fechar Veltrix AI" : "Veltrix AI"}</span>
      </button>
    </>
  )
}
