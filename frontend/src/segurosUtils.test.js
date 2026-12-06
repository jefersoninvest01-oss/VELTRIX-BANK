import assert from "node:assert/strict"
import test from "node:test"
import { calcularEstimativaSeguro } from "./segurosUtils.js"

test("seguro de vida aumenta a estimativa conforme a faixa etária", () => {
  const jovem = calcularEstimativaSeguro("vida", { idade: 25, capital: 200_000 })
  const maisVelho = calcularEstimativaSeguro("vida", { idade: 65, capital: 200_000 })

  assert.equal(jovem.disponivel, true)
  assert.equal(maisVelho.disponivel, true)
  assert.ok(maisVelho.minimo > jovem.minimo)
})

test("plano de saúde soma faixas etárias de dependentes", () => {
  const individual = calcularEstimativaSeguro("saude", { idades: [35], rede: "regional", coparticipacao: false })
  const familiar = calcularEstimativaSeguro("saude", { idades: [35, 8], rede: "regional", coparticipacao: false })

  assert.equal(individual.disponivel, true)
  assert.equal(familiar.disponivel, true)
  assert.ok(familiar.minimo > individual.minimo)
})

test("seguro viagem considera duração e destino", () => {
  const nacional = calcularEstimativaSeguro("viagem", { idade: 30, dias: 7, destino: "nacional" })
  const internacional = calcularEstimativaSeguro("viagem", { idade: 30, dias: 14, destino: "internacional" })

  assert.equal(nacional.disponivel, true)
  assert.ok(internacional.minimo > nacional.minimo)
})

test("seguro residencial depende do imóvel e da cobertura, não da idade", () => {
  const basico = calcularEstimativaSeguro("residencial", { valorImovel: 300_000, tipoImovel: "apartamento" })
  const completo = calcularEstimativaSeguro("residencial", { valorImovel: 300_000, tipoImovel: "apartamento", cobertura: "completa" })

  assert.equal(basico.disponivel, true)
  assert.ok(completo.minimo > basico.minimo)
})

test("modalidades fora dos limites demonstrativos retornam motivo explícito", () => {
  const viagemForaDaFaixa = calcularEstimativaSeguro("viagem", { idade: 90, dias: 7, destino: "internacional" })

  assert.equal(viagemForaDaFaixa.disponivel, false)
  assert.match(viagemForaDaFaixa.motivo, /idade entre 18 e 85/)
})
