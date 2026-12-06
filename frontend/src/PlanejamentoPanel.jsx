import { useMemo, useState } from "react"
import { abrirRascunhoEmail } from "./emailService"

const CATEGORIAS = ["Moradia", "Alimentação", "Transporte", "Saúde", "Lazer", "Assinaturas", "Outros"]
const TRANSACOES_VAZIAS = []

function classificarTransacao(transacao) {
  if (transacao.categoriaOrcamento) return transacao.categoriaOrcamento

  const descricao = String(transacao.descricao || "").toLowerCase()
  if (/aluguel|condom[ií]nio|energia|eletric|[áa]gua|g[aá]s|iptu/.test(descricao)) return "Moradia"
  if (/mercado|supermercado|restaurante|ifood|alimenta|padaria|coco bambu/.test(descricao)) return "Alimentação"
  if (/uber|transporte|combust[ií]vel|posto|estacionamento|corrida/.test(descricao)) return "Transporte"
  if (/farm[aá]cia|m[eé]dico|sa[uú]de|hospital|consulta/.test(descricao)) return "Saúde"
  if (/assinatura|streaming|cloud|saas|internet|software/.test(descricao)) return "Assinaturas"
  if (/cinema|viagem|hotel|show|lazer/.test(descricao)) return "Lazer"
  if (transacao.modalidade === "Meta") return "Poupança"
  return "Outros"
}

function mesDaData(valor) {
  const data = String(valor || "")
  const brasileira = data.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (brasileira) return `${brasileira[3]}-${brasileira[2]}`
  const iso = data.match(/^(\d{4})-(\d{2})/)
  return iso ? `${iso[1]}-${iso[2]}` : ""
}

function mesAtualLocal() {
  const agora = new Date()
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`
}

export default function PlanejamentoPanel({ dados, acoes, formatarMoeda }) {
  const [mesSelecionado, setMesSelecionado] = useState(mesAtualLocal)
  const [categoriaOrcamento, setCategoriaOrcamento] = useState(CATEGORIAS[0])
  const [limiteOrcamento, setLimiteOrcamento] = useState("")
  const [nomeMeta, setNomeMeta] = useState("")
  const [valorMeta, setValorMeta] = useState("")
  const [prazoMeta, setPrazoMeta] = useState("")
  const [aportes, setAportes] = useState({})
  const [descricaoRecorrente, setDescricaoRecorrente] = useState("")
  const [valorRecorrente, setValorRecorrente] = useState("")
  const [diaRecorrente, setDiaRecorrente] = useState("10")
  const [categoriaRecorrente, setCategoriaRecorrente] = useState("Moradia")
  const [cenario, setCenario] = useState("individual")
  const [confirmarCenario, setConfirmarCenario] = useState(false)
  const [emailDestino, setEmailDestino] = useState("")
  const [autorizarRascunho, setAutorizarRascunho] = useState(false)
  const [statusEmail, setStatusEmail] = useState("")

  const transacoes = Array.isArray(dados?.transacoes) ? dados.transacoes : TRANSACOES_VAZIAS
  const transacoesDoMes = useMemo(
    () => transacoes.filter((item) => mesDaData(item.data) === mesSelecionado),
    [transacoes, mesSelecionado],
  )
  const entradas = transacoesDoMes
    .filter((item) => item.categoria === "Entrada")
    .reduce((total, item) => total + Number(item.valor || 0), 0)
  const despesas = transacoesDoMes
    .filter((item) => item.categoria === "Saída")
    .reduce((total, item) => total + Number(item.valor || 0), 0)
  const saldoDoMes = entradas - despesas

  const gastosPorCategoria = useMemo(() => {
    const totais = {}
    transacoesDoMes
      .filter((item) => item.categoria === "Saída")
      .forEach((item) => {
        const categoria = classificarTransacao(item)
        totais[categoria] = (totais[categoria] || 0) + Number(item.valor || 0)
      })
    return totais
  }, [transacoesDoMes])

  const orcamentos = dados?.orcamentos || []
  const metas = dados?.metasFinanceiras || []
  const contasRecorrentes = dados?.contasRecorrentes || []
  const mesAtual = mesAtualLocal()
  const [dataAtual] = useState(() => new Date())

  function salvarOrcamento(evento) {
    evento.preventDefault()
    acoes?.definirOrcamento?.(categoriaOrcamento, limiteOrcamento)
    setLimiteOrcamento("")
  }

  function criarMeta(evento) {
    evento.preventDefault()
    acoes?.criarMetaFinanceira?.({ nome: nomeMeta, valorAlvo: valorMeta, prazo: prazoMeta })
    setNomeMeta("")
    setValorMeta("")
    setPrazoMeta("")
  }

  function adicionarRecorrencia(evento) {
    evento.preventDefault()
    acoes?.adicionarContaRecorrente?.({
      descricao: descricaoRecorrente,
      valor: valorRecorrente,
      diaVencimento: diaRecorrente,
      categoria: categoriaRecorrente,
    })
    setDescricaoRecorrente("")
    setValorRecorrente("")
  }

  function carregarCenario() {
    acoes?.carregarCenarioDemo?.(cenario)
    setConfirmarCenario(false)
  }

  function abrirResumoEmail(evento) {
    evento.preventDefault()
    if (!autorizarRascunho) {
      setStatusEmail("Confirme que revisou os dados antes de abrir o rascunho.")
      return
    }

    const linhasGastos = Object.entries(gastosPorCategoria)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([categoria, valor]) => `${categoria}: ${formatarMoeda(valor)}`)
    const linhasTransacoes = transacoesDoMes.map(
      (item) => `${item.data} | ${item.categoria} | ${classificarTransacao(item)} | ${item.descricao} | ${Number(item.valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`,
    )
    const formatarValorEmail = (valor) => Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
    const corpo = [
      "RESUMO FINANCEIRO — SIMULAÇÃO LOCAL VELTRIX",
      `Titular: ${dados?.conta?.titular || "Cliente"}`,
      `Período: ${mesSelecionado}`,
      `Entradas: ${formatarValorEmail(entradas)}`,
      `Saídas: ${formatarValorEmail(despesas)}`,
      `Resultado do período: ${formatarValorEmail(saldoDoMes)}`,
      "",
      "Gastos por categoria:",
      ...(linhasGastos.length
        ? Object.entries(gastosPorCategoria).sort(([a], [b]) => a.localeCompare(b)).map(([categoria, valor]) => `${categoria}: ${formatarValorEmail(valor)}`)
        : ["Sem gastos registrados no período."]),
      "",
      "Lançamentos detalhados:",
      ...(linhasTransacoes.length ? linhasTransacoes : ["Sem lançamentos registrados no período."]),
      "",
      "Mensagem demonstrativa. Revise os detalhes e confirme o envio no seu aplicativo de e-mail.",
    ].join("\n")

    try {
      abrirRascunhoEmail({
        emailDestino,
        titulo: `[Veltrix — Simulação] Resumo financeiro ${mesSelecionado}`,
        mensagem: corpo,
      })
      setStatusEmail("Rascunho aberto. Revise o destinatário e os dados e confirme o envio no aplicativo de e-mail.")
    } catch (error) {
      setStatusEmail(error instanceof Error ? error.message : "Não foi possível abrir o rascunho.")
    }
  }

  function calcularVencimento(conta) {
    const [ano, mes] = mesSelecionado.split("-").map(Number)
    const dia = Math.min(Number(conta.diaVencimento), new Date(ano, mes, 0).getDate())
    return new Date(ano, mes - 1, dia)
  }

  function estadoVencimento(conta) {
    if (conta.ultimoPagamento === mesSelecionado) return "Pago neste mês"
    const vencimento = calcularVencimento(conta)
    const dias = Math.ceil((vencimento - new Date(dataAtual.getFullYear(), dataAtual.getMonth(), dataAtual.getDate())) / 86400000)
    if (mesSelecionado !== mesAtual) return "Agendado"
    if (dias < 0) return `Vencido há ${Math.abs(dias)} dia(s)`
    if (dias <= 7) return dias === 0 ? "Vence hoje" : `Vence em ${dias} dia(s)`
    return "Em dia"
  }

  return (
    <div className="planning-panel">
      <header className="card planning-header">
        <div>
          <div className="planning-eyebrow">PLANEJAMENTO • AMBIENTE DEMONSTRATIVO</div>
          <h2>Orçamento, metas e contas do mês</h2>
          <p>Dados salvos localmente neste navegador. Não representa serviço bancário real.</p>
        </div>
        <label className="planning-month">
          Mês do resumo
          <input type="month" value={mesSelecionado} onChange={(evento) => setMesSelecionado(evento.target.value)} />
        </label>
      </header>

      <section className="planning-summary-grid" aria-label="Resumo financeiro do mês">
        {[
          ["Entradas", entradas, "summary-income"],
          ["Saídas", despesas, "summary-expense"],
          ["Resultado do período", saldoDoMes, "summary-balance"],
          ["Saldo atual da conta", Number(dados?.conta?.saldo || 0), "summary-current"],
        ].map(([titulo, valor, classe]) => (
          <article className={`card planning-summary-card ${classe}`} key={titulo}>
            <h3>{titulo}</h3>
            <p>{formatarMoeda(valor)}</p>
          </article>
        ))}
      </section>

      <section className="card" aria-labelledby="budget-title">
        <div className="section-title">
          <h2 id="budget-title">Orçamento mensal por categoria</h2>
          <span>{mesSelecionado}</span>
        </div>
        {orcamentos.length ? (
          <div className="planning-list">
            {orcamentos.map((item) => {
              const gasto = gastosPorCategoria[item.categoria] || 0
              const percentual = item.limite > 0 ? Math.min(100, (gasto / item.limite) * 100) : gasto > 0 ? 100 : 0
              const passou = gasto > Number(item.limite)
              return (
                <div className="planning-budget" key={item.categoria}>
                  <div className="planning-budget-heading">
                    <strong>{item.categoria}</strong>
                    <span>{formatarMoeda(gasto)} / {formatarMoeda(item.limite)}</span>
                  </div>
                  <progress
                    value={percentual}
                    max="100"
                    aria-label={`${item.categoria}: ${formatarMoeda(gasto)} gastos de ${formatarMoeda(item.limite)} do limite`}
                    className={passou ? "over-budget" : ""}
                  />
                  <small role="status">
                    {passou ? `Limite excedido em ${formatarMoeda(gasto - item.limite)}.` : `Restam ${formatarMoeda(item.limite - gasto)}.`}
                  </small>
                </div>
              )
            })}
          </div>
        ) : <p>Nenhum limite configurado.</p>}

        <form className="planning-inline-form" onSubmit={salvarOrcamento}>
          <label>
            Categoria
            <select value={categoriaOrcamento} onChange={(evento) => setCategoriaOrcamento(evento.target.value)}>
              {CATEGORIAS.map((categoria) => <option key={categoria}>{categoria}</option>)}
            </select>
          </label>
          <label>
            Limite mensal (R$)
            <input type="number" min="0.01" step="0.01" value={limiteOrcamento} onChange={(evento) => setLimiteOrcamento(evento.target.value)} required />
          </label>
          <button type="submit" className="btn btn-primary">Salvar limite</button>
        </form>
        <p className="planning-note">Os lançamentos são classificados pela descrição ou categoria informada. Revise os agrupamentos para manter o orçamento correto.</p>
      </section>

      <div className="dashboard-grid">
        <section className="card" aria-labelledby="goals-title">
          <div className="section-title"><h2 id="goals-title">Metas financeiras</h2></div>
          {metas.length ? (
            <div className="planning-list">
              {metas.map((meta) => {
                const alvo = Number(meta.valorAlvo || 0)
                const guardado = Number(meta.saldoAtual || 0)
                const progresso = alvo > 0 ? Math.min(100, (guardado / alvo) * 100) : 0
                return (
                  <article className="planning-goal" key={meta.id}>
                    <div className="planning-budget-heading">
                      <strong>{meta.nome}</strong>
                      <span>{Math.round(progresso)}%</span>
                    </div>
                    <progress value={progresso} max="100" aria-label={`Progresso da meta ${meta.nome}: ${Math.round(progresso)} por cento`} />
                    <p>{formatarMoeda(guardado)} de {formatarMoeda(alvo)} • faltam {formatarMoeda(Math.max(0, alvo - guardado))}</p>
                    {meta.prazo && <small>Prazo: {meta.prazo}</small>}
                    <form
                      className="planning-inline-form"
                      onSubmit={(evento) => {
                        evento.preventDefault()
                        acoes?.aportarMetaFinanceira?.(meta.id, aportes[meta.id])
                        setAportes((anteriores) => ({ ...anteriores, [meta.id]: "" }))
                      }}
                    >
                      <label>
                        Aporte demonstrativo (R$)
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={aportes[meta.id] || ""}
                          onChange={(evento) => setAportes((anteriores) => ({ ...anteriores, [meta.id]: evento.target.value }))}
                          required
                        />
                      </label>
                      <button type="submit" className="btn btn-navy">Aportar</button>
                    </form>
                  </article>
                )
              })}
            </div>
          ) : <p>Cadastre uma meta para acompanhar seu progresso.</p>}

          <form className="planning-form-stack" onSubmit={criarMeta}>
            <h3>Criar nova meta</h3>
            <label>Nome<input value={nomeMeta} onChange={(evento) => setNomeMeta(evento.target.value)} required /></label>
            <div className="planning-inline-form">
              <label>Valor-alvo (R$)<input type="number" min="0.01" step="0.01" value={valorMeta} onChange={(evento) => setValorMeta(evento.target.value)} required /></label>
              <label>Prazo (opcional)<input type="month" value={prazoMeta} onChange={(evento) => setPrazoMeta(evento.target.value)} /></label>
              <button type="submit" className="btn btn-primary">Criar meta</button>
            </div>
          </form>
        </section>

        <section className="card" aria-labelledby="recurring-title">
          <div className="section-title"><h2 id="recurring-title">Contas recorrentes e vencimentos</h2></div>
          <p className="planning-note">Lembretes neste navegador; o pagamento só ocorre quando você seleciona “Pagar na simulação”.</p>
          {contasRecorrentes.length ? (
            <div className="planning-list">
              {contasRecorrentes.map((conta) => {
                const estado = conta.ativa ? estadoVencimento(conta) : "Pausada"
                const pago = conta.ultimoPagamento === mesSelecionado
                const vencimento = calcularVencimento(conta).toLocaleDateString("pt-BR")
                return (
                  <article className="planning-recurring" key={conta.id}>
                    <div className="planning-budget-heading">
                      <strong>{conta.descricao}</strong>
                      <span>{formatarMoeda(conta.valor)}</span>
                    </div>
                    <p>Vencimento: {vencimento} • {conta.categoria}</p>
                    <span className={estado.startsWith("Vencido") ? "badge badge-out" : "badge badge-in"} role="status">{estado}</span>
                    {conta.ativa && !pago && (
                      <button type="button" className="btn btn-navy" onClick={() => acoes?.pagarContaRecorrente?.(conta.id)}>
                        Pagar na simulação
                      </button>
                    )}
                    <button type="button" className="planning-text-button" onClick={() => acoes?.alternarContaRecorrente?.(conta.id)}>
                      {conta.ativa ? "Pausar conta" : "Reativar conta"}
                    </button>
                    <button type="button" className="planning-text-button" onClick={() => acoes?.removerContaRecorrente?.(conta.id)}>
                      Remover
                    </button>
                  </article>
                )
              })}
            </div>
          ) : <p>Nenhuma conta recorrente ativa.</p>}

          <form className="planning-form-stack" onSubmit={adicionarRecorrencia}>
            <h3>Adicionar conta recorrente</h3>
            <label>Descrição<input value={descricaoRecorrente} onChange={(evento) => setDescricaoRecorrente(evento.target.value)} required /></label>
            <div className="planning-inline-form">
              <label>Valor (R$)<input type="number" min="0.01" step="0.01" value={valorRecorrente} onChange={(evento) => setValorRecorrente(evento.target.value)} required /></label>
              <label>Dia do vencimento<input type="number" min="1" max="31" value={diaRecorrente} onChange={(evento) => setDiaRecorrente(evento.target.value)} required /></label>
              <label>Categoria
                <select value={categoriaRecorrente} onChange={(evento) => setCategoriaRecorrente(evento.target.value)}>
                  {CATEGORIAS.map((categoria) => <option key={categoria}>{categoria}</option>)}
                </select>
              </label>
            </div>
            <button type="submit" className="btn btn-primary">Adicionar lembrete</button>
          </form>
        </section>
      </div>

      <div className="dashboard-grid">
        <section className="card" aria-labelledby="scenario-title">
          <div className="section-title"><h2 id="scenario-title">Cenários de demonstração</h2></div>
          <p className="planning-note">Trocar cenário substitui o saldo, a fatura e os dados locais de exemplo. Nenhuma conta real é afetada.</p>
          <div className="planning-inline-form">
            <label>Perfil do cenário
              <select value={cenario} onChange={(evento) => setCenario(evento.target.value)}>
                <option value="individual">Pessoa individual</option>
                <option value="familia">Família</option>
                <option value="mei">MEI / pequeno negócio</option>
              </select>
            </label>
            {!confirmarCenario ? (
              <button type="button" className="btn btn-navy" onClick={() => setConfirmarCenario(true)}>Preparar cenário</button>
            ) : (
              <div className="planning-confirm">
                <p>Isso substituirá os dados salvos localmente. Deseja continuar?</p>
                <button type="button" className="btn btn-primary" onClick={carregarCenario}>Confirmar troca</button>
                <button type="button" className="btn btn-navy" onClick={() => setConfirmarCenario(false)}>Cancelar</button>
              </div>
            )}
          </div>
          <p>Ativo: <strong>{dados?.cenarioDemo || "personalizado"}</strong></p>
        </section>

        <section className="card" aria-labelledby="email-summary-title">
          <div className="section-title"><h2 id="email-summary-title">Compartilhar relatório mensal</h2></div>
          <p className="planning-note">Abre um rascunho no aplicativo de e-mail com valores e lançamentos do mês. O envio só ocorre se você confirmar no próprio aplicativo.</p>
          <form className="planning-form-stack" onSubmit={abrirResumoEmail}>
            <label>E-mail do destinatário
              <input type="email" autoComplete="email" value={emailDestino} onChange={(evento) => setEmailDestino(evento.target.value)} required />
            </label>
            <label className="planning-consent">
              <input type="checkbox" checked={autorizarRascunho} onChange={(evento) => setAutorizarRascunho(evento.target.checked)} />
              Revisei os valores e autorizo incluir os detalhes financeiros no rascunho.
            </label>
            <button type="submit" className="btn btn-primary" disabled={!autorizarRascunho}>Abrir rascunho do relatório</button>
          </form>
          {statusEmail && <p role="status" aria-live="polite" className="planning-note">{statusEmail}</p>}
        </section>
      </div>
    </div>
  )
}
