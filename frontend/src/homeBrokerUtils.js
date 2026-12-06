export function validarQuantidadeOrdem({ mercado, tipoAtivo, modoB3, quantidade }) {
  if (!Number.isInteger(quantidade) || quantidade <= 0) {
    return { valido: false, erro: "Informe uma quantidade inteira maior que zero." }
  }

  if (mercado === "B3" && tipoAtivo === "ACAO") {
    if (modoB3 === "LOTE_PADRAO" && quantidade % 100 !== 0) {
      return { valido: false, erro: "No lote padrão da B3, a quantidade precisa ser múltipla de 100 ações." }
    }
    if (modoB3 === "FRACIONARIO" && quantidade > 99) {
      return { valido: false, erro: "No mercado fracionário da B3, negocie de 1 a 99 ações inteiras por ordem." }
    }
  }

  return { valido: true, erro: "" }
}

export function calcularProventoDemonstrativo({ quantidade, valorPorUnidade, moeda, cambioBRL = 1 }) {
  const unidades = Number(quantidade)
  const valorUnitario = Number(valorPorUnidade)
  const fatorCambio = moeda === "USD" ? Number(cambioBRL) : moeda === "BRL" ? 1 : NaN

  if (!Number.isInteger(unidades) || unidades <= 0) {
    return { valido: false, erro: "A posição precisa conter unidades inteiras para simular o provento." }
  }
  if (!Number.isFinite(valorUnitario) || valorUnitario <= 0) {
    return { valido: false, erro: "Informe um provento demonstrativo positivo por unidade." }
  }
  if (!Number.isFinite(fatorCambio) || fatorCambio <= 0) {
    return { valido: false, erro: "A conversão para reais não está disponível." }
  }

  const valorNaMoeda = unidades * valorUnitario
  const valorBRL = Math.round(valorNaMoeda * fatorCambio * 100) / 100
  if (!Number.isFinite(valorBRL) || valorBRL <= 0) {
    return { valido: false, erro: "Não foi possível calcular o crédito demonstrativo." }
  }

  return { valido: true, valorNaMoeda, valorBRL, erro: "" }
}
