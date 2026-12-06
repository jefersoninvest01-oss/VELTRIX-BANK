export function parsearValorFipe(valor) {
  if (typeof valor !== "string") return null

  const normalizado = valor.replace(/[^\d,]/g, "").replace(",", ".")
  const numero = Number(normalizado)

  return Number.isFinite(numero) && numero > 0 ? numero : null
}

export function filtrarAnosFipe(anos, anoMaximo = new Date().getFullYear() + 1) {
  if (!Array.isArray(anos)) return []

  return anos.filter((item) => {
    const ano = Number(String(item?.nome || "").match(/^\d{4}(?=\s|$)/)?.[0])
    return Number.isInteger(ano) && ano >= 1900 && ano <= anoMaximo
  })
}
