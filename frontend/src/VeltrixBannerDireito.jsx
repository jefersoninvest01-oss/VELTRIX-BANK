export default function VeltrixBannerDireito() {
  return (
    <aside
      className="veltrix-brand-banner"
      style={{
        width: "220px",
        flexShrink: 0,
        marginLeft: "auto",
        background:
          "radial-gradient(circle at 50% 18%, rgba(56, 189, 248, 0.24) 0%, rgba(10, 37, 88, 0.92) 45%, #050914 100%)",
        borderLeft: "2px solid rgba(56, 189, 248, 0.75)",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "24px 12px",
        position: "sticky",
        top: 0,
        height: "100vh",
        overflow: "hidden",
        userSelect: "none",
        boxShadow:
          "-12px 0 42px rgba(0, 102, 255, 0.42), inset 1px 0 18px rgba(125, 211, 252, 0.25)",
      }}
    >
      {/* TOPO: EMBLEMA LUMINOSO + SELO PRIVATE BANKING */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "8px",
          zIndex: 2,
        }}
      >
        <div
          style={{
            width: "44px",
            height: "44px",
            borderRadius: "12px",
            background: "linear-gradient(135deg, #ffffff 0%, #7dd3fc 50%, #0284c7 100%)",
            color: "#050914",
            fontWeight: 900,
            fontSize: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 0 22px rgba(56, 189, 248, 0.95), 0 0 40px rgba(0, 102, 255, 0.6)",
          }}
        >
          V
        </div>

        <div
          style={{
            fontSize: "10px",
            fontWeight: 700,
            letterSpacing: "1.6px",
            color: "#7dd3fc",
            textAlign: "center",
            textTransform: "uppercase",
          }}
        >
          PRIVATE BANKING
        </div>
      </div>

      {/* CENTRO: LETREIRO VERTICAL GIGANTE ILUMINADO */}
      <div
        style={{
          writingMode: "vertical-rl",
          transform: "rotate(180deg)",
          fontSize: "106px",
          fontWeight: 900,
          letterSpacing: "10px",
          lineHeight: 1,
          color: "#f8fafc",
          textShadow:
            "0 0 14px rgba(255, 255, 255, 0.85), 0 0 28px #38bdf8, 0 0 56px #0066ff, 0 0 90px #0ea5e9",
          zIndex: 2,
        }}
      >
        VELTRIX
      </div>

      {/* BASE: STATUS INSTITUCIONAL BACEN / SPI / B3 */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "8px",
          zIndex: 2,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "5px 12px",
            borderRadius: "20px",
            background: "rgba(15, 23, 42, 0.75)",
            border: "1px solid rgba(56, 189, 248, 0.45)",
            boxShadow: "0 0 14px rgba(56, 189, 248, 0.3)",
          }}
        >
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: "#34d399",
              boxShadow: "0 0 10px #34d399",
            }}
          />
          <span style={{ fontSize: "9.5px", fontWeight: 700, color: "#e0f2fe", letterSpacing: "1px" }}>
            BCB • SPI • B3
          </span>
        </div>

        <div style={{ fontSize: "9px", color: "#93c5fd", letterSpacing: "1.2px", fontWeight: 600 }}>
          ISPB 77700001
        </div>
      </div>
    </aside>
  )
}
