const FAIXAS_PLANO_SAUDE = [
  { idadeMaxima: 18, valor: 270 },
  { idadeMaxima: 23, valor: 330 },
  { idadeMaxima: 28, valor: 390 },
  { idadeMaxima: 33, valor: 470 },
  { idadeMaxima: 38, valor: 560 },
  { idadeMaxima: 43, valor: 680 },
  { idadeMaxima: 48, valor: 820 },
  { idadeMaxima: 53, valor: 1040 },
  { idadeMaxima: 58, valor: 1320 },
  { idadeMaxima: 100, valor: 1900 },
]

function criarFaixa(valorBase, periodicidade) {
  if (!Number.isFinite(valorBase) || valorBase <= 0) {
    return { disponivel: false, motivo: "Revise os dados informados para calcular a estimativa." }
  }

  return {
    disponivel: true,
    minimo: Math.round(valorBase * 0.9 * 100) / 100,
    maximo: Math.round(valorBase * 1.15 * 100) / 100,
    periodicidade,
  }
}

function obterFatorEtario(idade, faixas) {
  const idadeNumerica = Number(idade)
  if (!Number.isInteger(idadeNumerica) || idadeNumerica < 0 || idadeNumerica > 100) return null
  return faixas.find((faixa) => idadeNumerica <= faixa.idadeMaxima)?.fator ?? null
}

export function calcularEstimativaSeguro(tipo, parametros = {}) {
  if (tipo === "vida") {
    if (parametros.idade === "") {
      return { disponivel: false, motivo: "Informe uma idade entre 18 e 75 anos para esta simulação." }
    }
    const idade = Number(parametros.idade)
    const capital = Number(parametros.capital)
    const fatorEtario = obterFatorEtario(idade, [
      { idadeMaxima: 25, fator: 0.18 },
      { idadeMaxima: 35, fator: 0.26 },
      { idadeMaxima: 45, fator: 0.42 },
      { idadeMaxima: 55, fator: 0.78 },
      { idadeMaxima: 65, fator: 1.35 },
      { idadeMaxima: 75, fator: 2.2 },
    ])

    if (idade < 18 || fatorEtario == null || !Number.isFinite(capital) || capital < 50_000 || capital > 2_000_000) {
      return { disponivel: false, motivo: "Para esta simulação, informe idade entre 18 e 75 anos e capital entre R$ 50 mil e R$ 2 milhões." }
    }

    const fatorCobertura = parametros.cobertura === "ampliada" ? 1.3 : 1
    return criarFaixa((capital / 1000) * fatorEtario * fatorCobertura, "mensal")
  }

  if (tipo === "residencial") {
    const valorImovel = Number(parametros.valorImovel)
    if (!Number.isFinite(valorImovel) || valorImovel < 50_000 || valorImovel > 5_000_000) {
      return { disponivel: false, motivo: "Informe um valor de imóvel entre R$ 50 mil e R$ 5 milhões." }
    }

    const fatorImovel = parametros.tipoImovel === "casa" ? 1.15 : 0.9
    const fatorCobertura = parametros.cobertura === "completa" ? 1.45 : 1
    const valorAnual = valorImovel * 0.0018 * fatorImovel * fatorCobertura
    return criarFaixa(valorAnual / 12, "mensal")
  }

  if (tipo === "viagem") {
    if (parametros.idade === "") {
      return { disponivel: false, motivo: "Informe uma idade entre 18 e 85 anos para esta simulação." }
    }
    const idade = Number(parametros.idade)
    const dias = Number(parametros.dias)
    const fatorEtario = obterFatorEtario(idade, [
      { idadeMaxima: 40, fator: 1 },
      { idadeMaxima: 59, fator: 1.15 },
      { idadeMaxima: 69, fator: 1.55 },
      { idadeMaxima: 79, fator: 2.2 },
      { idadeMaxima: 85, fator: 2.7 },
    ])

    if (fatorEtario == null || idade < 18 || !Number.isInteger(dias) || dias < 1 || dias > 365) {
      return { disponivel: false, motivo: "Para esta simulação, informe idade entre 18 e 85 anos e viagem entre 1 e 365 dias." }
    }

    const diariaBase = parametros.destino === "internacional" ? 32 : 14
    const fatorCobertura = parametros.cobertura === "ampla" ? 1.5 : 1
    return criarFaixa(diariaBase * dias * fatorEtario * fatorCobertura, "por viagem")
  }

  if (tipo === "saude") {
    const idadesInformadas = Array.isArray(parametros.idades) ? parametros.idades : [parametros.idade]
    const idades = idadesInformadas.map(Number)
    if (!idades.length || idadesInformadas.some((idade) => idade === "") || idades.some((idade) => !Number.isInteger(idade) || idade < 0 || idade > 100)) {
      return { disponivel: false, motivo: "Informe a idade de cada beneficiário entre 0 e 100 anos." }
    }

    const valorBase = idades.reduce((total, idade) => {
      const faixa = FAIXAS_PLANO_SAUDE.find((item) => idade <= item.idadeMaxima)
      return total + (faixa?.valor || 0)
    }, 0)
    const fatorRede = parametros.rede === "nacional" ? 1.3 : parametros.rede === "premium" ? 1.6 : 1
    const fatorCoparticipacao = parametros.coparticipacao ? 0.82 : 1.15
    return criarFaixa(valorBase * fatorRede * fatorCoparticipacao, "mensal")
  }

  return { disponivel: false, motivo: "Selecione uma modalidade de seguro válida." }
}
