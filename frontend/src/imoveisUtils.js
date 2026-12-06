export function calcularParcelasImobiliarias({ valor, entrada, prazoMeses, taxaMensal, amortizacao }) {
  const valorNumerico = Number(valor)
  const entradaNumerica = Number(entrada)
  const prazo = Number(prazoMeses)
  const taxa = Number(taxaMensal) / 100

  if (
    !Number.isFinite(valorNumerico) ||
    !Number.isFinite(entradaNumerica) ||
    !Number.isInteger(prazo) ||
    !Number.isFinite(taxa) ||
    valorNumerico <= 0 ||
    entradaNumerica < 0 ||
    entradaNumerica >= valorNumerico ||
    prazo <= 0 ||
    taxa < 0
  ) {
    return null
  }

  const saldo = valorNumerico - entradaNumerica
  const fatorPrice = taxa === 0 ? 1 / prazo : (taxa * (1 + taxa) ** prazo) / ((1 + taxa) ** prazo - 1)
  const parcelaPrice = saldo * fatorPrice
  const amortizacaoSAC = saldo / prazo
  const parcelaInicialSAC = amortizacaoSAC + saldo * taxa
  const parcelaFinalSAC = amortizacaoSAC + amortizacaoSAC * taxa
  const totalParcelas =
    amortizacao === "SAC"
      ? prazo * (parcelaInicialSAC + parcelaFinalSAC) / 2
      : parcelaPrice * prazo

  return {
    saldo,
    parcelaInicial: amortizacao === "SAC" ? parcelaInicialSAC : parcelaPrice,
    parcelaFinal: amortizacao === "SAC" ? parcelaFinalSAC : parcelaPrice,
    totalParcelas,
    totalComEntrada: totalParcelas + entradaNumerica,
    juros: Math.max(0, totalParcelas - saldo),
  }
}
