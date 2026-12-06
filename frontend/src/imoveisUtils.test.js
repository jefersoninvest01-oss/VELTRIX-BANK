import test from "node:test"
import assert from "node:assert/strict"
import { calcularParcelasImobiliarias } from "./imoveisUtils.js"

test("calcula parcelas Price e SAC sobre o saldo após a entrada", () => {
  const price = calcularParcelasImobiliarias({
    valor: 300000,
    entrada: 60000,
    prazoMeses: 120,
    taxaMensal: 0.9,
    amortizacao: "PRICE",
  })
  const sac = calcularParcelasImobiliarias({
    valor: 300000,
    entrada: 60000,
    prazoMeses: 120,
    taxaMensal: 0.9,
    amortizacao: "SAC",
  })

  assert.ok(price.parcelaInicial > 0)
  assert.equal(price.parcelaInicial, price.parcelaFinal)
  assert.ok(sac.parcelaInicial > sac.parcelaFinal)
  assert.ok(sac.totalComEntrada > 60000)
})

test("calcula sem juros e recusa dados inválidos", () => {
  const semJuros = calcularParcelasImobiliarias({
    valor: 1200,
    entrada: 200,
    prazoMeses: 10,
    taxaMensal: 0,
    amortizacao: "PRICE",
  })

  assert.equal(semJuros.parcelaInicial, 100)
  assert.equal(semJuros.totalComEntrada, 1200)
  assert.equal(calcularParcelasImobiliarias({ valor: 1000, entrada: 1000, prazoMeses: 12, taxaMensal: 1 }), null)
  assert.equal(calcularParcelasImobiliarias({ valor: -1, entrada: 0, prazoMeses: 12, taxaMensal: 1 }), null)
})
