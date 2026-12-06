export function abrirRascunhoEmail({ emailDestino, titulo, mensagem }) {
  const destino = String(emailDestino || "").trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destino)) {
    throw new Error("Informe um endereço de e-mail válido.")
  }

  const url = new URL(`mailto:${destino}`)
  url.searchParams.set("subject", titulo)
  url.searchParams.set("body", mensagem)
  window.location.href = url.toString()
}

export async function enviarEmailDemonstrativo({ emailDestino, mensagem, tipo }) {
  const apiBase = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:3001").replace(/\/+$/, "")
  const resposta = await fetch(`${apiBase}/api/demo/emails`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ emailDestino, mensagem, tipo }),
  })
  const resultado = await resposta.json()

  if (!resposta.ok) {
    throw new Error(resultado.erro || "Não foi possível enviar a proposta demonstrativa.")
  }

  return resultado
}
