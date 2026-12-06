import { useState } from "react"
import { useVeltrixBank } from "./useVeltrixBank"
import VeltrixBannerDireito from "./VeltrixBannerDireito"
import SidebarMenu from "./SidebarMenu"
import LoginScreen from "./LoginScreen"
import TesourariaCfoPanel from "./TesourariaCfoPanel"
import HomeBrokerTedPanel from "./HomeBrokerTedPanel"
import AuditoriaScorePanel from "./AuditoriaScorePanel"
import VeltrixAIPanel from "./VeltrixAIPanel"
import ServicosSegurancaPanel from "./ServicosSegurancaPanel"
import CreditoConsorciosPanel from "./CreditoConsorciosPanel"
import OpenFinanceCaixinhasPanel from "./OpenFinanceCaixinhasPanel"
import MotoresSaaSPanel from "./MotoresSaaSPanel"
import BoletosPanel from "./BoletosPanel"
import CartoesPanel from "./CartoesPanel"
import PixQrPanel from "./PixQrPanel"
import FaturaEnvioPanel from "./FaturaEnvioPanel"
import ExtratoPanel from "./ExtratoPanel"
import SuportePanel from "./SuportePanel"
import PlanejamentoPanel from "./PlanejamentoPanel"
import SegurosPanel from "./SegurosPanel"
import { enviarEmailDemonstrativo } from "./emailService"

export default function App() {
  const [autenticado, setAutenticado] = useState(true)
  const bank = useVeltrixBank()
  const {
    dados,
    aviso,
    setAviso,
    recibosEmailPendentes,
    removerReciboEmailPendente,
    processarTransacao,
    depositarSaldo,
    ajustarLimite,
    processarLoteCNAB,
    contratarConsorcio,
    movimentarCaixinha,
    criarCaixinha,
    alternarOpenFinance,
    pagarDDA,
    importarFatura,
    pagarFatura,
    cadastrarCartao,
    alternarBloqueio,
  } = bank

  const [abaAtiva, setAbaAtiva] = useState("financiamentos")
  const [ocultarValores, setOcultarValores] = useState(false)
  const [emailRecibo, setEmailRecibo] = useState("")
  const [consentimentosRecibos, setConsentimentosRecibos] = useState({})
  const [enviosRecibos, setEnviosRecibos] = useState({})

  const fmt = (v) => {
    if (v === undefined || v === null) return "R$ 0,00"
    return ocultarValores
      ? "R$ •••••"
      : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
  }

  const disp = (dados?.conta?.limiteCredito || 0) - (dados?.conta?.faturaAtual || 0)

  function registrarPropostaComEmail(mensagemProposta) {
    if (setAviso) {
      setAviso({ tipo: "success", texto: `${mensagemProposta} Comprovante registrado com sucesso!` })
    }
  }

  async function enviarReciboPorEmail(recibo) {
    const destino = emailRecibo.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destino)) {
      return setAviso({ tipo: "error", texto: "Informe um e-mail de teste válido para enviar o comprovante." })
    }
    if (!consentimentosRecibos[recibo.id]) {
      return setAviso({ tipo: "error", texto: "Autorize o envio deste comprovante demonstrativo antes de continuar." })
    }

    setEnviosRecibos((anteriores) => ({ ...anteriores, [recibo.id]: true }))
    try {
      const resultado = await enviarEmailDemonstrativo({
        emailDestino: destino,
        mensagem: recibo.conteudo,
        tipo: "comprovante-operacao",
      })
      removerReciboEmailPendente(recibo.id)
      setConsentimentosRecibos((anteriores) => {
        const atualizado = { ...anteriores }
        delete atualizado[recibo.id]
        return atualizado
      })
      setAviso({
        tipo: "success",
        texto: `O provedor aceitou o envio demonstrativo (${resultado.id}). Confira a caixa de entrada e spam.`,
      })
    } catch (erro) {
      setAviso({
        tipo: "error",
        texto: erro instanceof Error ? erro.message : "Não foi possível enviar o comprovante demonstrativo.",
      })
    } finally {
      setEnviosRecibos((anteriores) => ({ ...anteriores, [recibo.id]: false }))
    }
  }

  if (!autenticado) return <LoginScreen onEntrar={() => setAutenticado(true)} />

  return (
    <div className="app-layout" style={{ display: "flex", minHeight: "100vh" }}>
      <SidebarMenu abaAtiva={abaAtiva} setAbaAtiva={setAbaAtiva} conta={dados?.conta} />

      <main className="main-content">
        <header className="topbar" style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
          <div>
            <h2>Olá, {dados?.conta?.titular || "Cliente"}</h2>
            <p>Ambiente demonstrativo • transações simuladas localmente</p>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button" className="privacy-btn" onClick={() => setOcultarValores(!ocultarValores)}>
              {ocultarValores ? "Mostrar Valores" : "Ocultar Valores"}
            </button>
            <button
              type="button"
              className="privacy-btn"
              style={{
                background: "#e11d48",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                padding: "6px 12px",
                cursor: "pointer",
              }}
              onClick={() => setAutenticado(false)}
            >
              Sair
            </button>
          </div>
        </header>

        {aviso?.texto && (
          <div
            style={{
              padding: "12px",
              marginBottom: "16px",
              borderRadius: "6px",
              background: aviso.tipo === "error" ? "#fee2e2" : "#dcfce7",
              color: aviso.tipo === "error" ? "#991b1b" : "#166534",
            }}
          >
            {aviso.texto}
          </div>
        )}

        {recibosEmailPendentes.length > 0 && (
          <section className="card" aria-labelledby="recibos-email-title" style={{ marginBottom: "20px" }}>
            <h3 id="recibos-email-title" style={{ marginBottom: "6px" }}>Comprovantes demonstrativos pendentes</h3>
            <p style={{ margin: "0 0 12px", color: "#475569", fontSize: "12px", lineHeight: 1.5 }}>
              Após uma movimentação simulada, você pode enviar um resumo manualmente. O e-mail fica apenas nesta sessão e o backend só aceita destinatários de teste autorizados.
            </p>
            <label style={{ display: "grid", gap: "5px", maxWidth: "420px", marginBottom: "14px", fontSize: "12px", fontWeight: 600 }}>
              E-mail de teste
              <input
                type="email"
                autoComplete="email"
                value={emailRecibo}
                onChange={(evento) => setEmailRecibo(evento.target.value)}
                placeholder="seu-email-de-teste@example.com"
              />
            </label>
            <div style={{ display: "grid", gap: "12px" }}>
              {recibosEmailPendentes.map((recibo) => (
                <article key={recibo.id} style={{ padding: "12px", border: "1px solid #dbe3ee", borderRadius: "8px" }}>
                  <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontFamily: "inherit", fontSize: "12px", lineHeight: 1.5 }}>
                    {recibo.conteudo}
                  </pre>
                  <label style={{ display: "flex", alignItems: "flex-start", gap: "8px", margin: "10px 0", fontSize: "12px", lineHeight: 1.5 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(consentimentosRecibos[recibo.id])}
                      disabled={Boolean(enviosRecibos[recibo.id])}
                      onChange={(evento) =>
                        setConsentimentosRecibos((anteriores) => ({
                          ...anteriores,
                          [recibo.id]: evento.target.checked,
                        }))
                      }
                    />
                    Autorizo enviar este resumo demonstrativo ao e-mail informado via Resend. O provedor processará o conteúdo para entrega.
                  </label>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={!consentimentosRecibos[recibo.id] || Boolean(enviosRecibos[recibo.id])}
                      onClick={() => enviarReciboPorEmail(recibo)}
                      style={{ width: "auto", padding: "8px 12px" }}
                    >
                      {enviosRecibos[recibo.id] ? "Enviando..." : "Enviar comprovante demonstrativo"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-navy"
                      disabled={Boolean(enviosRecibos[recibo.id])}
                      onClick={() => {
                        removerReciboEmailPendente(recibo.id)
                        setConsentimentosRecibos((anteriores) => {
                          const atualizado = { ...anteriores }
                          delete atualizado[recibo.id]
                          return atualizado
                        })
                      }}
                      style={{ width: "auto", padding: "8px 12px" }}
                    >
                      Descartar
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section
          className="kpi-grid"
        >
          <div className="card" style={{ padding: "16px", background: "#fff", borderRadius: "8px" }}>
            <div className="kpi-label">Saldo em Conta</div>
            <div className="kpi-value" style={{ fontSize: "22px", fontWeight: "bold", color: "#10b981" }}>
              {fmt(dados?.conta?.saldo || 0)}
            </div>
          </div>
          <div className="card" style={{ padding: "16px", background: "#fff", borderRadius: "8px" }}>
            <div className="kpi-label">Fatura Atual</div>
            <div className="kpi-value" style={{ fontSize: "22px", fontWeight: "bold" }}>
              {fmt(dados?.conta?.faturaAtual || 0)}
            </div>
          </div>
          <div className="card" style={{ padding: "16px", background: "#fff", borderRadius: "8px" }}>
            <div className="kpi-label">Limite Disponível</div>
            <div className="kpi-value" style={{ fontSize: "22px", fontWeight: "bold" }}>
              {fmt(disp)}
            </div>
          </div>
        </section>

        {/* CONTROLE DE ABAS ATIVAS */}
               {abaAtiva === "auditoria" && (
          <AuditoriaScorePanel
            dados={dados}
            onAjustarLimite={ajustarLimite}
            formatarMoeda={fmt}
            onNotificar={(t, m) => setAviso({ tipo: t, texto: m })}
          />
        )}
        {abaAtiva === "visao-geral" && (
          <ExtratoPanel
            dados={dados}
            onDepositar={depositarSaldo}
            setAbaAtiva={setAbaAtiva}
            formatarMoeda={fmt}
          />
        )}

        {abaAtiva === "planejamento" && (
          <PlanejamentoPanel
            dados={dados}
            acoes={bank}
            formatarMoeda={fmt}
          />
        )}

        {abaAtiva === "financiamentos" && (
          <CreditoConsorciosPanel
            dados={dados}
            onContratarConsorcio={(c) => {
              return contratarConsorcio ? contratarConsorcio(c) : false
            }}
            onSimularEmprestimo={bank.registrarEmprestimoSimulado}
            onEnviarProposta={registrarPropostaComEmail}
            formatarMoeda={fmt}
          />
        )}

        {abaAtiva === "seguros" && <SegurosPanel formatarMoeda={fmt} />}

        {abaAtiva === "fatura" && (
          <FaturaEnvioPanel
            dados={dados}
            onImportarFatura={importarFatura}
            onPagarFatura={pagarFatura}
            formatarMoeda={fmt}
            onNotificar={(t, m) => setAviso({ tipo: t, texto: m })}
          />
        )}

        {abaAtiva === "cartoes" && (
          <CartoesPanel
            dados={dados}
            onCadastrarCartao={cadastrarCartao}
            onAlternarBloqueio={alternarBloqueio}
            onResgatarCashback={depositarSaldo}
            onSimularCompraCartao={processarTransacao}
            formatarMoeda={fmt}
          />
        )}

        {abaAtiva === "pix" && (
          <PixQrPanel
            onEnviarPix={processarTransacao}
            onReceberPix={depositarSaldo}
            formatarMoeda={fmt}
          />
        )}

        {abaAtiva === "boletos" && (
          <BoletosPanel
            boletosDDA={dados?.boletosDDA || []}
            onPagarCodigo={processarTransacao}
            onPagarDDA={pagarDDA}
            formatarMoeda={fmt}
            saldo={dados?.conta?.saldo}
          />
        )}

        {abaAtiva === "saas" && (
          <MotoresSaaSPanel formatarMoeda={fmt} onOperacao={processarTransacao} />
        )}

        {abaAtiva === "open-finance" && (
          <OpenFinanceCaixinhasPanel
            dados={dados}
            onMovimentarCaixinha={movimentarCaixinha}
            onCriarCaixinha={criarCaixinha}
            onAlternarBanco={alternarOpenFinance}
            formatarMoeda={fmt}
          />
        )}

        {abaAtiva === "ia" && (
          <VeltrixAIPanel dados={dados} acoes={bank} setAbaAtiva={setAbaAtiva} formatarMoeda={fmt} />
        )}
        {abaAtiva === "broker" && (
          <HomeBrokerTedPanel
            saldo={dados?.conta?.saldo}
            onOperacao={processarTransacao}
            onDepositar={depositarSaldo}
            onNotificar={(t, m) => setAviso({ tipo: t, texto: m })}
            formatarMoeda={fmt}
          />
        )}
        {abaAtiva === "tesouraria" && (
          <TesourariaCfoPanel
            dados={dados}
            onProcessarLote={processarLoteCNAB}
            formatarMoeda={fmt}
            onNotificar={(t, m) => setAviso({ tipo: t, texto: m })}
          />
        )}
        {abaAtiva === "servicos" && (
          <ServicosSegurancaPanel
            dados={dados}
            onDepositar={depositarSaldo}
            onOperacao={processarTransacao}
            onAjustarLimite={ajustarLimite}
            formatarMoeda={fmt}
          />
        )}
        {abaAtiva === "suporte" && (
          <SuportePanel dados={dados} onNotificar={(t, m) => setAviso({ tipo: t, texto: m })} />
        )}
      </main>
      <VeltrixBannerDireito />
    </div>
  )
}
