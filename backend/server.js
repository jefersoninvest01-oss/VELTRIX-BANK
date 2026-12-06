import express from "express"
import cors from "cors"
import fs from "fs"

if (fs.existsSync(".env") && typeof process.loadEnvFile === "function") {
    process.loadEnvFile(".env")
}

const app = express()
app.use(cors())
app.use(express.json())

const enviosEmailRecentes = []

function escaparHtml(valor) {
    return String(valor)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;")
}

function validarOrigemDemo(req, res, next) {
    const origensPermitidas = (process.env.DEMO_EMAIL_ALLOWED_ORIGINS ||
        "http://localhost:5173,http://127.0.0.1:5173")
        .split(",")
        .map((origem) => origem.trim())
        .filter(Boolean)

    if (!origensPermitidas.includes(req.get("origin"))) {
        return res.status(403).json({ erro: "Origem não autorizada para este recurso demonstrativo." })
    }

    next()
}

function limitarEnviosDemo(req, res, next) {
    const agora = Date.now()
    while (enviosEmailRecentes.length && agora - enviosEmailRecentes[0] > 60_000) {
        enviosEmailRecentes.shift()
    }

    if (enviosEmailRecentes.length >= 3) {
        return res.status(429).json({ erro: "Limite de demonstração atingido. Aguarde um minuto e tente novamente." })
    }

    enviosEmailRecentes.push(agora)
    next()
}

app.post("/api/demo/emails", validarOrigemDemo, limitarEnviosDemo, async (req, res) => {
    const apiKey = process.env.RESEND_API_KEY
    const remetente = process.env.RESEND_FROM_EMAIL
    const destinatariosPermitidos = (process.env.RESEND_ALLOWED_RECIPIENTS || "")
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean)

    if (!apiKey || !remetente || !destinatariosPermitidos.length) {
        return res.status(503).json({
            erro: "Envio desativado: configure Resend, remetente verificado e destinatários de teste no backend.",
        })
    }

    const corpo = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {}
    const emailDestino = String(corpo.emailDestino || "").trim().toLowerCase()
    const mensagem = String(corpo.mensagem || "").trim()
    const assuntosDemo = {
        "proposta-veiculo": "Simulação de financiamento — Veltrix Bank (demonstração)",
        "comprovante-operacao": "Comprovante de operação simulada — Veltrix Bank (demonstração)",
    }
    const assunto = assuntosDemo[corpo.tipo]

    if (!assunto || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailDestino) || !mensagem || mensagem.length > 8000) {
        return res.status(400).json({ erro: "Informe o tipo de mensagem, um e-mail válido e conteúdo de até 8.000 caracteres." })
    }

    if (!destinatariosPermitidos.includes(emailDestino)) {
        return res.status(403).json({
            erro: "Para proteger o modo de demonstração, este e-mail não está na lista de destinatários de teste autorizados.",
        })
    }

    const mensagemSegura = escaparHtml(mensagem).replace(/\r?\n/g, "<br>")
    const avisoDemo = "Demonstração de portfólio — simulação sem aprovação de crédito ou contrato."
    const html = `
      <div style="max-width:680px;margin:0 auto;padding:28px;font-family:Arial,sans-serif;color:#0f172a;border:1px solid #dbe3ee;border-radius:12px">
        <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #dbeafe;padding-bottom:18px">
          <span style="display:inline-grid;width:42px;height:42px;place-items:center;border-radius:9px;background:#0052cc;color:#fff;font-size:22px;font-weight:800">V</span>
          <div><strong style="font-size:20px">Veltrix Bank</strong><br><span style="color:#475569;font-size:12px">Proposta demonstrativa de financiamento</span></div>
        </div>
        <p style="margin:18px 0;padding:10px;border:2px solid #b91c1c;color:#b91c1c;text-align:center;font-weight:800">${avisoDemo}</p>
        <div style="font-size:14px;line-height:1.65">${mensagemSegura}</div>
        <p style="margin-top:22px;padding-top:12px;border-top:1px solid #dbe3ee;color:#7f1d1d;font-size:12px;font-weight:700">${avisoDemo}</p>
      </div>`

    try {
        const resposta = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                from: remetente,
                to: [emailDestino],
                subject: assunto,
                text: `${mensagem}\n\n${avisoDemo}`,
                html,
            }),
        })

        if (!resposta.ok) {
            console.error("Resend recusou o envio da demonstração. Status:", resposta.status)
            return res.status(502).json({
                erro: "O provedor não aceitou o envio. Confira o remetente/domínio verificado e a configuração do Resend.",
            })
        }

        const resultado = await resposta.json()
        return res.json({ sucesso: true, id: resultado.id })
    } catch (erro) {
        console.error("Falha de conexão com o provedor de e-mail:", erro)
        return res.status(502).json({ erro: "Não foi possível conectar ao provedor de e-mail." })
    }
})

const TICKERS_B3_PERMITIDOS = ["PETR4", "VALE3", "ITUB4", "BBAS3", "WEGE3", "MXRF11", "IVVB11"]
const PERIODOS_HISTORICO_B3 = {
    "1D": { range: "1d", interval: "1m" },
    "1S": { range: "7d", interval: "1d" },
    "1M": { range: "1mo", interval: "1d" },
}
const cacheCotacoesB3 = { expiraEm: 0, dados: null }
const cacheHistoricoB3 = new Map()
const limiteRequisicoesMercado = new Map()

function limitarRequisicoesMercado(req, res, next) {
    const agora = Date.now()
    const chave = req.ip || req.socket.remoteAddress || "desconhecido"
    const janela = limiteRequisicoesMercado.get(chave)

    if (!janela || agora - janela.inicio >= 60_000) {
        limiteRequisicoesMercado.set(chave, { inicio: agora, quantidade: 1 })
        return next()
    }

    if (janela.quantidade >= 20) {
        return res.status(429).json({ erro: "Limite de consultas de mercado atingido. Aguarde um minuto." })
    }

    janela.quantidade += 1
    next()
}

app.use("/api/market", limitarRequisicoesMercado)

function respostaErroBrapi(res, status, contexto) {
    if (status === 401) {
        return res.status(503).json({ erro: "A chave da brapi.dev está ausente ou inválida. Configure BRAPI_API_KEY no backend." })
    }
    if (status === 403) {
        return res.status(503).json({ erro: `O plano da brapi.dev não permite ${contexto}. Confira a cobertura da sua conta.` })
    }
    if (status === 429) {
        return res.status(429).json({ erro: "A brapi.dev limitou as consultas. Aguarde e tente novamente." })
    }
    return res.status(502).json({ erro: `A brapi.dev não conseguiu fornecer ${contexto} (HTTP ${status}).` })
}

app.get("/api/market/quotes", async (_req, res) => {
    if (!process.env.BRAPI_API_KEY) {
        return res.status(503).json({ erro: "Consulta externa de cotações desativada. Configure BRAPI_API_KEY no backend." })
    }

    if (cacheCotacoesB3.dados && Date.now() < cacheCotacoesB3.expiraEm) {
        return res.json(cacheCotacoesB3.dados)
    }

    try {
        const resultados = []
        for (const ticker of TICKERS_B3_PERMITIDOS) {
            const url = new URL("https://brapi.dev/api/v2/stocks/quote")
            url.searchParams.set("symbols", ticker)
            const resposta = await fetch(url, {
                headers: { Authorization: `Bearer ${process.env.BRAPI_API_KEY}` },
                signal: AbortSignal.timeout(12_000),
            })
            if (!resposta.ok) return respostaErroBrapi(res, resposta.status, "cotações")

            const json = await resposta.json()
            const cotacao = json.results?.find((item) => item.symbol === ticker)?.data
            const preco = Number(cotacao?.regularMarketPrice)
            if (!Number.isFinite(preco) || preco <= 0) {
                return res.status(502).json({ erro: `A brapi.dev não retornou uma cotação válida para ${ticker}.` })
            }

            resultados.push({
                ticker,
                preco,
                variacaoPercentual: Number(cotacao.regularMarketChangePercent),
                variacao: Number(cotacao.regularMarketChange),
                horarioMercado: cotacao.regularMarketTime || null,
                moeda: cotacao.currency || "BRL",
            })
        }

        const dados = { fonte: "brapi.dev", consultadoEm: new Date().toISOString(), resultados }
        cacheCotacoesB3.dados = dados
        cacheCotacoesB3.expiraEm = Date.now() + 30_000
        return res.json(dados)
    } catch (erro) {
        console.error("Falha ao consultar cotações na brapi.dev:", erro)
        return res.status(502).json({ erro: "Não foi possível consultar a brapi.dev. Verifique a conexão e tente novamente." })
    }
})

app.get("/api/market/history", async (req, res) => {
    const ticker = String(req.query.symbol || "").toUpperCase()
    const periodo = String(req.query.period || "")
    const configuracaoPeriodo = PERIODOS_HISTORICO_B3[periodo]

    if (!TICKERS_B3_PERMITIDOS.includes(ticker) || !configuracaoPeriodo) {
        return res.status(400).json({ erro: "Ativo ou período inválido para consulta de histórico B3." })
    }
    if (!process.env.BRAPI_API_KEY) {
        return res.status(503).json({ erro: "Histórico OHLC externo desativado. Configure BRAPI_API_KEY no backend." })
    }

    const chaveCache = `${ticker}:${periodo}`
    const dadoEmCache = cacheHistoricoB3.get(chaveCache)
    if (dadoEmCache && Date.now() < dadoEmCache.expiraEm) return res.json(dadoEmCache.dados)

    try {
        const url = new URL("https://brapi.dev/api/v2/stocks/historical")
        url.searchParams.set("symbols", ticker)
        url.searchParams.set("range", configuracaoPeriodo.range)
        url.searchParams.set("interval", configuracaoPeriodo.interval)
        url.searchParams.set("sortOrder", "asc")
        const resposta = await fetch(url, {
            headers: { Authorization: `Bearer ${process.env.BRAPI_API_KEY}` },
            signal: AbortSignal.timeout(12_000),
        })
        if (!resposta.ok) return respostaErroBrapi(res, resposta.status, "o histórico OHLC selecionado")

        const json = await resposta.json()
        const pontos = json.results?.find((item) => item.symbol === ticker)?.data?.historicalDataPrice
        const candles = Array.isArray(pontos)
            ? pontos
                .map((ponto) => ({
                    timestamp: Number(ponto.date),
                    open: Number(ponto.open),
                    high: Number(ponto.high),
                    low: Number(ponto.low),
                    close: Number(ponto.close),
                }))
                .filter((ponto) =>
                    Number.isFinite(ponto.timestamp) &&
                    [ponto.open, ponto.high, ponto.low, ponto.close].every((valor) => Number.isFinite(valor) && valor > 0) &&
                    ponto.high >= Math.max(ponto.open, ponto.close) &&
                    ponto.low <= Math.min(ponto.open, ponto.close)
                )
            : []

        if (!candles.length) {
            return res.status(502).json({ erro: `A brapi.dev não retornou candles OHLC válidos para ${ticker} neste período.` })
        }

        const dados = {
            fonte: "brapi.dev",
            ticker,
            periodo,
            intervalo: configuracaoPeriodo.interval,
            consultadoEm: new Date().toISOString(),
            candles,
        }
        cacheHistoricoB3.set(chaveCache, { expiraEm: Date.now() + 60_000, dados })
        return res.json(dados)
    } catch (erro) {
        console.error(`Falha ao consultar histórico de ${ticker} na brapi.dev:`, erro)
        return res.status(502).json({ erro: "Não foi possível consultar o histórico da brapi.dev. Verifique a conexão e tente novamente." })
    }
})

const TENTATIVAS_CONSULTA_PLACA = new Map()

function limitarConsultaPlaca(req, res, next) {
    const agora = Date.now()
    const chave = req.ip || req.socket.remoteAddress || "desconhecido"
    const janela = TENTATIVAS_CONSULTA_PLACA.get(chave)

    if (!janela || agora - janela.inicio >= 60_000) {
        TENTATIVAS_CONSULTA_PLACA.set(chave, { inicio: agora, quantidade: 1 })
        return next()
    }

    if (janela.quantidade >= 5) {
        return res.status(429).json({ erro: "Limite de consultas de placa atingido. Aguarde um minuto." })
    }

    janela.quantidade += 1
    next()
}

app.post("/api/vehicles/plate", validarOrigemDemo, limitarConsultaPlaca, async (req, res) => {
    const corpo = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {}
    const placa = String(corpo.plate || "").toUpperCase().replace(/[\s-]/g, "")
    const placaMercosul = /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(placa)
    const placaAntiga = /^[A-Z]{3}[0-9]{4}$/.test(placa)

    if (corpo.consent !== true) {
        return res.status(400).json({ erro: "Confirme a autorização para consultar esta placa com o provedor externo." })
    }
    if (!placaMercosul && !placaAntiga) {
        return res.status(422).json({ erro: "Placa inválida. Use ABC1D23 (Mercosul) ou ABC1234 (padrão antigo)." })
    }

    const apiKey = process.env.SIMPLES_API_KEY
    if (!apiKey) {
        return res.status(503).json({ erro: "Consulta por placa desativada. Configure SIMPLES_API_KEY no backend." })
    }

    try {
        const resposta = await fetch("https://api.simplesapi.com.br/v1/vehicle/plate", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ plate: placa }),
            signal: AbortSignal.timeout(12_000),
        })

        if (resposta.status === 404) {
            return res.status(404).json({ erro: "O provedor não encontrou dados para esta placa. A consulta pode ser cobrada mesmo sem resultado." })
        }
        if (resposta.status === 402) {
            return res.status(402).json({ erro: "Saldo ou franquia insuficiente no provedor de consulta veicular." })
        }
        if (resposta.status === 403) {
            return res.status(403).json({ erro: "O provedor exige conta verificada e aceite dos termos antes de consultar." })
        }
        if (resposta.status === 422) {
            return res.status(422).json({ erro: "O provedor recusou o formato da placa. Confira os caracteres e tente novamente." })
        }
        if (resposta.status === 429) {
            return res.status(429).json({ erro: "O provedor limitou as consultas. Aguarde e tente novamente." })
        }
        if (resposta.status === 503) {
            return res.status(503).json({ erro: "O serviço veicular está temporariamente indisponível; o provedor informa que este erro não é cobrado." })
        }
        if (!resposta.ok) {
            console.error("O provedor veicular recusou a consulta. Status:", resposta.status)
            return res.status(502).json({ erro: "O provedor não aceitou a consulta. Confira a chave e a conta configuradas." })
        }

        const json = await resposta.json()
        const informacoes = json.vehicle_info
        if (!informacoes || typeof informacoes !== "object") {
            return res.status(502).json({ erro: "O provedor respondeu sem os dados esperados do veículo." })
        }

        const fipeOriginal = json.fipe && typeof json.fipe === "object" ? json.fipe : null
        const fipe = fipeOriginal
            ? {
                level: fipeOriginal.level || null,
                code: fipeOriginal.code || null,
                brand: fipeOriginal.brand || null,
                name: fipeOriginal.name || null,
                model_year: Number.isFinite(Number(fipeOriginal.model_year)) ? Number(fipeOriginal.model_year) : null,
                price: Number.isFinite(Number(fipeOriginal.price)) && Number(fipeOriginal.price) > 0 ? Number(fipeOriginal.price) : null,
                price_month: fipeOriginal.price_month || null,
                alternatives: Array.isArray(fipeOriginal.alternatives)
                    ? fipeOriginal.alternatives.map((alternativa) => ({
                        name: alternativa.name || null,
                        code: alternativa.code || null,
                        price: Number.isFinite(Number(alternativa.price)) && Number(alternativa.price) > 0 ? Number(alternativa.price) : null,
                        level: alternativa.level || null,
                    }))
                    : [],
            }
            : null

        return res.json({
            fonte: "Simples API",
            consultadoEm: new Date().toISOString(),
            vehicle_info: {
                brand: informacoes.brand || null,
                model: informacoes.model || null,
                version: informacoes.version || null,
                year: Number.isFinite(Number(informacoes.year)) ? Number(informacoes.year) : null,
                model_year: Number.isFinite(Number(informacoes.model_year)) ? Number(informacoes.model_year) : null,
                color: informacoes.color || null,
                fuel: informacoes.fuel || null,
                vehicle_type: informacoes.vehicle_type || null,
                city: informacoes.city || null,
                state: informacoes.state || null,
            },
            fipe,
        })
    } catch (erro) {
        console.error("Falha de conexão com o provedor veicular:", erro)
        return res.status(502).json({ erro: "Não foi possível conectar ao provedor veicular. Tente novamente mais tarde." })
    }
})

const DB_FILE = "./database.json"

function carregarBanco() {
    if (!fs.existsSync(DB_FILE)) {
        const dadosIniciais = {
            conta: {
                titular: "Jefferson Teles",
                agencia: "0001",
                numero: "847657-8",
                saldo: 24500.00,
                limiteCredito: 15000.00,
                faturaAtual: 3180.50
            },
            cartoes: [
                {
                    id: "CARD-INIT-1",
                    titular: "JEFFERSON TELES",
                    bandeira: "Visa Infinite",
                    ultimosDigitos: "4829",
                    validade: "08/30",
                    modalidade: "Múltiplo (Crédito/Débito)",
                    bloqueado: false
                }
            ],
            boletosDDA: [
                {
                    id: "DDA-901",
                    beneficiario: "Neoenergia Coelba S.A.",
                    vencimento: "15/12/2026",
                    valor: 342.90,
                    linhaDigitavel: "34191.79001 01043.510047 91020.150008 8 99450000034290",
                    status: "Em aberto"
                },
                {
                    id: "DDA-902",
                    beneficiario: "AWS Cloud Services Brasil",
                    vencimento: "20/12/2026",
                    valor: 890.00,
                    linhaDigitavel: "00190.00009 01234.567891 12345.678902 1 99500000089000",
                    status: "Em aberto"
                }
            ],
            transacoes: [
                {
                    id: "TX-1001",
                    data: new Date().toLocaleDateString("pt-BR"),
                    descricao: "Transferência Recebida - Pix",
                    categoria: "Entrada",
                    modalidade: "Pix",
                    valor: 24500.00
                },
                {
                    id: "TX-1002",
                    data: new Date().toLocaleDateString("pt-BR"),
                    descricao: "Assinatura Cloud SaaS Enterprise",
                    categoria: "Saída",
                    modalidade: "Crédito",
                    valor: 3180.50
                }
            ]
        }
        fs.writeFileSync(DB_FILE, JSON.stringify(dadosIniciais, null, 2))
    }
    return JSON.parse(fs.readFileSync(DB_FILE, "utf-8"))
}

function salvarBanco(dados) {
    fs.writeFileSync(DB_FILE, JSON.stringify(dados, null, 2))
}

function validarLuhn(numero) {
    const limpo = numero.replace(/\D/g, "")
    if (limpo.length < 13 || limpo.length > 19) return false
    let soma = 0, dobrar = false
    for (let i = limpo.length - 1; i >= 0; i--) {
        let d = parseInt(limpo.charAt(i), 10)
        if (dobrar) { d *= 2; if (d > 9) d -= 9 }
        soma += d
        dobrar = !dobrar
    }
    return soma % 10 === 0
}

function detectarBandeira(numero) {
    const limpo = numero.replace(/\D/g, "")
    if (/^4/.test(limpo)) return "Visa"
    if (/^(5[1-5]|2[2-7])/.test(limpo)) return "Mastercard"
    if (/^3[47]/.test(limpo)) return "American Express"
    if (/^(4011|4312|4389|4514|4576|5041|5066|5090|6277|6362|6363|6504|6505|6516)/.test(limpo)) return "Elo"
    return "Cartão Bancário"
}

app.get("/api/conta", (req, res) => res.json(carregarBanco()))

app.get("/api/health", (_req, res) => {
    res.status(200).json({
        status: "ok",
        service: "veltrix-bank-backend",
        timestamp: new Date().toISOString()
    })
})

app.post("/api/cartoes/validar", (req, res) => {
    const { numero, titular, validade, modalidade } = req.body
    if (!validarLuhn(numero || "")) return res.status(400).json({ erro: "Cartão inválido pelo algoritmo Luhn." })
    const banco = carregarBanco()
    banco.cartoes.unshift({
        id: `CARD-${Date.now()}`,
        titular: (titular || "CLIENTE VELTRIX").toUpperCase(),
        bandeira: detectarBandeira(numero),
        ultimosDigitos: numero.replace(/\D/g, "").slice(-4),
        validade: validade || "12/31",
        modalidade: modalidade || "Múltiplo (Crédito/Débito)",
        bloqueado: false
    })
    salvarBanco(banco)
    res.json(banco)
})

app.post("/api/cartoes/:id/bloquear", (req, res) => {
    const banco = carregarBanco()
    const cartao = banco.cartoes.find(c => c.id === req.params.id)
    if (!cartao) return res.status(404).json({ erro: "Cartão não encontrado." })
    cartao.bloqueado = !cartao.bloqueado
    salvarBanco(banco)
    res.json(banco)
})

app.post("/api/transacoes", (req, res) => {
    const { descricao, valor, modalidade, parcelas = 1 } = req.body
    const valorNum = parseFloat(valor)
    if (!descricao || isNaN(valorNum) || valorNum <= 0) return res.status(400).json({ erro: "Dados inválidos." })

    const banco = carregarBanco()
    if (["Débito", "Pix", "Boleto"].includes(modalidade)) {
        if (banco.conta.saldo < valorNum) return res.status(400).json({ erro: "Saldo insuficiente em conta corrente." })
        banco.conta.saldo -= valorNum
    } else if (modalidade === "Crédito") {
        if (banco.conta.limiteCredito - banco.conta.faturaAtual < valorNum) return res.status(400).json({ erro: "Limite insuficiente." })
        banco.conta.faturaAtual += valorNum
    }

    banco.transacoes.unshift({
        id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
        data: new Date().toLocaleDateString("pt-BR"),
        descricao: parcelas > 1 ? `${descricao} (${parcelas}x)` : descricao,
        categoria: "Saída",
        modalidade,
        valor: valorNum
    })
    salvarBanco(banco)
    res.json(banco)
})

app.post("/api/fatura/pagar", (req, res) => {
    const banco = carregarBanco()
    const valorFatura = banco.conta.faturaAtual
    if (valorFatura <= 0) return res.status(400).json({ erro: "Não há fatura em aberto." })
    if (banco.conta.saldo < valorFatura) return res.status(400).json({ erro: "Saldo insuficiente." })

    banco.conta.saldo -= valorFatura
    banco.conta.faturaAtual = 0
    banco.transacoes.unshift({
        id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
        data: new Date().toLocaleDateString("pt-BR"),
        descricao: "Pagamento Total de Fatura - Cartão Veltrix",
        categoria: "Saída",
        modalidade: "Conta",
        valor: valorFatura
    })
    salvarBanco(banco)
    res.json(banco)
})

app.post("/api/fatura/importar", (req, res) => {
    const { lancamentos } = req.body
    if (!Array.isArray(lancamentos) || lancamentos.length === 0) {
        return res.status(400).json({ erro: "Nenhum lançamento válido encontrado na fatura." })
    }
    const banco = carregarBanco()
    const somaNova = lancamentos.reduce((acc, item) => acc + item.valor, 0)
    if (banco.conta.limiteCredito - banco.conta.faturaAtual < somaNova) {
        return res.status(400).json({ erro: "Limite de crédito insuficiente para importar todos os itens." })
    }

    banco.conta.faturaAtual += somaNova
    lancamentos.forEach((item) => {
        banco.transacoes.unshift({
            id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
            data: new Date().toLocaleDateString("pt-BR"),
            descricao: `[Fatura Importada] ${item.descricao}`,
            categoria: "Saída",
            modalidade: "Crédito",
            valor: item.valor
        })
    })
    salvarBanco(banco)
    res.json(banco)
})

app.post("/api/dda/:id/pagar", (req, res) => {
    const banco = carregarBanco()
    const boleto = banco.boletosDDA.find(b => b.id === req.params.id)
    if (!boleto || boleto.status === "Pago") return res.status(400).json({ erro: "Boleto indisponível." })
    if (banco.conta.saldo < boleto.valor) return res.status(400).json({ erro: "Saldo insuficiente para pagar o boleto." })

    banco.conta.saldo -= boleto.valor
    boleto.status = "Pago"
    banco.transacoes.unshift({
        id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
        data: new Date().toLocaleDateString("pt-BR"),
        descricao: `Boleto DDA - ${boleto.beneficiario}`,
        categoria: "Saída",
        modalidade: "Boleto",
        valor: boleto.valor
    })
    salvarBanco(banco)
    res.json(banco)
})

app.listen(3001, () => console.log("Servidor Veltrix Bank Etapa 2 rodando em http://localhost:3001"))
