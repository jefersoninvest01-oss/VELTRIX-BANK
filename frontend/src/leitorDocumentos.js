const TAMANHO_MAXIMO = 15 * 1024 * 1024
const MAXIMO_PAGINAS_OCR = 5

export async function lerDocumentoLocalmente(arquivo, aoProgredir = () => {}) {
  if (!arquivo) throw new Error("Selecione um arquivo para leitura.")
  if (arquivo.size > TAMANHO_MAXIMO) throw new Error("O arquivo deve ter no máximo 15 MB.")

  const ehPdf = arquivo.type === "application/pdf" || arquivo.name.toLowerCase().endsWith(".pdf")
  if (!ehPdf && !arquivo.type.startsWith("image/")) {
    throw new Error("Formato não suportado. Envie um PDF ou uma imagem.")
  }

  let documentoPdf
  let worker

  try {
    let paginas = []

    if (ehPdf) {
      const [{ getDocument, GlobalWorkerOptions }, pdfWorker] = await Promise.all([
        import("pdfjs-dist"),
        import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
      ])
      GlobalWorkerOptions.workerSrc = pdfWorker.default
      documentoPdf = await getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()) }).promise
      const limite = Math.min(documentoPdf.numPages, MAXIMO_PAGINAS_OCR)

      for (let numero = 1; numero <= limite; numero++) {
        const pagina = await documentoPdf.getPage(numero)
        const conteudo = await pagina.getTextContent()
        const textoPdf = conteudo.items
          .map((item) => ("str" in item ? item.str : ""))
          .filter(Boolean)
          .join(" ")
          .trim()

        paginas.push({ pagina, texto: textoPdf })
      }

      const avisoPaginas =
        documentoPdf.numPages > MAXIMO_PAGINAS_OCR
          ? `\n\nAviso: foram lidas somente as primeiras ${MAXIMO_PAGINAS_OCR} páginas.`
          : ""
      if (paginas.every((pagina) => pagina.text.length > 20)) {
        return paginas.map((pagina) => pagina.text).join("\n\n") + avisoPaginas
      }
    }

    const [{ createWorker }, tesseractWorker] = await Promise.all([
      import("tesseract.js"),
      import("tesseract.js/dist/worker.min.js?url"),
    ])
    worker = await createWorker("por", undefined, {
      workerPath: tesseractWorker.default,
      logger: (evento) => {
        if (typeof evento.progress === "number") {
          aoProgredir(Math.round(evento.progress * 100))
        }
      },
    })

    if (!ehPdf) {
      const resultado = await worker.recognize(arquivo)
      return resultado.data.text.trim()
    }

    const textos = []
    for (let indice = 0; indice < paginas.length; indice++) {
      const { pagina, texto } = paginas[indice]
      if (texto.length > 20) {
        textos.push(texto)
        continue
      }

      const escala = 1.7
      const viewport = pagina.getViewport({ scale: escala })
      const canvas = document.createElement("canvas")
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      const contexto = canvas.getContext("2d")
      if (!contexto) throw new Error("Não foi possível preparar a página para leitura.")

      await pagina.render({ canvasContext: contexto, viewport }).promise
      const resultado = await worker.recognize(canvas)
      textos.push(resultado.data.text.trim())
      aoProgredir(Math.round(((indice + 1) / paginas.length) * 100))
      canvas.width = 0
      canvas.height = 0
    }

    const avisoPaginas =
      documentoPdf.numPages > MAXIMO_PAGINAS_OCR
        ? `\n\nAviso: foram lidas somente as primeiras ${MAXIMO_PAGINAS_OCR} páginas.`
        : ""

    return textos.join("\n\n") + avisoPaginas
  } finally {
    if (worker) await worker.terminate()
    if (documentoPdf) await documentoPdf.destroy()
  }
}
