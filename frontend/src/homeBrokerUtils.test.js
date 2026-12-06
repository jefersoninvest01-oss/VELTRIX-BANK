import assert from "node:assert/strict"
import test from "node:test"
import { calcularProventoDemonstrativo, validarQuantidadeOrdem } from "./homeBrokerUtils.js"

test("calcula provento demonstrativo pela quantidade de unidades", () => {
  const resultado = calcularProventoDemonstrativo({
    quantidade: 20,
    valorPorUnidade: 0.35,
    moeda: "BRL",
  })

  assert.equal(resultado.valido, true)
  assert.equal(resultado.valorBRL, 7)
})

test("converte provento internacional usando o câmbio demonstrativo informado", () => {
  const resultado = calcularProventoDemonstrativo({
    quantidade: 5,
    valorPorUnidade: 0.3,
    moeda: "USD",
    cambioBRL: 5.75,
  })

  assert.equal(resultado.valido, true)
  assert.equal(resultado.valorBRL, 8.63)
})

test("recusa proventos com dados inválidos", () => {
  const semUnidades = calcularProventoDemonstrativo({
    quantidade: 0,
    valorPorUnidade: 0.5,
    moeda: "BRL",
  })
  const moedaDesconhecida = calcularProventoDemonstrativo({
    quantidade: 5,
    valorPorUnidade: 0.5,
    moeda: "EUR",
  })

  assert.equal(semUnidades.valido, false)
  assert.equal(moedaDesconhecida.valido, false)
})

test("ordens de ação fracionária B3 rejeitam quantidades acima de 99", () => {
  const resultado = validarQuantidadeOrdem({
    mercado: "B3",
    tipoAtivo: "ACAO",
    modoB3: "FRACIONARIO",
    quantidade: 100,
  })

  assert.equal(resultado.valido, false)
})
