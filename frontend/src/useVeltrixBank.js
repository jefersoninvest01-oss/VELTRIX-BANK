import { useState, useEffect } from "react"
import { DADOS_INICIAIS } from "./dadosIniciais"

export function useVeltrixBank() {
  const [dados, setDados] = useState(() => {
    const salvo = JSON.parse(localStorage.getItem("veltrix_db"))
    return salvo ? { ...DADOS_INICIAIS, ...salvo } : DADOS_INICIAIS
  })
  const [aviso, setAviso] = useState({ tipo: "", texto: "" })
  const [recibosEmailPendentes, setRecibosEmailPendentes] = useState([])

  useEffect(() => {
    localStorage.setItem("veltrix_db", JSON.stringify(dados))
  }, [dados])

  const salvar = (novo, msg, gerarRecibo = true) => {
    const quantidadeAnterior = Array.isArray(dados.transacoes) ? dados.transacoes.length : 0
    const transacoesNovas = Array.isArray(novo.transacoes)
      ? novo.transacoes.slice(0, Math.max(0, novo.transacoes.length - quantidadeAnterior))
      : []

    setDados(novo)
    if (msg) setAviso({ tipo: "success", texto: msg })

    if (gerarRecibo && transacoesNovas.length) {
      const total = transacoesNovas.reduce((soma, transacao) => soma + Number(transacao.valor || 0), 0)
      const itens = transacoesNovas
        .map((transacao) => {
          const detalheHomeBroker = transacao.modalidade === "Home Broker" ? ` • ${transacao.descricao}` : ""
          const valor = Number(transacao.valor || 0).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          })
          return `${transacao.data} • ${transacao.categoria || "Movimentação"} • ${transacao.modalidade}${detalheHomeBroker} • ${valor} • Ref. ${transacao.id}`
        })
        .join("\n")

      setRecibosEmailPendentes((anteriores) => [
        {
          id: transacoesNovas.map((transacao) => transacao.id).join("-"),
          conteudo: [
            "COMPROVANTE DEMONSTRATIVO DE OPERAÇÕES",
            "Demonstração de portfólio — sem liquidação bancária ou envio de ordens à bolsa.",
            "",
            `Operações: ${transacoesNovas.length}`,
            `Total informativo: ${total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`,
            "",
            itens,
            "",
            "Este comprovante registra apenas operações simuladas no navegador. Não representa extrato bancário, nota de corretagem oficial ou confirmação de liquidação.",
          ].join("\n"),
        },
        ...anteriores,
      ])
    }

    return true
  }

  function removerReciboEmailPendente(id) {
    setRecibosEmailPendentes((anteriores) => anteriores.filter((recibo) => recibo.id !== id))
  }

  const txId = () => `TX-${Math.floor(1000 + Math.random() * 9000)}`
  const hoje = () => new Date().toLocaleDateString("pt-BR")

  function processarTransacao({ descricao, valor, modalidade, parcelas = 1, categoriaOrcamento = "" }, msg) {
    const val = parseFloat(valor)
    if (!descricao || isNaN(val) || val <= 0) return setAviso({ tipo: "error", texto: "Dados inválidos." })
    const c = JSON.parse(JSON.stringify(dados))
    if (["Débito", "Pix", "Boleto", "TED", "Home Broker"].includes(modalidade)) {
      if (c.conta.saldo < val) return setAviso({ tipo: "error", texto: "Saldo insuficiente." })
      c.conta.saldo -= val
    } else {
      if (c.conta.limiteCredito - c.conta.faturaAtual < val) return setAviso({ tipo: "error", texto: "Limite insuficiente." })
      c.conta.faturaAtual += val
    }
    c.transacoes.unshift({
      id: txId(),
      data: hoje(),
      descricao: parcelas > 1 ? `${descricao} (${parcelas}x)` : descricao,
      categoria: "Saída",
      modalidade,
      valor: val,
      categoriaOrcamento,
    })
    salvar(c, msg || `Operação (${modalidade}) concluída!`)
  }

  function cadastrarCartao(payload, limpar) {
    const limpo = payload.numero.replace(/\D/g, "")
    if (limpo.length < 13) return setAviso({ tipo: "error", texto: "Cartão inválido." })
    const c = JSON.parse(JSON.stringify(dados))
    c.cartoes.unshift({
      id: `CARD-${Date.now()}`,
      titular: payload.titular.toUpperCase(),
      bandeira: /^4/.test(limpo) ? "Visa" : /^5/.test(limpo) ? "Mastercard" : "Elo",
      ultimosDigitos: limpo.slice(-4),
      validade: payload.validade,
      modalidade: payload.modalidade,
      bloqueado: false,
    })
    salvar(c, "Cartão vinculado com sucesso!")
    limpar()
  }

  function alternarBloqueio(id) {
    const c = JSON.parse(JSON.stringify(dados))
    const item = c.cartoes.find((x) => x.id === id)
    if (item) item.bloqueado = !item.bloqueado
    salvar(c)
  }

  function pagarFatura() {
    if (dados.conta.faturaAtual <= 0 || dados.conta.saldo < dados.conta.faturaAtual) {
      return setAviso({ tipo: "error", texto: "Saldo insuficiente." })
    }
    const c = JSON.parse(JSON.stringify(dados))
    const pago = c.conta.faturaAtual
    c.conta.saldo -= pago
    c.conta.faturaAtual = 0
    c.transacoes.unshift({
      id: txId(),
      data: hoje(),
      descricao: "Pagamento Fatura Veltrix",
      categoria: "Saída",
      modalidade: "Conta",
      valor: pago,
    })
    salvar(c, "Fatura quitada!")
  }

  function pagarDDA(id) {
    const c = JSON.parse(JSON.stringify(dados))
    const b = c.boletosDDA.find((x) => x.id === id)
    if (!b || b.status === "Pago" || c.conta.saldo < b.valor) {
      return setAviso({ tipo: "error", texto: "Não foi possível pagar." })
    }
    c.conta.saldo -= b.valor
    b.status = "Pago"
    c.transacoes.unshift({
      id: txId(),
      data: hoje(),
      descricao: `DDA - ${b.beneficiario}`,
      categoria: "Saída",
      modalidade: "Boleto",
      valor: b.valor,
    })
    salvar(c, "Boleto DDA pago!")
  }

  function importarFatura(itens) {
    const soma = itens.reduce((acc, i) => acc + i.valor, 0)
    const c = JSON.parse(JSON.stringify(dados))
    if (!itens.length || c.conta.limiteCredito - c.conta.faturaAtual < soma) {
      setAviso({ tipo: "error", texto: "Limite insuficiente." })
      return false
    }
    c.conta.faturaAtual += soma
    itens.forEach((i) =>
      c.transacoes.unshift({
        id: txId(),
        data: hoje(),
        descricao: `[Fatura] ${i.descricao}`,
        categoria: "Saída",
        modalidade: "Crédito",
        valor: i.valor,
        categoriaOrcamento: i.categoriaOrcamento || "",
      })
    )
    salvar(c, "Fatura importada!")
    return true
  }

  function movimentarCaixinha(id, valor, tipo) {
    const val = parseFloat(valor)
    if (isNaN(val) || val <= 0) return setAviso({ tipo: "error", texto: "Valor inválido." })
    const c = JSON.parse(JSON.stringify(dados))
    const cx = c.caixinhas.find((x) => x.id === id)
    if (!cx) return
    if (tipo === "guardar") {
      if (c.conta.saldo < val) return setAviso({ tipo: "error", texto: "Saldo insuficiente." })
      c.conta.saldo -= val
      cx.saldo += val
      c.transacoes.unshift({
        id: txId(),
        data: hoje(),
        descricao: `Aplicação ${cx.nome}`,
        categoria: "Saída",
        modalidade: "CDI",
        valor: val,
      })
      salvar(c, "Aplicado na Caixinha 100% CDI!")
    } else {
      if (cx.saldo < val) return setAviso({ tipo: "error", texto: "Saldo insuficiente na Caixinha." })
      cx.saldo -= val
      c.conta.saldo += val
      c.transacoes.unshift({
        id: txId(),
        data: hoje(),
        descricao: `Resgate ${cx.nome}`,
        categoria: "Entrada",
        modalidade: "CDI",
        valor: val,
      })
      salvar(c, "Resgate creditado na conta!")
    }
  }

  function criarCaixinha({ nome, meta, produto }) {
    const c = JSON.parse(JSON.stringify(dados))
    c.caixinhas = c.caixinhas || []
    c.caixinhas.push({
      id: `CX-${Date.now()}`,
      nome,
      meta: parseFloat(meta),
      saldo: 0,
      produto: produto || "CDB Liquidez Diária (100% CDI • FGC)",
    })
    salvar(c, `Reserva "${nome}" criada com lastro RDB/FGC!`)
  }

  function alternarOpenFinance(id, detalhesConsentimento = null) {
    const c = JSON.parse(JSON.stringify(dados))
    const inst = c.openFinance.find((x) => x.id === id)
    if (!inst) return

    if (inst.conectado) {
      inst.conectado = false
      inst.prazo = null
      inst.escopos = []
      inst.protocoloBCB = null
      salvar(c, `Consentimento Open Finance com ${inst.banco} revogado conforme LGPD/BCB.`)
    } else {
      inst.conectado = true
      inst.prazo = detalhesConsentimento?.prazo || "12 meses"
      inst.escopos = detalhesConsentimento?.escopos || ["Dados Cadastrais", "Saldos e Extratos"]
      inst.protocoloBCB = detalhesConsentimento?.protocoloBCB || `urn:veltrix:bcb:${Date.now().toString().slice(-8)}`
      salvar(c, `Open Finance sincronizado com ${inst.banco} (Protocolo ${inst.protocoloBCB})!`)
    }
  }

  function contratarConsorcio({ categoria, carta, totalParcelas, parcela }) {
    const c = JSON.parse(JSON.stringify(dados))
    if (!Number.isFinite(Number(parcela)) || Number(parcela) <= 0) {
      setAviso({ tipo: "error", texto: "Valor de parcela inválido." })
      return false
    }
    if (c.conta.saldo < parcela) {
      setAviso({ tipo: "error", texto: "Saldo insuficiente." })
      return false
    }
    c.conta.saldo -= parcela
    c.consorcios = c.consorcios || []
    c.consorcios.unshift({
      id: `GRP-${Math.floor(1000 + Math.random() * 9000)}`,
      categoria,
      carta,
      parcelasPagas: 1,
      totalParcelas,
      status: "Ativa — 1ª Parcela Paga",
    })
    c.transacoes.unshift({
      id: txId(),
      data: hoje(),
      descricao: `1ª Parcela Consórcio (${categoria})`,
      categoria: "Saída",
      modalidade: "Consórcio",
      valor: parcela,
    })
    salvar(c, "Cota de Consórcio contratada!")
    return true
  }

  function registrarEmprestimoSimulado(contrato) {
    const valor = Number(contrato?.valorLiquido)
    if (!contrato?.id || !Number.isFinite(valor) || valor <= 0) {
      setAviso({ tipo: "error", texto: "Dados inválidos para registrar a simulação de crédito." })
      return false
    }

    const c = JSON.parse(JSON.stringify(dados))
    c.conta.saldo = Number(c.conta.saldo || 0) + valor
    c.creditosAtivos = Array.isArray(c.creditosAtivos) ? c.creditosAtivos : []
    c.creditosAtivos.unshift(contrato)
    c.transacoes.unshift({
      id: txId(),
      data: hoje(),
      descricao: `Crédito demonstrativo ${contrato.id}`,
      categoria: "Entrada",
      modalidade: "Crédito simulado",
      valor,
    })
    salvar(c, `Crédito demonstrativo de ${valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} registrado no saldo local.`)
    return true
  }

  function depositarSaldo(valor, descricao = "Depósito em Conta", modalidade = "Pix") {
    const val = parseFloat(valor)
    if (isNaN(val) || val <= 0) return setAviso({ tipo: "error", texto: "Valor inválido." })
    const c = JSON.parse(JSON.stringify(dados))
    c.conta.saldo += val
    c.transacoes.unshift({
      id: txId(),
      data: hoje(),
      descricao,
      categoria: "Entrada",
      modalidade,
      valor: val,
    })
    salvar(c, `Entrada de ${val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} creditada!`)
  }

  function ajustarLimite(novoLimite) {
    const c = JSON.parse(JSON.stringify(dados))
    c.conta.limiteCredito = novoLimite
    salvar(c, "Limite de crédito atualizado!")
  }

  function processarLoteCNAB(itens) {
    const total = itens.reduce((acc, i) => acc + i.valor, 0)
    const c = JSON.parse(JSON.stringify(dados))
    if (c.conta.saldo < total) {
      return setAviso({ tipo: "error", texto: "Saldo insuficiente na tesouraria para liquidar o lote completo." })
    }
    c.conta.saldo -= total
    itens.forEach((item) => {
      c.transacoes.unshift({
        id: txId(),
        data: hoje(),
        descricao: `[Lote CNAB] ${item.nome} (${item.chave})`,
        categoria: "Saída",
        modalidade: "Multi-Pix",
        valor: item.valor,
      })
    })
    salvar(
      c,
      `Lote de ${itens.length} pagamentos (${total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}) liquidado! O Banco Veltrix agradece pela compreensão.`
    )
  }

  function zerarParaNovaSimulacao() {
    const c = JSON.parse(JSON.stringify(dados))
    c.conta.saldo = 0
    c.conta.faturaAtual = 0
    c.transacoes = []
    if (Array.isArray(c.caixinhas)) {
      c.caixinhas = c.caixinhas.map((cx) => ({ ...cx, saldo: 0 }))
    }
    if (Array.isArray(c.metasFinanceiras)) {
      c.metasFinanceiras = c.metasFinanceiras.map((meta) => ({ ...meta, saldoAtual: 0 }))
    }
    if (Array.isArray(c.boletosDDA)) {
      c.boletosDDA = c.boletosDDA.map((b) => ({ ...b, status: "Em aberto" }))
    }
    c.consorcios = []
    c.creditosAtivos = []
    c.contasRecorrentes = (c.contasRecorrentes || []).map((conta) => ({ ...conta, ultimoPagamento: "" }))
    salvar(c, "Ambiente zerado com sucesso! Saldo, fatura e dívidas prontos para nova simulação.")
  }

  function definirOrcamento(categoria, limite) {
    const nome = String(categoria || "").trim()
    const valor = Number(limite)
    if (!nome || !Number.isFinite(valor) || valor <= 0) {
      return setAviso({ tipo: "error", texto: "Informe uma categoria e um limite mensal válido." })
    }

    const c = JSON.parse(JSON.stringify(dados))
    c.orcamentos = Array.isArray(c.orcamentos) ? c.orcamentos : []
    const existente = c.orcamentos.find((item) => item.categoria === nome)
    if (existente) existente.limite = valor
    else c.orcamentos.push({ categoria: nome, limite: valor })
    salvar(c, `Limite mensal de ${nome} atualizado.`)
  }

  function criarMetaFinanceira({ nome, valorAlvo, prazo = "" }) {
    const descricao = String(nome || "").trim()
    const alvo = Number(valorAlvo)
    if (!descricao || !Number.isFinite(alvo) || alvo <= 0) {
      return setAviso({ tipo: "error", texto: "Informe um nome e um valor-alvo válido para a meta." })
    }

    const c = JSON.parse(JSON.stringify(dados))
    c.metasFinanceiras = Array.isArray(c.metasFinanceiras) ? c.metasFinanceiras : []
    c.metasFinanceiras.push({
      id: `META-${Date.now()}`,
      nome: descricao,
      saldoAtual: 0,
      valorAlvo: alvo,
      prazo,
    })
    salvar(c, `Meta "${descricao}" criada.`)
  }

  function aportarMetaFinanceira(id, valor) {
    const aporte = Number(valor)
    if (!Number.isFinite(aporte) || aporte <= 0) {
      return setAviso({ tipo: "error", texto: "Informe um valor válido para o aporte." })
    }

    const c = JSON.parse(JSON.stringify(dados))
    const meta = (c.metasFinanceiras || []).find((item) => item.id === id)
    if (!meta) return setAviso({ tipo: "error", texto: "A meta selecionada não foi encontrada." })
    if (c.conta.saldo < aporte) return setAviso({ tipo: "error", texto: "Saldo insuficiente para realizar o aporte simulado." })

    c.conta.saldo -= aporte
    meta.saldoAtual = Math.min(Number(meta.valorAlvo), Number(meta.saldoAtual || 0) + aporte)
    c.transacoes.unshift({
      id: txId(),
      data: hoje(),
      descricao: `Aporte na meta: ${meta.nome}`,
      categoria: "Saída",
      modalidade: "Meta",
      categoriaOrcamento: "Poupança",
      valor: aporte,
    })
    salvar(c, `Aporte demonstrativo de ${aporte.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} registrado.`)
  }

  function adicionarContaRecorrente({ descricao, valor, diaVencimento, categoria }) {
    const nome = String(descricao || "").trim()
    const quantia = Number(valor)
    const dia = Number(diaVencimento)
    if (!nome || !Number.isFinite(quantia) || quantia <= 0 || !Number.isInteger(dia) || dia < 1 || dia > 31) {
      return setAviso({ tipo: "error", texto: "Confira a descrição, o valor e o dia de vencimento (1 a 31)." })
    }

    const c = JSON.parse(JSON.stringify(dados))
    c.contasRecorrentes = Array.isArray(c.contasRecorrentes) ? c.contasRecorrentes : []
    c.contasRecorrentes.push({
      id: `REC-${Date.now()}`,
      descricao: nome,
      valor: quantia,
      diaVencimento: dia,
      categoria: categoria || "Outros",
      ativa: true,
      ultimoPagamento: "",
    })
    salvar(c, `Conta recorrente "${nome}" cadastrada.`)
  }

  function alternarContaRecorrente(id) {
    const c = JSON.parse(JSON.stringify(dados))
    const conta = (c.contasRecorrentes || []).find((item) => item.id === id)
    if (!conta) return
    conta.ativa = !conta.ativa
    salvar(c, `Conta recorrente "${conta.descricao}" ${conta.ativa ? "ativada" : "pausada"}.`)
  }

  function removerContaRecorrente(id) {
    const c = JSON.parse(JSON.stringify(dados))
    c.contasRecorrentes = (c.contasRecorrentes || []).filter((item) => item.id !== id)
    salvar(c, "Conta recorrente removida.")
  }

  function pagarContaRecorrente(id) {
    const c = JSON.parse(JSON.stringify(dados))
    const conta = (c.contasRecorrentes || []).find((item) => item.id === id)
    if (!conta || !conta.ativa) return setAviso({ tipo: "error", texto: "Esta conta recorrente está indisponível." })

    const agora = new Date()
    const mes = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}`
    if (conta.ultimoPagamento === mes) return setAviso({ tipo: "error", texto: "Esta conta já foi paga neste mês." })
    if (c.conta.saldo < Number(conta.valor)) return setAviso({ tipo: "error", texto: "Saldo insuficiente para pagar esta conta." })

    c.conta.saldo -= Number(conta.valor)
    conta.ultimoPagamento = mes
    c.transacoes.unshift({
      id: txId(),
      data: hoje(),
      descricao: `Conta recorrente: ${conta.descricao}`,
      categoria: "Saída",
      modalidade: "Conta recorrente",
      categoriaOrcamento: conta.categoria || "Outros",
      valor: Number(conta.valor),
    })
    salvar(c, `Pagamento demonstrativo de "${conta.descricao}" registrado.`)
  }

  function carregarCenarioDemo(tipo) {
    const cenarios = {
      individual: {
        titular: "Cliente Demonstração",
        saldo: 12500,
        fatura: 1850,
        orcamentos: [
          { categoria: "Moradia", limite: 2200 }, { categoria: "Alimentação", limite: 900 },
          { categoria: "Transporte", limite: 500 }, { categoria: "Saúde", limite: 300 },
          { categoria: "Lazer", limite: 350 }, { categoria: "Assinaturas", limite: 180 },
          { categoria: "Outros", limite: 400 },
        ],
      },
      familia: {
        titular: "Família Demonstração",
        saldo: 18600,
        fatura: 4200,
        orcamentos: [
          { categoria: "Moradia", limite: 4200 }, { categoria: "Alimentação", limite: 2200 },
          { categoria: "Transporte", limite: 1100 }, { categoria: "Saúde", limite: 850 },
          { categoria: "Lazer", limite: 700 }, { categoria: "Assinaturas", limite: 250 },
          { categoria: "Outros", limite: 900 },
        ],
      },
      mei: {
        titular: "Empresa Demonstração MEI",
        saldo: 32800,
        fatura: 3150,
        orcamentos: [
          { categoria: "Moradia", limite: 0 }, { categoria: "Alimentação", limite: 700 },
          { categoria: "Transporte", limite: 1400 }, { categoria: "Saúde", limite: 200 },
          { categoria: "Lazer", limite: 250 }, { categoria: "Assinaturas", limite: 1800 },
          { categoria: "Outros", limite: 1200 },
        ],
      },
    }
    const cenario = cenarios[tipo]
    if (!cenario) return setAviso({ tipo: "error", texto: "Selecione um cenário de demonstração válido." })

    const c = JSON.parse(JSON.stringify(DADOS_INICIAIS))
    const data = hoje()
    c.conta.titular = cenario.titular
    c.conta.saldo = cenario.saldo
    c.conta.faturaAtual = cenario.fatura
    c.orcamentos = cenario.orcamentos
    c.metasFinanceiras = [
      { id: "META-DEMO-1", nome: "Reserva de emergência", saldoAtual: 3500, valorAlvo: 10000, prazo: "" },
      { id: "META-DEMO-2", nome: "Objetivo pessoal", saldoAtual: 1200, valorAlvo: 5000, prazo: "" },
    ]
    c.contasRecorrentes = [
      { id: "REC-DEMO-1", descricao: "Moradia / aluguel", valor: tipo === "mei" ? 0 : 1800, diaVencimento: 8, categoria: "Moradia", ativa: tipo !== "mei", ultimoPagamento: "" },
      { id: "REC-DEMO-2", descricao: "Internet e serviços", valor: 159.9, diaVencimento: 15, categoria: "Assinaturas", ativa: true, ultimoPagamento: "" },
      { id: "REC-DEMO-3", descricao: "Energia", valor: 245.5, diaVencimento: 22, categoria: "Moradia", ativa: true, ultimoPagamento: "" },
    ]
    c.transacoes = [
      { id: txId(), data, descricao: "Compra em supermercado", categoria: "Saída", modalidade: "Débito", valor: 486.2, categoriaOrcamento: "Alimentação" },
      { id: txId(), data, descricao: "Conta de energia", categoria: "Saída", modalidade: "Boleto", valor: 245.5, categoriaOrcamento: "Moradia" },
      { id: txId(), data, descricao: "Transporte por aplicativo", categoria: "Saída", modalidade: "Pix", valor: 72.8, categoriaOrcamento: "Transporte" },
      { id: txId(), data, descricao: "Recebimento demonstrativo", categoria: "Entrada", modalidade: "Pix", valor: 3200 },
    ]
    c.cenarioDemo = tipo
    salvar(c, `Cenário ${tipo === "mei" ? "MEI" : tipo} carregado. Os dados locais anteriores foram substituídos.`, false)
  }

  return {
    dados,
    aviso,
    setAviso,
    recibosEmailPendentes,
    removerReciboEmailPendente,
    processarTransacao,
    cadastrarCartao,
    alternarBloqueio,
    pagarFatura,
    pagarDDA,
    importarFatura,
    movimentarCaixinha,
    criarCaixinha,
    alternarOpenFinance,
    contratarConsorcio,
    registrarEmprestimoSimulado,
    depositarSaldo,
    ajustarLimite,
    processarLoteCNAB,
    zerarParaNovaSimulacao,
    definirOrcamento,
    criarMetaFinanceira,
    aportarMetaFinanceira,
    adicionarContaRecorrente,
    alternarContaRecorrente,
    removerContaRecorrente,
    pagarContaRecorrente,
    carregarCenarioDemo,
  }
}



