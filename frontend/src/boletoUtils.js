function modulo10(valor) {
  let soma = 0
  let multiplicador = 2
  for (let indice = valor.length - 1; indice >= 0; indice--) {
    let produto = Number(valor[indice]) * multiplicador
    if (produto > 9) produto -= 9
    soma += produto
    multiplicador = multiplicador === 2 ? 1 : 2
  }
  return (10 - (soma % 10)) % 10
}

function modulo11Bancario(valor) {
  let soma = 0
  let peso = 2
  for (let indice = valor.length - 1; indice >= 0; indice--) {
    soma += Number(valor[indice]) * peso
    peso = peso === 9 ? 2 : peso + 1
  }
  const digito = 11 - (soma % 11)
  return digito === 0 || digito === 10 || digito === 11 ? 1 : digito
}

function converterLinhaBancaria(digitos) {
  const campos = [
    { dados: digitos.slice(0, 9), verificador: digitos[9] },
    { dados: digitos.slice(10, 20), verificador: digitos[20] },
    { dados: digitos.slice(21, 31), verificador: digitos[31] },
  ]
  const dvGeral = digitos[32]
  const fatorEValor = digitos.slice(33, 47)
  const codigoBarras =
    digitos.slice(0, 4) + dvGeral + fatorEValor +
    campos[0].dados.slice(-5) + campos[1].dados + campos[2].dados
  const camposValidos = campos.every((campo) => modulo10(campo.dados) === Number(campo.verificador))
  const dvGeralValido =
    modulo11Bancario(codigoBarras.slice(0, 4) + codigoBarras.slice(5)) === Number(dvGeral)

  return { codigoBarras, valido: camposValidos && dvGeralValido }
}

function converterLinhaArrecadacao(digitos) {
  const campos = Array.from({ length: 4 }, (_, indice) => digitos.slice(indice * 12, indice * 12 + 12))
  const codigoBarras = campos.map((campo) => campo.slice(0, 11)).join("")
  const referencia = codigoBarras[2]
  const modulo = referencia === "6" || referencia === "7" ? modulo10 : modulo11Bancario
  const valido = campos.every((campo) => modulo(campo.slice(0, 11)) === Number(campo[11]))
  const centavos = referencia === "6" || referencia === "7" ? Number(codigoBarras.slice(4, 15)) : null

  return {
    codigoBarras,
    valido,
    valor: centavos === null ? null : centavos / 100,
    tipo: "arrecadacao",
  }
}

function dataDoFator(fatorTexto) {
  const fator = Number(fatorTexto)
  if (!fator) return "À vista / sem vencimento informado"
  const base = new Date(2025, 1, 22)
  base.setDate(base.getDate() + (fator >= 1000 ? fator - 1000 : fator))
  return base.toLocaleDateString("pt-BR")
}

export function interpretarCodigoBoleto(valor) {
  const digitos = String(valor || "").replace(/\D/g, "")
  if (digitos.length === 47) {
    const resultado = converterLinhaBancaria(digitos)
    return interpretarCodigoBarras(resultado.codigoBarras, resultado.valido, "linha digitável")
  }

  if (digitos.length === 48 && digitos.startsWith("8")) {
    const resultado = converterLinhaArrecadacao(digitos)
    return interpretarCodigoBarras(resultado.codigoBarras, resultado.valido, "linha de arrecadação", resultado.valor)
  }

  if (digitos.length === 44) {
    const tipo = digitos.startsWith("8") ? "arrecadacao" : "bancario"
    return interpretarCodigoBarras(digitos, tipo === "bancario", "código de barras", null, tipo)
  }

  return null
}

function interpretarCodigoBarras(codigo, dvCamposValido, origem, valorArrecadacao = null, tipoForcado = "") {
  const tipo = tipoForcado || (codigo.startsWith("8") ? "arrecadacao" : "bancario")
  const banco = tipo === "bancario" ? codigo.slice(0, 3) : ""
  const dvGeral = tipo === "bancario" ? codigo[4] : codigo[3]
  const dvGeralValido =
    tipo !== "bancario" ||
    modulo11Bancario(codigo.slice(0, 4) + codigo.slice(5)) === Number(dvGeral)

  if (tipo === "arrecadacao") {
    const referencia = codigo[2]
    const valor = valorArrecadacao ?? (
      referencia === "6" || referencia === "7" ? Number(codigo.slice(4, 15)) / 100 : null
    )
    return {
      tipo: "Convênio / arrecadação",
      banco: "Código de arrecadação — convênio",
      vencimento: "Conforme guia do órgão emissor",
      valor,
      codigoLimpo: codigo,
      origem,
      valido: dvCamposValido,
      validacaoPossivel: origem !== "código de barras",
      dvGeral,
      requerConsulta: valor === null,
    }
  }

  const fator = codigo.slice(5, 9)
  const centavos = Number(codigo.slice(9, 19))
  return {
    tipo: "Boleto bancário (FEBRABAN)",
    banco: banco,
    vencimento: dataDoFator(fator),
    valor: centavos / 100,
    codigoLimpo: codigo,
    origem,
    valido: dvCamposValido && dvGeralValido,
    validacaoPossivel: true,
    dvGeral,
    requerConsulta: false,
  }
}
