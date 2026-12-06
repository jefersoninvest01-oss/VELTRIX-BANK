import { useState } from "react"
import { BASE_VEICULOS } from "./veiculosDados"
import { abrirRascunhoEmail } from "./emailService"

const MAPA_MODULOS_SISTEMA = [
  { id: "visao-geral", nome: "Visão Geral & Extrato Auditável", desc: "Posição consolidada, fluxo de caixa, aporte de liquidez e exportação CSV." },
  { id: "cartoes", nome: "Cartões Crédito & Débito Metálicos", desc: "Modelos Black Infinite, Royal Platinum, Emerald Private e Ruby Business, cashback e milhas." },
  { id: "fatura", nome: "Fatura & Envio Digital", desc: "Quitação total, pagamento mínimo 15%, parcelamento CMN 4.549 e envio por E-mail/WhatsApp." },
  { id: "pix", nome: "Área Pix & QR Code Oficial BCB", desc: "Liquidação instantânea SPI, chave DICT, payload EMV CRC16 e comprovante E2EId." },
  { id: "boletos", nome: "Boletos & Código de Barras CIP", desc: "Leitor Febraban 47/48 dígitos, DDA e emissão de boleto registrado." },
  { id: "financiamentos", nome: "Financiamentos FIPE & Consórcios", desc: "Veículos leves, elétricos, motos, caminhões 3/4, carretas e cotas de consórcio." },
  { id: "saas", nome: "Câmbio, Investimentos & SaaS", desc: "Mesa de câmbio ao vivo com VET/IOF, simulador Renda Fixa + IR e comparativo SAC vs Price." },
  { id: "open-finance", nome: "Open Finance & Caixinhas RDB", desc: "Consentimento regulatório BCB/LGPD e reservas 100% CDI com garantia FGC." },
  { id: "broker", nome: "Home Broker B3 & TED STR", desc: "Cotações B3 e bolsas EUA (NYSE/NASDAQ), Book Level 2, custódia CBLC e TED SPB." },
  { id: "tesouraria", nome: "Tesouraria & CFO (CNAB)", desc: "Pagamentos em lote Multi-Pix / CNAB e gestão de caixa corporativo." },
  { id: "auditoria", nome: "Score & Certificação", desc: "Rating IFRS 9 / CMN 4.966, SCR Bacen, PLD/FT e Certidão SHA-256." },
  { id: "suporte", nome: "Fale Conosco & Ouvidoria", desc: "Atendimento institucional SAC, Ouvidoria BCB, E-mail e WhatsApp." },
]

export default function VeltrixAIPanel({ dados, acoes, setAbaAtiva, formatarMoeda }) {
  const saldoConta = dados?.conta?.saldo || 0
  const faturaAtual = dados?.conta?.faturaAtual || 0
  const limiteCredito = dados?.conta?.limiteCredito || 0
  const limiteDisponivel = Math.max(0, limiteCredito - faturaAtual)
  const totalCaixinhas = (dados?.caixinhas || []).reduce((acc, c) => acc + Number(c.saldo || 0), 0)
  const totalOpenFinance = (dados?.openFinance || [])
    .filter((b) => b.conectado)
    .reduce((acc, b) => acc + Number(b.saldo || 0), 0)
  const patrimonioLiquido = saldoConta + totalCaixinhas + totalOpenFinance - faturaAtual

  const [mensagens, setMensagens] = useState([
    {
      autor: "ia",
      texto:
        `Olá, ${dados?.conta?.titular || "Cliente"}! Sou a Veltrix AI — Inteligência Bancária & Consultora Patrimonial conectada a todos os módulos do Veltrix Bank.\n\n` +
        `Posso analisar sua carteira, comparar o que é melhor ou pior para o seu dinheiro (CDB vs. LCI/LCA, SAC vs. Price, Quitar Fatura vs. Investir), executar Pix/TED/Aplicações e gerar um Dossiê Oficial em Papel Timbrado do Banco para enviar ao cliente por E-mail ou WhatsApp. Como posso ajudar agora?`,
    },
  ])
  const [comando, setComando] = useState("")

  // Controle do Dossiê em Papel Timbrado & Envio ao Cliente
  const [dossieTimbrado, setDossieTimbrado] = useState(null)
  const [nomeClienteConfirmado, setNomeClienteConfirmado] = useState(dados?.conta?.titular || "")
  const [canalEnvio, setCanalEnvio] = useState("whatsapp")
  const [contatoDestino, setContatoDestino] = useState("")
  const [statusEnvioDossie, setStatusEnvioDossie] = useState("")

  // Confirmação segura para zerar conta e dívidas
  const [confirmarZerar, setConfirmarZerar] = useState(false)

  function gerarDiagnosticoCompleto() {
    const score = Math.min(
      995,
      Math.max(420, Math.round(620 + (saldoConta + totalCaixinhas) / 250 + (dados?.transacoes?.length || 0) * 8))
    )

    let recomendacaoEstrategica = ""
    if (faturaAtual > 0 && saldoConta >= faturaAtual) {
      recomendacaoEstrategica =
        `• PRIORIDADE 1 (Quitação de Passivo): Você possui ${formatarMoeda(faturaAtual)} em fatura aberta e saldo suficiente (${formatarMoeda(saldoConta)}). Quitar agora evita juros do rotativo (~14% a.m. - CMN 4.549), superando qualquer rendimento de renda fixa.\n`
    } else if (saldoConta > 2000) {
      recomendacaoEstrategica =
        `• ALOCAÇÃO DE LIQUIDEZ: Deixar ${formatarMoeda(saldoConta)} parado em conta corrente perde poder de compra. Aplicar em RDB 100% CDI (11,65% a.a. com FGC) ou LCI/LCA (isenta de IR) gera ganho real imediato.\n`
    } else {
      recomendacaoEstrategica =
        `• CONSTRUÇÃO DE RESERVA: Recomendamos direcionar aportes mensais para a Caixinha Reserva de Emergência (100% CDI com liquidez imediata) até atingir 6 meses de custo fixo.\n`
    }

    return (
      `DIAGNÓSTICO PATRIMONIAL & CONSULTORIA INSTITUCIONAL\n` +
      `• Saldo em Conta Corrente: ${formatarMoeda(saldoConta)}\n` +
      `• Reservas Aplicadas (RDB/CDI): ${formatarMoeda(totalCaixinhas)}\n` +
      `• Saldos Conectados (Open Finance BCB): ${formatarMoeda(totalOpenFinance)}\n` +
      `• Fatura / Passivo Atual: ${formatarMoeda(faturaAtual)} (Limite Livre: ${formatarMoeda(limiteDisponivel)})\n` +
      `• Patrimônio Líquido Consolidado: ${formatarMoeda(patrimonioLiquido)} | Veltrix Score: ${score}/1000\n\n` +
      `PARECER TÉCNICO DA VELTRIX AI (MELHORES ESCOLHAS):\n` +
      recomendacaoEstrategica +
      `• RENDA FIXA (Curto vs. Longo Prazo): Para resgate em até 6 meses, prefira LCI/LCA (0% IR). Acima de 2 anos, CDB acima de 105% CDI com IR mínimo de 15% empata ou supera.\n` +
      `• CRÉDITO & FINANCIAMENTO: Na escolha entre Tabela SAC e Price, o sistema SAC reduz o saldo devedor mais rápido e economiza até 18% em juros totais.`
    )
  }

  function prepararPapelTimbrado(titulo, conteudoTecnico) {
    setDossieTimbrado({
      protocolo: `VTX-DOC-${Date.now().toString().slice(-8)}`,
      dataEmissao: new Date().toLocaleString("pt-BR"),
      titulo,
      conteudo: conteudoTecnico,
    })
    setStatusEnvioDossie("")
  }

  function executarComandoIA(textoUsuario) {
    const msg = textoUsuario.trim()
    if (!msg) return

    const lower = msg.toLowerCase()
    let respostaIA = ""

    // 1. AUTOCONHECIMENTO DINÂMICO DE TODOS OS MÓDULOS DO SITE
    if (
      lower.includes("o que tem no site") ||
      lower.includes("modulos") ||
      lower.includes("módulos") ||
      lower.includes("funcoes") ||
      lower.includes("funções") ||
      lower.includes("arquitetura")
    ) {
      const listaModulos = MAPA_MODULOS_SISTEMA.map((m, i) => `${i + 1}. ${m.nome}: ${m.desc}`).join("\n")
      const chavesDados = Object.keys(dados || {}).join(", ")
      respostaIA =
        `Estou sincronizada em tempo real com todos os ${MAPA_MODULOS_SISTEMA.length} módulos ativos do Veltrix Bank e com o banco de dados (${chavesDados}):\n\n` +
        `${listaModulos}\n\nQualquer novo módulo ou ativo adicionado ao sistema passa a ser monitorado automaticamente por mim.`

    // 2. CONSULTORIA DE INVESTIMENTOS & COMPARAÇÃO (O QUE É MELHOR OU PIOR)
    } else if (
      lower.includes("melhor") ||
      lower.includes("pior") ||
      lower.includes("dica") ||
      lower.includes("investimento") ||
      lower.includes("onde investir") ||
      lower.includes("cdb") ||
      lower.includes("lci") ||
      lower.includes("sac") ||
      lower.includes("price") ||
      lower.includes("diagnostico") ||
      lower.includes("diagnóstico")
    ) {
      const diag = gerarDiagnosticoCompleto()
      respostaIA = diag
      prepararPapelTimbrado("Parecer Técnico de Investimentos & Alocação Patrimonial", diag)

    // 3. GERAR DOCUMENTO / ENVIAR PARA O CLIENTE EM PAPEL TIMBRADO
    } else if (
      lower.includes("timbrado") ||
      lower.includes("documento") ||
      lower.includes("relatorio") ||
      lower.includes("relatório") ||
      lower.includes("enviar para") ||
      lower.includes("cliente")
    ) {
      const diag = gerarDiagnosticoCompleto()
      prepararPapelTimbrado("Dossiê Financeiro & Posição Consolidada do Cliente", diag)
      respostaIA =
        `Gerei o Dossiê Oficial em Papel Timbrado do Banco Veltrix logo abaixo!\n` +
        `Confirme o Nome do Cliente, escolha E-mail ou WhatsApp e clique em "Enviar Documento Timbrado ao Cliente".`

    // 4. INTELIGÊNCIA VEICULAR FIPE
    } else if (
      BASE_VEICULOS.some(
        (v) =>
          lower.includes(v.modelo.toLowerCase()) ||
          lower.includes(v.marca.toLowerCase()) ||
          lower.includes(v.nome?.toLowerCase() || "___")
      )
    ) {
      const veiculoBuscado = BASE_VEICULOS.find(
        (v) =>
          lower.includes(v.modelo.toLowerCase()) ||
          lower.includes(v.marca.toLowerCase()) ||
          lower.includes(v.nome?.toLowerCase() || "___")
      )
      setAbaAtiva("financiamentos")
      const entradaSugerida = Math.round(veiculoBuscado.fipe * 0.2)
      const saldoFin = veiculoBuscado.fipe - entradaSugerida
      const taxa =
        veiculoBuscado.tipo === "Elétricos e Híbridos" || veiculoBuscado.tipo === "Elétrico" ? 0.0099 : 0.0139
      const parcela = (saldoFin * taxa) / (1 - Math.pow(1 + taxa, -48))

      const textoVeiculo =
        `SIMULAÇÃO OFICIAL DE CRÉDITO VEICULAR (TABELA FIPE)\n` +
        `• Veículo: ${veiculoBuscado.marca} ${veiculoBuscado.modelo} (${veiculoBuscado.ano || "2026"})\n` +
        `• Categoria: ${veiculoBuscado.categoria || veiculoBuscado.tipo}\n` +
        `• Valor FIPE: ${formatarMoeda(veiculoBuscado.fipe)}\n` +
        `• Entrada Recomendada (20%): ${formatarMoeda(entradaSugerida)}\n` +
        `• Saldo Financiado: ${formatarMoeda(saldoFin)}\n` +
        `• Taxa mensal estimada: ${(taxa * 100).toFixed(2)}% a.m.\n` +
        `• Prazo: 48 meses\n` +
        `• Parcela estimada: ${formatarMoeda(parcela)}\n\n` +
        `Esta é uma simulação demonstrativa. A aprovação, taxa e condições dependem de análise de crédito.`

      respostaIA = textoVeiculo

    // 5. DEPÓSITO DEMONSTRATIVO COM VALOR INFORMADO
    } else if (lower.includes("depositar") || lower.includes("adicionar saldo")) {
      const valorTexto = msg.match(/(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?|\d+(?:\.\d{1,2})?/)?.[0]
      const valorNormalizado = valorTexto
        ? valorTexto.includes(",")
          ? valorTexto.replace(/\./g, "").replace(",", ".")
          : /^\d{1,3}(?:\.\d{3})+$/.test(valorTexto)
            ? valorTexto.replace(/\./g, "")
            : valorTexto
        : ""
      const valorDeposito = Number(valorNormalizado)

      if (!valorTexto || !Number.isFinite(valorDeposito) || valorDeposito <= 0) {
        respostaIA = "Informe um valor válido para o depósito demonstrativo. Exemplo: “Depositar 10000”."
      } else if (acoes?.depositarSaldo) {
        acoes.depositarSaldo(valorDeposito, "Depósito demonstrativo solicitado pela Veltrix AI")
        respostaIA = `Depósito demonstrativo de ${formatarMoeda(valorDeposito)} solicitado e registrado no ambiente local.`
      } else {
        respostaIA = "A ação de depósito não está disponível neste momento."
      }

    // 6. NAVEGAÇÃO PARA OS MÓDULOS
    } else if (
      lower.includes("home broker") ||
      lower.includes("ted") ||
      lower.includes("bolsa") ||
      lower.includes("mercado de ações")
    ) {
      setAbaAtiva("broker")
      respostaIA = "Abri o módulo Home Broker. As cotações e operações exibidas são demonstrativas."
    } else if (lower.includes("pix") || lower.includes("qr code")) {
      setAbaAtiva("pix")
      respostaIA = "Abri a Área Pix. Confira os dados e confirme a operação diretamente no módulo."
    } else if (lower.includes("fatura") || lower.includes("cartão") || lower.includes("cartao")) {
      setAbaAtiva(lower.includes("cartão") || lower.includes("cartao") ? "cartoes" : "fatura")
      respostaIA = "Abri o módulo solicitado. Confira os valores antes de confirmar qualquer operação."
    } else if (lower.includes("boleto") || lower.includes("dda")) {
      setAbaAtiva("boletos")
      respostaIA = "Abri o módulo de Boletos. Confira o beneficiário e o valor antes de pagar."
    } else if (
      lower.includes("financiamento") ||
      lower.includes("financiar") ||
      lower.includes("consórcio") ||
      lower.includes("consorcio") ||
      lower.includes("veículo") ||
      lower.includes("veiculo")
    ) {
      setAbaAtiva("financiamentos")
      respostaIA = "Abri o módulo de Financiamentos e Consórcios para você."
    } else if (lower.includes("caixinha") || lower.includes("open finance")) {
      setAbaAtiva("open-finance")
      respostaIA = "Abri o módulo Open Finance & Caixinhas."
    } else if (lower.includes("câmbio") || lower.includes("cambio") || lower.includes("renda fixa")) {
      setAbaAtiva("saas")
      respostaIA = "Abri o módulo de Câmbio e Investimentos."
    } else if (lower.includes("extrato") || lower.includes("visão geral") || lower.includes("visao geral")) {
      setAbaAtiva("visao-geral")
      respostaIA = "Abri a Visão Geral e o Extrato."
    } else if (lower.includes("tesouraria") || lower.includes("cnab")) {
      setAbaAtiva("tesouraria")
      respostaIA = "Abri o módulo de Tesouraria."
    } else if (lower.includes("score") || lower.includes("auditoria") || lower.includes("certificação")) {
      setAbaAtiva("auditoria")
      respostaIA = "Abri o módulo de Score e Certificação."
    } else if (lower.includes("suporte") || lower.includes("ouvidoria") || lower.includes("atendimento")) {
      setAbaAtiva("suporte")
      respostaIA = "Abri o módulo de Suporte e Ouvidoria."
    } else {
      respostaIA =
        "Posso ajudar com diagnóstico patrimonial, investimentos, veículos da base FIPE, geração de dossiê, depósito demonstrativo ou navegação pelos módulos. O que você gostaria de fazer?"
    }

    setMensagens((anteriores) => [
      ...anteriores,
      { autor: "user", texto: msg },
      { autor: "ia", texto: respostaIA },
    ])
    setComando("")
  }

  function enviarDocumentoTimbrado(e) {
    e.preventDefault()
    if (!dossieTimbrado) return
    if (!nomeClienteConfirmado.trim() || !contatoDestino.trim()) {
      setStatusEnvioDossie("Preencha o nome completo do cliente e o e-mail ou WhatsApp de destino.")
      return
    }

    const textoOficial =
      `====================================================\n` +
      `BANCO VELTRIX • AMBIENTE DEMONSTRATIVO\n` +
      `DOCUMENTO DE SIMULAÇÃO\n` +
      `====================================================\n` +
      `Protocolo: ${dossieTimbrado.protocolo}\n` +
      `Data/Hora Emissão: ${dossieTimbrado.dataEmissao}\n` +
      `Cliente Destinatário: ${nomeClienteConfirmado.toUpperCase()}\n` +
      `Assunto: ${dossieTimbrado.titulo}\n` +
      `----------------------------------------------------\n\n` +
      `${dossieTimbrado.conteudo}\n\n` +
      `----------------------------------------------------\n` +
      `Documento demonstrativo: não representa operação ou certificação bancária real.\n` +
      `Atendimento: (71) 98476-5758`

    if (canalEnvio === "whatsapp") {
      const digitos = contatoDestino.replace(/\D/g, "")
      if (digitos.length < 10) {
        setStatusEnvioDossie("Informe um número de WhatsApp válido com DDD (Ex: 71984765758).")
        return
      }
      const numeroFinal = digitos.startsWith("55") ? digitos : `55${digitos}`
      const urlWhats = "https://wa.me/" + numeroFinal + "?text=" + encodeURIComponent(textoOficial)
      window.open(urlWhats, "_blank")
      setStatusEnvioDossie(`✓ Documento timbrado aberto no WhatsApp para ${nomeClienteConfirmado}!`)
      return
    }

    try {
      abrirRascunhoEmail({
        emailDestino: contatoDestino,
        titulo: `[Veltrix — Simulação] ${dossieTimbrado.titulo}`,
        mensagem: textoOficial,
      })
      setStatusEnvioDossie(`Rascunho aberto para ${contatoDestino}. Revise o conteúdo e confirme o envio no seu aplicativo de e-mail.`)
    } catch (error) {
      setStatusEnvioDossie(error instanceof Error ? error.message : "Não foi possível abrir o rascunho de e-mail.")
    }
  }

  function executarResetSimulacao() {
    if (acoes?.zerarParaNovaSimulacao) {
      acoes.zerarParaNovaSimulacao()
      setConfirmarZerar(false)
      setDossieTimbrado(null)
      setMensagens((prev) => [
        ...prev,
        {
          autor: "ia",
          texto: "Ambiente zerado com sucesso! Saldo em conta, fatura, caixinhas e dívidas estão em R$ 0,00 prontos para sua nova simulação.",
        },
      ])
    }
  }

  return (
    <div>
      {/* CABEÇALHO INSTITUCIONAL DA VELTRIX AI */}
      <div
        className="card"
        style={{
          marginBottom: "24px",
          background: "linear-gradient(135deg, #090d16 0%, #0f172a 58%, #0052cc 100%)",
          color: "#ffffff",
          border: "1px solid rgba(125, 211, 252, 0.35)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <div style={{ fontSize: "12px", color: "#7dd3fc", fontWeight: 700, letterSpacing: "0.5px" }}>
              VELTRIX AI • COPILOTO FINANCEIRO & CONSULTORIA PATRIMONIAL BCB
            </div>
            <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "4px" }}>
              Inteligência Artificial Conectada a 100% do Ecossistema Bancário
            </div>
          </div>

          <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <span className="badge badge-in">{MAPA_MODULOS_SISTEMA.length} Módulos Integrados</span>
            {!confirmarZerar ? (
              <button
                type="button"
                className="btn btn-navy"
                style={{ background: "#be123c", border: "none", padding: "8px 14px", fontSize: "12.5px" }}
                onClick={() => setConfirmarZerar(true)}
              >
                Zerar Conta & Dívidas (Nova Simulação)
              </button>
            ) : (
              <div style={{ display: "flex", gap: "6px", alignItems: "center", background: "rgba(255,255,255,0.12)", padding: "6px 10px", borderRadius: "8px" }}>
                <span style={{ fontSize: "11.5px" }}>Confirmar reset total?</span>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: "auto", background: "#e11d48", padding: "5px 10px", fontSize: "11.5px" }}
                  onClick={executarResetSimulacao}
                >
                  Sim, Zerar Tudo
                </button>
                <button
                  type="button"
                  className="btn btn-navy"
                  style={{ padding: "5px 10px", fontSize: "11.5px" }}
                  onClick={() => setConfirmarZerar(false)}
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CARD PRINCIPAL DO ASSISTENTE */}
      <div className="card" style={{ marginBottom: "24px" }}>
        <div className="section-title">
          <span>Veltrix AI — Consultoria, Execução & Emissão de Dossiês</span>
          <button
            type="button"
            className="btn btn-navy"
            style={{ padding: "6px 12px", fontSize: "12px" }}
            onClick={() => executarComandoIA("Gerar diagnóstico completo em papel timbrado")}
          >
            Gerar Papel Timbrado Agora
          </button>
        </div>

        {/* SUGESTÕES RÁPIDAS INSTITUCIONAIS */}
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "14px" }}>
          {[
            "Qual o melhor investimento para mim?",
            "Diagnóstico patrimonial completo",
            "Quais módulos existem no site?",
            "Simular BYD Seal",
            "Financiar Kia Bongo",
            "Depositar 10000",
            "Abrir Home Broker",
          ].map((sug) => (
            <button
              key={sug}
              type="button"
              className="btn btn-navy"
              style={{ padding: "6px 10px", fontSize: "11.5px" }}
              onClick={() => executarComandoIA(sug)}
            >
              {sug}
            </button>
          ))}
        </div>

        {/* HISTÓRICO DO CHAT */}
        <div
          style={{
            maxHeight: "320px",
            overflowY: "auto",
            padding: "14px",
            background: "#f8fafc",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            marginBottom: "12px",
          }}
        >
          {mensagens.map((m, idx) => (
            <div
              key={idx}
              style={{
                marginBottom: "10px",
                textAlign: m.autor === "user" ? "right" : "left",
              }}
            >
              <div
                style={{
                  display: "inline-block",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  maxWidth: "88%",
                  whiteSpace: "pre-line",
                  lineHeight: 1.55,
                  fontSize: "13.5px",
                  background: m.autor === "user" ? "#0052cc" : "#ffffff",
                  color: m.autor === "user" ? "#ffffff" : "#1e293b",
                  border: m.autor === "user" ? "none" : "1px solid #e2e8f0",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                }}
              >
                {m.texto}
              </div>
            </div>
          ))}
        </div>

        {/* INPUT DE COMANDO */}
        <div style={{ display: "flex", gap: "8px" }}>
          <input
            type="text"
            value={comando}
            onChange={(e) => setComando(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                executarComandoIA(comando)
              }
            }}
            placeholder="Pergunte sobre investimentos, peça comparações, execute Pix ou gere documentos..."
            style={{ flex: 1, padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontSize: "13.5px" }}
          />
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: "auto", padding: "12px 22px" }}
            onClick={() => executarComandoIA(comando)}
          >
            Enviar
          </button>
        </div>
      </div>

      {/* PAPEL TIMBRADO OFICIAL DO BANCO VELTRIX + ENVIO AO CLIENTE */}
      {dossieTimbrado && (
        <div
          className="card"
          style={{
            border: "2px solid #0052cc",
            background: "#ffffff",
            boxShadow: "0 14px 30px rgba(0, 82, 204, 0.14)",
          }}
        >
          {/* CABEÇALHO DO PAPEL TIMBRADO */}
          <div
            style={{
              background: "linear-gradient(135deg, #090d16 0%, #0052cc 100%)",
              color: "#ffffff",
              padding: "18px 22px",
              borderRadius: "10px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "18px",
            }}
          >
            <div>
              <div style={{ fontSize: "11px", color: "#bae6fd", fontWeight: 700, letterSpacing: "0.6px" }}>
                BANCO VELTRIX • DOCUMENTO DIGITAL
              </div>
              <div style={{ fontSize: "20px", fontWeight: 700, marginTop: "4px" }}>
                {dossieTimbrado.titulo}
              </div>
            </div>
            <div style={{ fontSize: "12px", lineHeight: 1.7 }}>
              <div>Protocolo: <strong>{dossieTimbrado.protocolo}</strong></div>
              <div>Emitido em: {dossieTimbrado.dataEmissao}</div>
            </div>
          </div>

          <pre
            style={{
              whiteSpace: "pre-wrap",
              overflowWrap: "anywhere",
              fontFamily: "inherit",
              fontSize: "13px",
              lineHeight: 1.65,
              color: "#1e293b",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "16px",
              margin: "0 0 18px",
            }}
          >
            {dossieTimbrado.conteudo}
          </pre>

          <form onSubmit={enviarDocumentoTimbrado}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}>
              <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px" }}>
                Nome do cliente
                <input
                  type="text"
                  value={nomeClienteConfirmado}
                  onChange={(e) => setNomeClienteConfirmado(e.target.value)}
                  autoComplete="name"
                  required
                  style={{ padding: "10px", border: "1px solid #cbd5e1", borderRadius: "7px" }}
                />
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px" }}>
                Canal de envio
                <select
                  value={canalEnvio}
                  onChange={(e) => {
                    setCanalEnvio(e.target.value)
                    setContatoDestino("")
                    setStatusEnvioDossie("")
                  }}
                  style={{ padding: "10px", border: "1px solid #cbd5e1", borderRadius: "7px", background: "#fff" }}
                >
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">E-mail</option>
                </select>
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px" }}>
                {canalEnvio === "whatsapp" ? "WhatsApp com DDD" : "E-mail de destino"}
                <input
                  type={canalEnvio === "whatsapp" ? "tel" : "email"}
                  value={contatoDestino}
                  onChange={(e) => setContatoDestino(e.target.value)}
                  autoComplete={canalEnvio === "whatsapp" ? "tel" : "email"}
                  placeholder={canalEnvio === "whatsapp" ? "71984765758" : "cliente@exemplo.com"}
                  required
                  style={{ padding: "10px", border: "1px solid #cbd5e1", borderRadius: "7px" }}
                />
              </label>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ marginTop: "14px" }}
            >
              Abrir rascunho do documento por e-mail
            </button>
            {statusEnvioDossie && (
              <div role="status" style={{ marginTop: "12px", fontSize: "13px", color: "#334155" }}>
                {statusEnvioDossie}
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  )
}