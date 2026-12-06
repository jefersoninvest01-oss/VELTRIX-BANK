import test from "node:test"
import assert from "node:assert/strict"
import { filtrarAnosFipe, parsearValorFipe } from "./fipeUtils.js"

test("converte valor FIPE em formato brasileiro para número", () => {
  assert.equal(parsearValorFipe("R$ 74.009,00"), 74009)
  assert.equal(parsearValorFipe("R$ 1.234.567,89"), 1234567.89)
})

test("recusa valor FIPE vazio ou inválido", () => {
  assert.equal(parsearValorFipe(""), null)
  assert.equal(parsearValorFipe("Consulte a FIPE"), null)
  assert.equal(parsearValorFipe("R$ 0,00"), null)
})

test("remove entradas que não representam anos de modelo", () => {
  assert.deepEqual(
    filtrarAnosFipe(
      [{ nome: "32000 Flex" }, { nome: "2026 Flex" }, { nome: "1899 Gasolina" }],
      2027,
    ),
    [{ nome: "2026 Flex" }],
  )
})
