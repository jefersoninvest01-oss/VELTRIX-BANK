export function calcularInvestimento({ aporteInicial, aporteMensal, taxaAnual, meses, isentoIR }) {
  const taxaMensal = Math.pow(1 + taxaAnual / 100, 1 / 12) - 1
  let saldoBruto = aporteInicial

  for (let m = 1; m <= meses; m++) {
    saldoBruto = saldoBruto * (1 + taxaMensal) + aporteMensal
  }

  const totalInvestido = aporteInicial + aporteMensal * meses
  const rendimentoBruto = Math.max(0, saldoBruto - totalInvestido)
  const diasCorridos = meses * 30

  let aliquotaIR = 0
  if (!isentoIR) {
    if (diasCorridos <= 180) aliquotaIR = 0.225
    else if (diasCorridos <= 360) aliquotaIR = 0.20
    else if (diasCorridos <= 720) aliquotaIR = 0.175
    else aliquotaIR = 0.15
  }

  const impostoIR = rendimentoBruto * aliquotaIR
  const saldoLiquido = saldoBruto - impostoIR

  return { totalInvestido, rendimentoBruto, aliquotaIR: aliquotaIR * 100, impostoIR, saldoLiquido }
}

export function calcularFinanciamento({ valorFinanciado, taxaAnual, meses }) {
  const i = Math.pow(1 + taxaAnual / 100, 1 / 12) - 1

  // Tabela Price (Parcelas fixas)
  const parcelaPrice = (valorFinanciado * i) / (1 - Math.pow(1 + i, -meses))
  const totalPrice = parcelaPrice * meses
  const jurosPrice = totalPrice - valorFinanciado

  // Tabela SAC (Amortização constante)
  const amortizacaoSac = valorFinanciado / meses
  const primeiraParcelaSac = amortizacaoSac + valorFinanciado * i
  const ultimaParcelaSac = amortizacaoSac + amortizacaoSac * i
  let totalSac = 0
  let saldoDevedor = valorFinanciado

  for (let m = 1; m <= meses; m++) {
    totalSac += amortizacaoSac + saldoDevedor * i
    saldoDevedor -= amortizacaoSac
  }
  const jurosSac = totalSac - valorFinanciado

  return {
    parcelaPrice,
    totalPrice,
    jurosPrice,
    primeiraParcelaSac,
    ultimaParcelaSac,
    totalSac,
    jurosSac,
    economiaSac: totalPrice - totalSac
  }
}

export function calcularCambioVET({ valorBRL, moeda, cotacaoComercial }) {
  const spreadPercent = 1.5
  const iofPercent = 1.1
  const taxaEfetiva = cotacaoComercial * (1 + (spreadPercent + iofPercent) / 100)
  const valorEstrangeiro = valorBRL / taxaEfetiva
  const custoTaxasBRL = valorBRL - valorEstrangeiro * cotacaoComercial

  return { moeda, cotacaoComercial, spreadPercent, iofPercent, taxaEfetiva, valorEstrangeiro, custoTaxasBRL }
}
