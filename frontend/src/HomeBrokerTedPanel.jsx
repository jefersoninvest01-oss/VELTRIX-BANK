import { useEffect, useRef, useState } from "react"
import { calcularProventoDemonstrativo, validarQuantidadeOrdem } from "./homeBrokerUtils"

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:3001").replace(/\/+$/, "")
const PERIODOS_GRAFICO = {
  "1D": { candles: 24, marcadores: ["09:00", "11:00", "13:00", "15:00", "17:00"] },
  "1S": { candles: 28, marcadores: ["-6d", "-4d", "-2d", "-1d", "Hoje"] },
  "1M": { candles: 30, marcadores: ["-30d", "-21d", "-14d", "-7d", "Hoje"] },
}

function gerarCandlesDemonstrativos(ativo, periodo) {
  const historico = ativo.historico?.length ? ativo.historico : [ativo.preco]
  const quantidade = PERIODOS_GRAFICO[periodo].candles
  const amplitude = ativo.preco * (periodo === "1D" ? 0.001 : periodo === "1S" ? 0.002 : 0.003)
  const semente = [...ativo.ticker].reduce((total, letra) => total + letra.charCodeAt(0), periodo.length * 31)
  let fechamentoAnterior = historico[0]

  return Array.from({ length: quantidade }, (_, indice) => {
    const progresso = indice / Math.max(1, quantidade - 1)
    const posicaoHistorico = progresso * (historico.length - 1)
    const indiceBase = Math.floor(posicaoHistorico)
    const fracaoBase = posicaoHistorico - indiceBase
    const base = historico[indiceBase] + ((historico[Math.min(indiceBase + 1, historico.length - 1)] - historico[indiceBase]) * fracaoBase)
    const ruido = Math.sin((indice + 1) * 2.17 + semente) * 0.68 + Math.cos((indice + semente) * 0.91) * 0.32
    const abertura = fechamentoAnterior
    const fechamento = indice === quantidade - 1 ? ativo.preco : Math.max(0.01, base + ruido * amplitude)
    const pavio = amplitude * (0.25 + (Math.abs(Math.sin(indice + semente)) * 0.55))
    const candle = {
      abertura,
      fechamento,
      maxima: Math.max(abertura, fechamento) + pavio,
      minima: Math.max(0.01, Math.min(abertura, fechamento) - pavio),
    }
    fechamentoAnterior = fechamento
    return candle
  })
}

function formatarPrecoGrafico(valor, moeda) {
  if (moeda === "USD") return `US$ ${valor.toFixed(2)}`
  return `R$ ${valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function formatarRotuloTempo(timestamp, periodo) {
  const data = new Date(timestamp * 1000)
  if (periodo === "1D") {
    return data.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
  }
  return data.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })
}

function formatarHorarioCotacao(valor) {
  if (valor == null || valor === "") return null

  const numero = Number(valor)
  const timestampNumerico = typeof valor === "number" || /^\d{10,13}$/.test(String(valor))
  const data = timestampNumerico
    ? new Date(numero < 1_000_000_000_000 ? numero * 1000 : numero)
    : new Date(valor)

  if (Number.isNaN(data.getTime())) return null
  return data.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "medium" })
}

const ATIVOS_INICIAIS_B3 = [
  { ticker: "PETR4", nome: "Petrobras PN", setor: "Petróleo & Gás", tipoAtivo: "ACAO", bolsa: "B3", moeda: "BRL", preco: 38.45, varDia: 1.42, historico: [37.9, 38.05, 38.12, 38.0, 38.28, 38.45] },
  { ticker: "VALE3", nome: "Vale ON", setor: "Mineração", tipoAtivo: "ACAO", bolsa: "B3", moeda: "BRL", preco: 61.90, varDia: 0.85, historico: [61.3, 61.45, 61.2, 61.6, 61.75, 61.9] },
  { ticker: "ITUB4", nome: "Itaú Unibanco PN", setor: "Financeiro", tipoAtivo: "ACAO", bolsa: "B3", moeda: "BRL", preco: 35.20, varDia: -0.62, historico: [35.55, 35.5, 35.43, 35.35, 35.3, 35.2] },
  { ticker: "BBAS3", nome: "Banco do Brasil ON", setor: "Financeiro", tipoAtivo: "ACAO", bolsa: "B3", moeda: "BRL", preco: 28.75, varDia: -1.05, historico: [29.05, 29.0, 28.92, 28.86, 28.82, 28.75] },
  { ticker: "WEGE3", nome: "WEG ON", setor: "Bens Industriais", tipoAtivo: "ACAO", bolsa: "B3", moeda: "BRL", preco: 54.30, varDia: 2.15, historico: [53.1, 53.4, 53.6, 53.9, 54.1, 54.3] },
  { ticker: "MXRF11", nome: "Maxi Renda FII", setor: "Fundo Imobiliário", tipoAtivo: "FII", bolsa: "B3", moeda: "BRL", preco: 10.18, varDia: 0.30, historico: [10.14, 10.15, 10.15, 10.16, 10.17, 10.18] },
  { ticker: "IVVB11", nome: "iShares S&P 500 ETF", setor: "Índice Global", tipoAtivo: "ETF", bolsa: "B3", moeda: "BRL", preco: 342.50, varDia: -0.24, historico: [343.6, 343.4, 343.2, 343.0, 342.8, 342.5] },
]

const ATIVOS_INTERNACIONAIS = [
  { ticker: "NVDA", nome: "NVIDIA Corp.", setor: "Semicondutores & IA", tipoAtivo: "ACAO", bolsa: "NASDAQ", moeda: "USD", preco: 138.40, varDia: 3.18, historico: [134.1, 135.2, 136.0, 136.8, 137.5, 138.4] },
  { ticker: "AAPL", nome: "Apple Inc.", setor: "Tecnologia", tipoAtivo: "ACAO", bolsa: "NASDAQ", moeda: "USD", preco: 229.80, varDia: -0.55, historico: [231.3, 231.0, 230.5, 230.2, 230.0, 229.8] },
  { ticker: "MSFT", nome: "Microsoft Corp.", setor: "Cloud & Software", tipoAtivo: "ACAO", bolsa: "NASDAQ", moeda: "USD", preco: 428.50, varDia: 1.12, historico: [423.8, 424.9, 425.6, 426.4, 427.3, 428.5] },
  { ticker: "AMZN", nome: "Amazon.com Inc.", setor: "E-Commerce & AWS", tipoAtivo: "ACAO", bolsa: "NASDAQ", moeda: "USD", preco: 204.20, varDia: 1.65, historico: [200.8, 201.5, 202.1, 202.9, 203.5, 204.2] },
  { ticker: "SPY", nome: "SPDR S&P 500 ETF", setor: "ETF Índice EUA", tipoAtivo: "ETF", bolsa: "NYSE", moeda: "USD", preco: 594.60, varDia: -0.18, historico: [595.9, 595.6, 595.2, 595.0, 594.8, 594.6] },
]

const PTAX_USD = 5.75
const CARTEIRA_DEMO_STORAGE_KEY = "veltrix_home_broker_demo"
const CARTEIRA_DEMO_INICIAL = {
  PETR4: { qtd: 50, pm: 36.20 },
  MXRF11: { qtd: 120, pm: 10.05 },
  NVDA: { qtd: 5, pm: 128.00 },
}

function validarCarteiraPersistida(carteira) {
  return carteira &&
    typeof carteira === "object" &&
    !Array.isArray(carteira) &&
    Object.entries(carteira).every(([ticker, posicao]) =>
      /^[A-Z0-9]+$/.test(ticker) &&
      posicao &&
      Number.isInteger(posicao.qtd) &&
      posicao.qtd > 0 &&
      Number.isFinite(posicao.pm) &&
      posicao.pm > 0
    )
}

function validarHistoricoProventos(proventos) {
  return Array.isArray(proventos) && proventos.every((provento) =>
    typeof provento.ticker === "string" &&
    Number.isInteger(provento.quantidade) &&
    provento.quantidade > 0 &&
    Number.isFinite(provento.valorPorUnidade) &&
    provento.valorPorUnidade > 0 &&
    Number.isFinite(provento.valorBRL) &&
    provento.valorBRL > 0 &&
    typeof provento.dataHora === "string"
  )
}

function carregarCarteiraDemonstrativa() {
  try {
    const salvo = localStorage.getItem(CARTEIRA_DEMO_STORAGE_KEY)
    if (!salvo) return { carteira: CARTEIRA_DEMO_INICIAL, proventos: [], erro: "" }

    const dadosSalvos = JSON.parse(salvo)
    if (!validarCarteiraPersistida(dadosSalvos?.carteira) || !validarHistoricoProventos(dadosSalvos?.proventos)) {
      return {
        carteira: CARTEIRA_DEMO_INICIAL,
        proventos: [],
        erro: "A carteira demonstrativa salva está inválida; as posições de exemplo foram carregadas.",
      }
    }

    return { carteira: dadosSalvos.carteira, proventos: dadosSalvos.proventos, erro: "" }
  } catch (error) {
    console.error("Falha ao carregar a carteira demonstrativa local:", error)
    return {
      carteira: CARTEIRA_DEMO_INICIAL,
      proventos: [],
      erro: "Não foi possível recuperar a carteira demonstrativa salva neste navegador.",
    }
  }
}

const DATA_INICIAL_TED = (() => {
  const data = new Date()
  data.setMinutes(data.getMinutes() - data.getTimezoneOffset())
  return data.toISOString().slice(0, 10)
})()

export default function HomeBrokerTedPanel({ saldo = 0, onOperacao, onDepositar, onNotificar, formatarMoeda }) {
  const [mercado, setMercado] = useState("B3")
  const [listaB3, setListaB3] = useState(ATIVOS_INICIAIS_B3)
  const listaIntl = ATIVOS_INTERNACIONAIS
  const [tickerSel, setTickerSel] = useState("PETR4")
  const [statusMercado, setStatusMercado] = useState("Cotações demonstrativas; use Atualizar cotações para consultar a fonte B3.")
  const [tipoGrafico, setTipoGrafico] = useState("CANDLE")
  const [periodoGrafico, setPeriodoGrafico] = useState("1D")
  const [dadosHistorico, setDadosHistorico] = useState(null)
  const [contadorAtualizacao, setContadorAtualizacao] = useState(0)

  const [tipoOrdem, setTipoOrdem] = useState("A Mercado")
  const [modoB3, setModoB3] = useState("FRACIONARIO")
  const [qtd, setQtd] = useState(10)
  const [estadoCarteiraInicial] = useState(carregarCarteiraDemonstrativa)
  const [carteira, setCarteira] = useState(estadoCarteiraInicial.carteira)
  const [proventosSimulados, setProventosSimulados] = useState(estadoCarteiraInicial.proventos)
  const [proventosUnitarios, setProventosUnitarios] = useState({})
  const erroCarteiraAvisado = useRef(false)
  const erroPersistenciaAvisado = useRef(false)
  const [notaCorretagem, setNotaCorretagem] = useState(null)

  // TED Interbancária SPB / STR
  const [bancoDestino, setBancoDestino] = useState("341 - Itaú Unibanco S.A.")
  const [agenciaTed, setAgenciaTed] = useState("0001")
  const [contaTed, setContaTed] = useState("")
  const [docFavorecido, setDocFavorecido] = useState("")
  const [favorecido, setFavorecido] = useState("")
  const [finalidadeSpb, setFinalidadeSpb] = useState("00010 - Crédito em Conta Corrente")
  const [valorTed, setValorTed] = useState("")
  const [dataAgendamento, setDataAgendamento] = useState(DATA_INICIAL_TED)
  const [protocoloStr, setProtocoloStr] = useState(null)

  const listaAtual = mercado === "B3" ? listaB3 : listaIntl
  const ativoSel = listaAtual.find((a) => a.ticker === tickerSel) || listaAtual[0]
  const acaoB3Selecionada = mercado === "B3" && ativoSel.tipoAtivo === "ACAO"
  const horarioCotacaoAtual = formatarHorarioCotacao(ativoSel.horarioMercado)

  useEffect(() => {
    if (!estadoCarteiraInicial.erro || erroCarteiraAvisado.current) return
    onNotificar?.("error", estadoCarteiraInicial.erro)
    erroCarteiraAvisado.current = true
  }, [estadoCarteiraInicial, onNotificar])

  useEffect(() => {
    try {
      localStorage.setItem(
        CARTEIRA_DEMO_STORAGE_KEY,
        JSON.stringify({ carteira, proventos: proventosSimulados })
      )
    } catch (error) {
      console.error("Falha ao salvar a carteira demonstrativa local:", error)
      if (!erroPersistenciaAvisado.current) {
        onNotificar?.("error", "Não foi possível salvar as posições demonstrativas neste navegador.")
        erroPersistenciaAvisado.current = true
      }
    }
  }, [carteira, proventosSimulados, onNotificar])

  async function sincronizarCotacoesB3() {
    if (mercado !== "B3") {
      setStatusMercado("Cotações internacionais ainda são demonstrativas; a fonte configurada cobre a B3.")
      return
    }

    setStatusMercado("Consultando cotações na brapi.dev...")
    try {
      const resposta = await fetch(`${API_BASE_URL}/api/market/quotes`)
      const json = await resposta.json()
      if (!resposta.ok) throw new Error(json.erro || `A API respondeu com status ${resposta.status}.`)
      if (!Array.isArray(json?.resultados) || !json.resultados.length) throw new Error("A resposta da fonte não contém cotações.")

      setListaB3((prev) =>
        prev.map((item) => {
          const real = json.resultados.find((resultado) => resultado.ticker === item.ticker)
          const novoPreco = Number(real?.preco)
          if (Number.isFinite(novoPreco) && novoPreco > 0) {
            const variacao = Number(real.variacaoPercentual)
            return {
              ...item,
              preco: novoPreco,
              varDia: Number.isFinite(variacao) ? variacao : item.varDia,
              fonte: "brapi.dev",
              horarioMercado: real.horarioMercado || null,
              historico: [...item.historico.slice(1), novoPreco],
            }
          }
          return item
        })
      )
      const horario = new Date(json.consultadoEm || Date.now()).toLocaleTimeString("pt-BR")
      setStatusMercado(`Consulta brapi.dev • ${horario}. Cotações podem ter atraso; não é streaming em tempo real.`)
      setContadorAtualizacao((contador) => contador + 1)
    } catch (error) {
      const detalhe = error instanceof Error ? error.message : "Falha desconhecida."
      setStatusMercado(`${detalhe} Mantendo os últimos valores disponíveis; não simulamos atualização de mercado.`)
    }
  }

  useEffect(() => {
    let cancelado = false
    const chave = `${mercado}:${tickerSel}:${periodoGrafico}`

    if (mercado !== "B3") {
      void Promise.resolve().then(() => {
        if (!cancelado) {
          setDadosHistorico({
            chave,
            candles: null,
            status: "Histórico internacional indisponível na fonte atual; gráfico demonstrativo.",
          })
        }
      })
      return () => {
        cancelado = true
      }
    }

    async function carregarHistorico() {
      try {
        const parametros = new URLSearchParams({ symbol: tickerSel, period: periodoGrafico })
        const resposta = await fetch(`${API_BASE_URL}/api/market/history?${parametros}`)
        const json = await resposta.json()
        if (!resposta.ok) throw new Error(json.erro || `A API respondeu com status ${resposta.status}.`)

        const candles = Array.isArray(json.candles)
          ? json.candles.map((candle) => ({
              timestamp: Number(candle.timestamp),
              abertura: Number(candle.open),
              maxima: Number(candle.high),
              minima: Number(candle.low),
              fechamento: Number(candle.close),
            })).filter((candle) =>
              Number.isFinite(candle.timestamp) &&
              [candle.abertura, candle.maxima, candle.minima, candle.fechamento].every((valor) => Number.isFinite(valor) && valor > 0)
            )
          : []
        if (!candles.length) throw new Error("A fonte não retornou candles OHLC válidos.")

        if (!cancelado) {
          setDadosHistorico({
            chave,
            candles,
            status: `OHLC da brapi.dev · intervalo ${json.intervalo} · ${candles.length} candles. Dados podem ter atraso; sem streaming.`,
          })
        }
      } catch (error) {
        const detalhe = error instanceof Error ? error.message : "Falha desconhecida."
        if (!cancelado) {
          setDadosHistorico({
            chave,
            candles: null,
            status: `Histórico real indisponível: ${detalhe} Exibindo gráfico demonstrativo.`,
          })
        }
      }
    }

    void carregarHistorico()
    return () => {
      cancelado = true
    }
  }, [mercado, tickerSel, periodoGrafico, contadorAtualizacao])

  const precoUnitarioBRL = ativoSel.moeda === "USD" ? ativoSel.preco * PTAX_USD : ativoSel.preco
  const subtotalBRL = precoUnitarioBRL * Number(qtd || 0)
  const emolumentosB3 = ativoSel.bolsa === "B3" ? subtotalBRL * 0.0003 : 0
  const totalOrdemBRL = subtotalBRL + emolumentosB3

  function comprarAtivo() {
    const quantidade = Number(qtd)
    const validacao = validarQuantidadeOrdem({
      mercado,
      tipoAtivo: ativoSel.tipoAtivo,
      modoB3,
      quantidade,
    })
    if (!validacao.valido) return onNotificar?.("error", validacao.erro)
    if (totalOrdemBRL <= 0) return
    if (saldo < totalOrdemBRL) {
      return onNotificar?.("error", "Saldo insuficiente para realizar esta compra simulada.")
    }
    if (!onOperacao) return onNotificar?.("error", "Operações de compra estão indisponíveis.")

    onOperacao(
      {
        descricao: `Compra simulada ${ativoSel.bolsa}: ${quantidade}x ${ativoSel.ticker} (${tipoOrdem})`,
        valor: Number(totalOrdemBRL.toFixed(2)),
        modalidade: "Home Broker",
      },
      `Compra simulada de ${quantidade}x ${ativoSel.ticker} registrada no ambiente Veltrix.`
    )

    setCarteira((prev) => {
      const atual = prev[ativoSel.ticker] || { qtd: 0, pm: ativoSel.preco }
      const novaQtd = atual.qtd + quantidade
      const novoPm = (atual.qtd * atual.pm + quantidade * ativoSel.preco) / novaQtd
      return { ...prev, [ativoSel.ticker]: { qtd: novaQtd, pm: Number(novoPm.toFixed(2)) } }
    })

    setNotaCorretagem({
      numero: `NC-${Date.now().toString().slice(-7)}`,
      operacao: "COMPRA",
      bolsa: ativoSel.bolsa,
      ticker: ativoSel.ticker,
      qtd: quantidade,
      precoUnit: ativoSel.preco,
      moeda: ativoSel.moeda,
      taxasB3: emolumentosB3,
      totalBRL: totalOrdemBRL,
      liquidacao: "Simulação local; sem liquidação em bolsa",
    })
  }

  function venderAtivo() {
    const quantidade = Number(qtd)
    const posAtual = carteira[ativoSel.ticker]?.qtd || 0
    const validacao = validarQuantidadeOrdem({
      mercado,
      tipoAtivo: ativoSel.tipoAtivo,
      modoB3,
      quantidade,
    })
    if (!validacao.valido || posAtual < quantidade || !onDepositar) {
      return onNotificar?.("error", validacao.erro || "Posição insuficiente para esta venda simulada.")
    }

    const liquidoVendaBRL = Math.max(0, subtotalBRL - emolumentosB3)
    onDepositar(
      Number(liquidoVendaBRL.toFixed(2)),
      `Venda ${ativoSel.bolsa}: ${quantidade}x ${ativoSel.ticker} (CBLC)`,
      "Home Broker",
    )

    setCarteira((prev) => {
      const restante = posAtual - quantidade
      if (restante <= 0) {
        const copia = { ...prev }
        delete copia[ativoSel.ticker]
        return copia
      }
      return { ...prev, [ativoSel.ticker]: { ...prev[ativoSel.ticker], qtd: restante } }
    })

    setNotaCorretagem({
      numero: `NC-${Date.now().toString().slice(-7)}`,
      operacao: "VENDA",
      bolsa: ativoSel.bolsa,
      ticker: ativoSel.ticker,
      qtd: quantidade,
      precoUnit: ativoSel.preco,
      moeda: ativoSel.moeda,
      taxasB3: emolumentosB3,
      totalBRL: liquidoVendaBRL,
      liquidacao: "Simulação local; sem liquidação em bolsa",
    })
  }

  function simularProvento(ticker, posicao) {
    const ativo = [...listaB3, ...listaIntl].find((item) => item.ticker === ticker)
    if (!ativo || !posicao || !onDepositar) {
      return onNotificar?.("error", "Não foi possível preparar o crédito demonstrativo deste ativo.")
    }

    const valorPorUnidade = Number(proventosUnitarios[ticker])
    const provento = calcularProventoDemonstrativo({
      quantidade: posicao.qtd,
      valorPorUnidade,
      moeda: ativo.moeda,
      cambioBRL: PTAX_USD,
    })
    if (!provento.valido) return onNotificar?.("error", provento.erro)

    const valorUnitarioFormatado = valorPorUnidade.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    onDepositar(
      provento.valorBRL,
      `Provento demonstrativo ${ticker}: ${posicao.qtd} un. × ${ativo.moeda} ${valorUnitarioFormatado}`,
      "Home Broker",
    )
    setProventosSimulados((anteriores) => [
      {
        id: `PROV-${Date.now()}`,
        ticker,
        quantidade: posicao.qtd,
        valorPorUnidade,
        moeda: ativo.moeda,
        valorBRL: provento.valorBRL,
        dataHora: new Date().toLocaleString("pt-BR"),
      },
      ...anteriores,
    ].slice(0, 100))
  }

  function enviarTed(e) {
    e.preventDefault()
    const val = Number(String(valorTed).replace(",", "."))
    if (!Number.isFinite(val) || val <= 0) {
      return onNotificar?.("error", "Informe um valor válido para a TED simulada.")
    }
    if (val > saldo) return onNotificar?.("error", "Saldo insuficiente para esta TED simulada.")
    if (!onOperacao) return onNotificar?.("error", "Operações de TED estão indisponíveis.")

    const idStr = `SIM-STR-${Date.now().toString().slice(-10)}`
    onOperacao(
      {
        descricao: `TED simulada (${bancoDestino.slice(0, 3)}) ${favorecido} • CPF/CNPJ ${docFavorecido} • Ag ${agenciaTed} Cc ${contaTed}`,
        valor: val,
        modalidade: "TED",
      },
      `TED simulada registrada no ambiente Veltrix (Protocolo ${idStr}).`
    )
    setProtocoloStr({
      id: idStr,
      favorecido,
      documento: docFavorecido,
      banco: bancoDestino,
      valor: val,
      finalidade: finalidadeSpb,
      data: dataAgendamento,
    })
    setFavorecido("")
    setValorTed("")
  }

  const isAlta = ativoSel.varDia >= 0
  const chaveHistoricoAtual = `${mercado}:${tickerSel}:${periodoGrafico}`
  const historicoAtual = dadosHistorico?.chave === chaveHistoricoAtual ? dadosHistorico : null
  const candles = historicoAtual?.candles || gerarCandlesDemonstrativos(ativoSel, periodoGrafico)
  const marcadoresGrafico = historicoAtual?.candles
    ? Array.from({ length: 5 }, (_, indice) => {
        const indiceCandle = Math.round((indice * (candles.length - 1)) / 4)
        return {
          rotulo: formatarRotuloTempo(candles[indiceCandle].timestamp, periodoGrafico),
          indiceCandle,
        }
      })
    : PERIODOS_GRAFICO[periodoGrafico].marcadores.map((rotulo, indice, marcadores) => ({
        rotulo,
        indiceCandle: (indice * (candles.length - 1)) / (marcadores.length - 1),
      }))
  const statusGrafico = historicoAtual?.status || (
    mercado === "B3"
      ? "Consultando histórico; prévia demonstrativa enquanto carrega."
      : "Histórico internacional indisponível na fonte atual; gráfico demonstrativo."
  )
  const chartWidth = 900
  const chartHeight = 320
  const chartLeft = 94
  const chartRight = 18
  const chartTop = 18
  const chartBottom = 42
  const plotWidth = chartWidth - chartLeft - chartRight
  const plotHeight = chartHeight - chartTop - chartBottom
  const menorPreco = Math.min(...candles.map((candle) => candle.minima))
  const maiorPreco = Math.max(...candles.map((candle) => candle.maxima))
  const margemPreco = Math.max((maiorPreco - menorPreco) * 0.12, ativoSel.preco * 0.001)
  const escalaMin = menorPreco - margemPreco
  const escalaMax = maiorPreco + margemPreco
  const yPreco = (valor) => chartTop + ((escalaMax - valor) / (escalaMax - escalaMin)) * plotHeight
  const pontosLinha = candles
    .map((candle, indice) => `${chartLeft + ((indice + 0.5) * plotWidth) / candles.length},${yPreco(candle.fechamento)}`)
    .join(" ")
  const variacaoMercado = listaAtual.reduce(
    (contagem, ativo) => {
      if (ativo.varDia > 0) contagem.altas += 1
      else if (ativo.varDia < 0) contagem.baixas += 1
      else contagem.estaveis += 1
      return contagem
    },
    { altas: 0, baixas: 0, estaveis: 0 }
  )
  const maioresAltas = [...listaAtual].sort((a, b) => b.varDia - a.varDia).filter((ativo) => ativo.varDia > 0).slice(0, 4)
  const maioresBaixas = [...listaAtual].sort((a, b) => a.varDia - b.varDia).filter((ativo) => ativo.varDia < 0).slice(0, 4)
  const maiorVariacao = Math.max(1, ...listaAtual.map((ativo) => Math.abs(ativo.varDia)))

  return (
    <div>
      <div
        className="card"
        style={{
          marginBottom: "24px",
          background: "linear-gradient(135deg, #090d16 0%, #0f172a 58%, #0052cc 100%)",
          color: "#ffffff",
          border: "1px solid rgba(125, 211, 252, 0.3)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <div style={{ fontSize: "12px", color: "#7dd3fc", fontWeight: 700 }}>
              HOME BROKER • SIMULAÇÃO LOCAL, SEM CONEXÃO COM BOLSAS
            </div>
            <div style={{ fontSize: "22px", fontWeight: 700, marginTop: "4px" }}>
              Ações, ETFs e carteira demonstrativa
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <span role="status" style={{ fontSize: "12px", color: "#bae6fd" }}>{statusMercado}</span>
            <button type="button" className="btn btn-navy" onClick={() => void sincronizarCotacoesB3()}>
              Consultar cotações B3
            </button>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "end", gap: "12px", flexWrap: "wrap", marginTop: "18px" }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label style={{ color: "#ffffff" }}>Mercado</label>
            <div style={{ display: "flex", gap: "6px" }}>
              {["B3", "Internacional"].map((nomeMercado) => {
                const valorMercado = nomeMercado === "B3" ? "B3" : "INTL"
                return (
                  <button
                    key={valorMercado}
                    type="button"
                    className="btn btn-navy"
                    aria-pressed={mercado === valorMercado}
                    onClick={() => {
                      setMercado(valorMercado)
                      setTickerSel((valorMercado === "B3" ? listaB3 : listaIntl)[0].ticker)
                    }}
                  >
                    {nomeMercado}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 0, minWidth: "220px" }}>
            <label style={{ color: "#ffffff" }}>Ativo</label>
            <select value={ativoSel.ticker} onChange={(event) => setTickerSel(event.target.value)}>
              {listaAtual.map((ativo) => (
                <option key={ativo.ticker} value={ativo.ticker}>
                  {ativo.ticker} — {ativo.nome}
                </option>
              ))}
            </select>
          </div>
          <div style={{ fontSize: "13px", color: "#ffffff" }}>
            <strong>{ativoSel.moeda === "USD" ? `US$ ${ativoSel.preco.toFixed(2)}` : formatarMoeda(ativoSel.preco)}</strong>
            <span style={{ marginLeft: "8px", color: isAlta ? "#6ee7b7" : "#fda4af" }}>
              {ativoSel.varDia >= 0 ? "+" : ""}{ativoSel.varDia.toFixed(2)}%
            </span>
            <div style={{ fontSize: "11px", color: "#bae6fd", marginTop: "4px" }}>
              {ativoSel.fonte === "brapi.dev"
                ? `Fonte brapi.dev · ${horarioCotacaoAtual ? `horário da cotação: ${horarioCotacaoAtual}` : "horário da cotação não informado"} · pode haver atraso`
                : "Valor demonstrativo · sem cotação externa conectada"}
            </div>
            {ativoSel.moeda === "USD" && (
              <div style={{ fontSize: "11px", color: "#bae6fd", marginTop: "4px" }}>
                Câmbio demonstrativo: US$ 1 = {formatarMoeda(PTAX_USD)}
              </div>
            )}
          </div>
        </div>

        <section className="broker-chart-panel"         aria-label={`Gráfico técnico de ${ativoSel.ticker}`}>
          <div className="broker-chart-toolbar">
            <div className="broker-chart-heading">
              <strong>Gráfico técnico · {ativoSel.ticker}</strong>
              <span>{statusGrafico}</span>
            </div>
            <div className="broker-chart-controls">
              <div className="broker-segmented" role="group" aria-label="Tipo de gráfico">
                <button type="button" aria-pressed={tipoGrafico === "CANDLE"} onClick={() => setTipoGrafico("CANDLE")}>Candles</button>
                <button type="button" aria-pressed={tipoGrafico === "LINHA"} onClick={() => setTipoGrafico("LINHA")}>Linha</button>
              </div>
              <div className="broker-segmented" role="group" aria-label="Período demonstrativo">
                {Object.keys(PERIODOS_GRAFICO).map((periodo) => (
                  <button key={periodo} type="button" aria-pressed={periodoGrafico === periodo} onClick={() => setPeriodoGrafico(periodo)}>
                    {periodo}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="broker-chart-scroll">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              role="img"
              aria-label={`${tipoGrafico === "CANDLE" ? "Candlestick" : "Linha"} de ${ativoSel.ticker}, período ${periodoGrafico}`}
              className="broker-chart-svg"
            >
              <defs>
                <linearGradient id="broker-line-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={isAlta ? "#34d399" : "#fb7185"} stopOpacity="0.22" />
                  <stop offset="100%" stopColor={isAlta ? "#34d399" : "#fb7185"} stopOpacity="0" />
                </linearGradient>
              </defs>
              {Array.from({ length: 5 }, (_, indice) => {
                const y = chartTop + (plotHeight * indice) / 4
                const preco = escalaMax - ((escalaMax - escalaMin) * indice) / 4
                return (
                  <g key={`grid-${indice}`}>
                    <line x1={chartLeft} x2={chartWidth - chartRight} y1={y} y2={y} className="broker-chart-gridline" />
                    <text x={chartLeft - 12} y={y + 4} textAnchor="end" className="broker-chart-axis-label">
                      {formatarPrecoGrafico(preco, ativoSel.moeda)}
                    </text>
                  </g>
                )
              })}
              {marcadoresGrafico.map(({ rotulo, indiceCandle }, indice) => {
                const x = chartLeft + ((indiceCandle + 0.5) * plotWidth) / candles.length
                return (
                  <g key={`${rotulo}-${indice}`}>
                    <line x1={x} x2={x} y1={chartTop} y2={chartHeight - chartBottom} className="broker-chart-gridline broker-chart-gridline-vertical" />
                    <text x={x} y={chartHeight - 12} textAnchor="middle" className="broker-chart-axis-label">{rotulo}</text>
                  </g>
                )
              })}
              {tipoGrafico === "CANDLE" ? (
                candles.map((candle, indice) => {
                  const slot = plotWidth / candles.length
                  const x = chartLeft + (indice + 0.5) * slot
                  const corpoTopo = yPreco(Math.max(candle.abertura, candle.fechamento))
                  const corpoBase = yPreco(Math.min(candle.abertura, candle.fechamento))
                  const candleAlta = candle.fechamento >= candle.abertura
                  const cor = candleAlta ? "#34d399" : "#fb7185"
                  return (
                    <g key={`candle-${indice}`} aria-hidden="true">
                      <line x1={x} x2={x} y1={yPreco(candle.maxima)} y2={yPreco(candle.minima)} stroke={cor} strokeWidth="1.5" />
                      <rect
                        x={x - Math.min(7, slot * 0.32)}
                        y={corpoTopo}
                        width={Math.min(14, slot * 0.64)}
                        height={Math.max(2, corpoBase - corpoTopo)}
                        fill={candleAlta ? cor : "#0b1220"}
                        stroke={cor}
                        strokeWidth="1.5"
                        rx="1"
                      />
                    </g>
                  )
                })
              ) : (
                <>
                  <polygon
                    points={`${chartLeft + plotWidth / (candles.length * 2)},${chartHeight - chartBottom} ${pontosLinha} ${chartLeft + plotWidth - plotWidth / (candles.length * 2)},${chartHeight - chartBottom}`}
                    fill="url(#broker-line-fill)"
                  />
                  <polyline points={pontosLinha} fill="none" stroke={isAlta ? "#34d399" : "#fb7185"} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                </>
              )}
            </svg>
          </div>
          <div className="broker-chart-footer">
            <span><i aria-hidden="true" className={isAlta ? "broker-dot broker-dot-up" : "broker-dot broker-dot-down"} />{isAlta ? "Movimento positivo" : "Movimento negativo"} no recorte diário</span>
            <span>{historicoAtual?.candles ? "Candles fornecidos pela brapi.dev; podem ter atraso e não são streaming em tempo real." : "Candles sintéticos para demonstração; sem cotação oficial."}</span>
          </div>
        </section>
      </div>

      <section className="card market-radar" aria-label="Sensor demonstrativo do mercado">
        <div className="market-radar-header">
          <div>
            <div className="section-title" style={{ marginBottom: "4px" }}>
              <span>Radar de mercado</span>
              <span className="badge badge-in">
                {mercado === "B3" ? "B3" : "Internacional"} · {mercado === "B3" && listaB3.some((ativo) => ativo.fonte === "brapi.dev") ? "brapi.dev" : "Demonstrativo"}
              </span>
            </div>
            <p>Maiores variações da lista selecionada; não são sinais ou recomendações de investimento.</p>
          </div>
          <div className="market-radar-counts" aria-label={`${variacaoMercado.altas} altas, ${variacaoMercado.baixas} baixas, ${variacaoMercado.estaveis} estáveis`}>
            <span className="market-count-up">▲ {variacaoMercado.altas} altas</span>
            <span className="market-count-down">▼ {variacaoMercado.baixas} baixas</span>
            <span className="market-count-flat">● {variacaoMercado.estaveis} estáveis</span>
          </div>
        </div>
        <div className="market-radar-columns">
          {[{ titulo: "Maiores altas", ativos: maioresAltas, alta: true }, { titulo: "Maiores baixas", ativos: maioresBaixas, alta: false }].map((grupo) => (
            <div className="market-movers" key={grupo.titulo}>
              <h4 className={grupo.alta ? "market-movers-title market-count-up" : "market-movers-title market-count-down"}>{grupo.titulo}</h4>
              {grupo.ativos.length ? grupo.ativos.map((ativo) => (
                <div className="market-mover-row" key={ativo.ticker}>
                  <div className="market-mover-identity">
                    <strong>{ativo.ticker}</strong>
                    <span>{ativo.nome}</span>
                  </div>
                  <div className="market-mover-quote">
                    <span>{formatarPrecoGrafico(ativo.preco, ativo.moeda)}</span>
                    <strong className={grupo.alta ? "market-count-up" : "market-count-down"}>
                      {ativo.varDia > 0 ? "+" : ""}{ativo.varDia.toFixed(2)}%
                    </strong>
                  </div>
                  <div className="market-mover-track" aria-hidden="true">
                    <span className={grupo.alta ? "market-mover-bar market-mover-bar-up" : "market-mover-bar market-mover-bar-down"} style={{ width: `${Math.max(6, (Math.abs(ativo.varDia) / maiorVariacao) * 100)}%` }} />
                  </div>
                </div>
              )) : <p className="market-movers-empty">Sem ativos neste grupo.</p>}
            </div>
          ))}
        </div>
      </section>

      <div className="dashboard-grid">
        <div className="card">
          <div className="section-title">
            <span>Simular negociação</span>
            <span className="badge badge-in">Sem envio de ordens à bolsa</span>
          </div>
          {/* BOLETA INSTITUCIONAL DE ORDENS */}
          <div className="form-row">
            <div className="form-group">
              <label>Tipo de ordem (simulação)</label>
              <select value={tipoOrdem} onChange={(e) => setTipoOrdem(e.target.value)}>
                <option>A mercado</option>
                <option>Limitada (apenas demonstrativa)</option>
                <option>Stop (apenas demonstrativa)</option>
              </select>
            </div>
            <div className="form-group">
              <label>
                Quantidade ({acaoB3Selecionada ? "ações inteiras" : "unidades inteiras"})
              </label>
              {acaoB3Selecionada && (
                <select
                  aria-label="Modalidade de lote B3"
                  value={modoB3}
                  onChange={(evento) => {
                    setModoB3(evento.target.value)
                    setQtd(evento.target.value === "LOTE_PADRAO" ? 100 : 10)
                  }}
                  style={{ marginBottom: "8px" }}
                >
                  <option value="LOTE_PADRAO">Lote padrão — múltiplos de 100</option>
                  <option value="FRACIONARIO">Mercado fracionário — 1 a 99</option>
                </select>
              )}
              <input
                type="number"
                min="1"
                max={acaoB3Selecionada && modoB3 === "FRACIONARIO" ? "99" : undefined}
                step="1"
                value={qtd}
                onChange={(e) => setQtd(e.target.value)}
              />
              <small style={{ display: "block", marginTop: "5px", color: "var(--text-muted)" }}>
                {acaoB3Selecionada
                  ? modoB3 === "FRACIONARIO"
                    ? "Fracionário aceita ações inteiras, nunca frações decimais."
                    : "Lote padrão exige múltiplos de 100 ações."
                  : "A simulação negocia apenas unidades inteiras para este ativo."}
              </small>
            </div>
          </div>

          <div className="alert alert-success" style={{ marginBottom: "14px" }}>
            {ativoSel.fonte === "brapi.dev" ? "Cotação informativa (brapi.dev; pode ter atraso): " : "Cotação demonstrativa: "}
            <strong>{ativoSel.moeda === "USD" ? `US$ ${ativoSel.preco.toFixed(2)} (${formatarMoeda(precoUnitarioBRL)})` : formatarMoeda(ativoSel.preco)}</strong>
            {ativoSel.bolsa === "B3" && <> • Taxa estimada B3 (0,03%): <strong>{formatarMoeda(emolumentosB3)}</strong></>}<br />
            Total da simulação: <strong style={{ fontSize: "16px" }}>{formatarMoeda(totalOrdemBRL)}</strong> • Em carteira: <strong>{carteira[ativoSel.ticker]?.qtd || 0} un.</strong>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button type="button" className="btn btn-primary" style={{ background: "#059669" }} onClick={comprarAtivo}>
              Simular compra ({ativoSel.ticker})
            </button>
            <button type="button" className="btn btn-navy" style={{ flex: 1 }} onClick={venderAtivo}>
              Simular venda ({ativoSel.ticker})
            </button>
          </div>

          {notaCorretagem && (
            <div style={{ marginTop: "14px", padding: "12px", borderRadius: "10px", background: "#f8fbff", border: "1px solid var(--border-color)", fontSize: "12px", lineHeight: 1.6 }}>
              <strong>Comprovante de simulação #{notaCorretagem.numero}</strong><br />
              Operação: <strong>{notaCorretagem.operacao}</strong> • {notaCorretagem.qtd}x <strong>{notaCorretagem.ticker}</strong> ({notaCorretagem.bolsa})<br />
              Taxa estimada: {formatarMoeda(notaCorretagem.taxasB3)} • Total: <strong>{formatarMoeda(notaCorretagem.totalBRL)}</strong> • {notaCorretagem.liquidacao}
            </div>
          )}
        </div>

        {/* COLUNA 2: TED INTERBANCÁRIA STR / SPB */}
        <div className="card">
          <div className="section-title">
            <span>Simular transferência bancária</span>
            <span className="badge badge-in">Sem conexão com STR / SPB</span>
          </div>

          <form onSubmit={enviarTed}>
            <div className="form-group">
              <label>Instituição Financeira Destinatária (ISPB / Febraban)</label>
              <select value={bancoDestino} onChange={(e) => setBancoDestino(e.target.value)}>
                <option>341 - Itaú Unibanco S.A.</option>
                <option>001 - Banco do Brasil S.A.</option>
                <option>237 - Banco Bradesco S.A.</option>
                <option>104 - Caixa Econômica Federal</option>
                <option>033 - Banco Santander Brasil S.A.</option>
                <option>260 - Nu Pagamentos S.A. (Nubank)</option>
                <option>208 - Banco BTG Pactual S.A.</option>
                <option>077 - Banco Inter S.A.</option>
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Agência</label>
                <input type="text" placeholder="0001" value={agenciaTed} onChange={(e) => setAgenciaTed(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Conta Corrente / Pagamento</label>
                <input type="text" placeholder="12345-6" value={contaTed} onChange={(e) => setContaTed(e.target.value)} required />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Favorecido / Razão Social</label>
                <input type="text" placeholder="Nome completo ou empresa" value={favorecido} onChange={(e) => setFavorecido(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>CPF / CNPJ do Favorecido</label>
                <input type="text" placeholder="000.000.000-00" value={docFavorecido} onChange={(e) => setDocFavorecido(e.target.value)} required />
              </div>
            </div>

            <div className="form-group">
              <label>Finalidade Regulatória SPB (Bacen)</label>
              <select value={finalidadeSpb} onChange={(e) => setFinalidadeSpb(e.target.value)}>
                <option>00010 - Crédito em Conta Corrente</option>
                <option>00040 - Liquidação Financeira / Corretora</option>
                <option>00101 - Transferência Mesma Titularidade</option>
                <option>00005 - Pagamento de Fornecedores PJ</option>
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Valor da TED (R$)</label>
                <input type="number" step="0.01" min="0.01" placeholder="1000.00" value={valorTed} onChange={(e) => setValorTed(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Data registrada na simulação (não agendada)</label>
                <input type="date" value={dataAgendamento} onChange={(e) => setDataAgendamento(e.target.value)} required />
              </div>
            </div>

            <button type="submit" className="btn btn-primary">
              Simular transferência
            </button>
          </form>

          {protocoloStr && (
            <div style={{ marginTop: "14px", padding: "12px", borderRadius: "10px", background: "#f0f9ff", border: "1px solid #bae6fd", fontSize: "12px", lineHeight: 1.6 }}>
              <strong>Comprovante de simulação — não enviado pelo STR / SPB</strong><br />
              Protocolo interno: <strong style={{ fontFamily: "monospace" }}>{protocoloStr.id}</strong><br />
              Favorecido: {protocoloStr.favorecido} • Documento: {protocoloStr.documento}<br />
              Instituição: {protocoloStr.banco} • Data informada: {protocoloStr.data}<br />
              Finalidade: {protocoloStr.finalidade} • Valor: <strong>{formatarMoeda(protocoloStr.valor)}</strong>
            </div>
          )}
        </div>
      </div>

      {/* CUSTÓDIA DE ATIVOS EM CARTEIRA (SINACOR / CBLC) */}
      <div className="card">
        <div className="section-title">
          <span>Carteira de investimentos</span>
          <span className="badge badge-in">Posições demonstrativas salvas neste navegador</span>
        </div>
        <p className="broker-data-disclaimer">
          Compras, vendas e créditos de proventos atualizam somente a carteira e o saldo simulados. Não há custódia, ordem enviada à bolsa, calendário de dividendos ou confirmação de uma companhia conectados.
        </p>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ativo</th>
                <th>Bolsa</th>
                <th>Quantidade</th>
                <th>Preço Médio</th>
                <th>Cotação Atual</th>
                <th>Total Posição (BRL)</th>
                <th>Resultado</th>
                <th>Provento ilustrativo por unidade</th>
                <th>Recebimento</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(carteira).map(([tk, pos]) => {
                const info = [...listaB3, ...listaIntl].find((x) => x.ticker === tk) || { preco: pos.pm, moeda: "BRL", bolsa: "B3" }
                const fatorCambio = info.moeda === "USD" ? PTAX_USD : 1
                const totalPosBRL = pos.qtd * info.preco * fatorCambio
                const lucroPct = ((info.preco - pos.pm) / pos.pm) * 100
                const positivo = lucroPct >= 0
                const valorProventoUnidade = proventosUnitarios[tk] || ""
                const proventoPrevisto = calcularProventoDemonstrativo({
                  quantidade: pos.qtd,
                  valorPorUnidade: valorProventoUnidade,
                  moeda: info.moeda,
                  cambioBRL: PTAX_USD,
                })

                return (
                  <tr key={tk}>
                    <td><strong>{tk}</strong></td>
                    <td>{info.bolsa}</td>
                    <td>{pos.qtd} un.</td>
                    <td>{info.moeda === "USD" ? `US$ ${pos.pm.toFixed(2)}` : formatarMoeda(pos.pm)}</td>
                    <td>{info.moeda === "USD" ? `US$ ${info.preco.toFixed(2)}` : formatarMoeda(info.preco)}</td>
                    <td><strong>{formatarMoeda(totalPosBRL)}</strong></td>
                    <td>
                      <span className={`badge ${positivo ? "badge-in" : "badge-out"}`}>
                        {positivo ? `+${lucroPct.toFixed(2)}%` : `${lucroPct.toFixed(2)}%`}
                      </span>
                    </td>
                    <td>
                      <label className="broker-dividend-input">
                        <span>{info.moeda}</span>
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          aria-label={`Provento demonstrativo por unidade para ${tk} em ${info.moeda}`}
                          value={valorProventoUnidade}
                          onChange={(evento) =>
                            setProventosUnitarios((anteriores) => ({
                              ...anteriores,
                              [tk]: evento.target.value,
                            }))
                          }
                        />
                      </label>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-navy"
                        disabled={!proventoPrevisto.valido}
                        onClick={() => simularProvento(tk, pos)}
                      >
                        Simular crédito
                      </button>
                      {proventoPrevisto.valido && (
                        <small className="broker-dividend-total">
                          Total demonstrativo: {formatarMoeda(proventoPrevisto.valorBRL)}
                        </small>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <section className="card" aria-labelledby="proventos-simulados-title">
        <div className="section-title">
          <span id="proventos-simulados-title">Histórico de proventos simulados</span>
          <strong>{formatarMoeda(proventosSimulados.reduce((total, provento) => total + provento.valorBRL, 0))}</strong>
        </div>
        <p className="broker-data-disclaimer">
          Informe manualmente um valor por unidade. Cada clique gera um evento de demonstração e credita o saldo local; ele não consulta nem reproduz pagamentos reais de dividendos, JCP ou distribuições.
        </p>
        {proventosSimulados.length ? (
          <div className="broker-dividend-history">
            {proventosSimulados.map((provento) => (
              <div className="broker-dividend-event" key={provento.id}>
                <strong>{provento.ticker} · {provento.quantidade} unidades</strong>
                <span>{provento.dataHora} · {provento.moeda} {provento.valorPorUnidade.toFixed(2)} por unidade</span>
                <strong>{formatarMoeda(provento.valorBRL)} creditados na simulação</strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="broker-data-disclaimer">Nenhum provento demonstrativo foi creditado.</p>
        )}
      </section>
    </div>
  )
}