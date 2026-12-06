import { useEffect, useState } from "react"
import { filtrarAnosFipe, parsearValorFipe } from "./fipeUtils"

const API_FIPE = "https://parallelum.com.br/fipe/api/v1"
const ENDPOINTS = { Carro: "carros", Moto: "motos", Caminhão: "caminhoes" }

async function buscarJson(url, signal) {
  const resposta = await fetch(url, { signal })
  if (!resposta.ok) throw new Error(`A consulta FIPE falhou (HTTP ${resposta.status}).`)
  return resposta.json()
}

function mensagemErro(erro) {
  return erro instanceof Error ? erro.message : "Erro inesperado na consulta FIPE."
}

export function useFipe(tipoInicial = "Carro") {
  const [tipo, setTipo] = useState(tipoInicial)
  const [marcas, setMarcas] = useState([])
  const [marcaCod, setMarcaCod] = useState("")
  const [modelos, setModelos] = useState([])
  const [modeloCod, setModeloCod] = useState("")
  const [anos, setAnos] = useState([])
  const [anoCod, setAnoCod] = useState("")
  const [dadosFipe, setDadosFipe] = useState(null)
  const [carregando, setCarregando] = useState({ marcas: true, modelos: false, anos: false, valor: false })
  const [erro, setErro] = useState("")

  useEffect(() => {
    const controlador = new AbortController()

    async function carregarMarcas() {
      try {
        const dados = await buscarJson(`${API_FIPE}/${ENDPOINTS[tipo]}/marcas`, controlador.signal)
        if (!Array.isArray(dados)) throw new Error("A FIPE retornou uma lista de marcas inválida.")
        setMarcas(dados)
        if (!dados.length) setErro("A FIPE não retornou marcas para esta categoria.")
      } catch (erroConsulta) {
        if (erroConsulta.name !== "AbortError") {
          setErro(`Não foi possível carregar as marcas da FIPE: ${mensagemErro(erroConsulta)}`)
        }
      } finally {
        if (!controlador.signal.aborted) {
          setCarregando((estado) => ({ ...estado, marcas: false }))
        }
      }
    }

    carregarMarcas()
    return () => controlador.abort()
  }, [tipo])

  useEffect(() => {
    if (!marcaCod) return
    const controlador = new AbortController()

    async function carregarModelos() {
      try {
        const dados = await buscarJson(
          `${API_FIPE}/${ENDPOINTS[tipo]}/marcas/${encodeURIComponent(marcaCod)}/modelos`,
          controlador.signal,
        )
        if (!Array.isArray(dados?.modelos)) throw new Error("A FIPE retornou uma lista de modelos inválida.")
        setModelos(dados.modelos)
        if (!dados.modelos.length) setErro("A FIPE não encontrou versões para esta marca.")
      } catch (erroConsulta) {
        if (erroConsulta.name !== "AbortError") {
          setErro(`Não foi possível carregar os modelos da FIPE: ${mensagemErro(erroConsulta)}`)
        }
      } finally {
        if (!controlador.signal.aborted) {
          setCarregando((estado) => ({ ...estado, modelos: false }))
        }
      }
    }

    carregarModelos()
    return () => controlador.abort()
  }, [tipo, marcaCod])

  useEffect(() => {
    if (!marcaCod || !modeloCod) return
    const controlador = new AbortController()

    async function carregarAnos() {
      try {
        const dados = await buscarJson(
          `${API_FIPE}/${ENDPOINTS[tipo]}/marcas/${encodeURIComponent(marcaCod)}/modelos/${encodeURIComponent(modeloCod)}/anos`,
          controlador.signal,
        )
        if (!Array.isArray(dados)) throw new Error("A FIPE retornou uma lista de anos inválida.")
        const anosValidos = filtrarAnosFipe(dados)
        setAnos(anosValidos)
        if (!anosValidos.length) setErro("A FIPE não encontrou anos válidos para esta versão.")
      } catch (erroConsulta) {
        if (erroConsulta.name !== "AbortError") {
          setErro(`Não foi possível carregar os anos da FIPE: ${mensagemErro(erroConsulta)}`)
        }
      } finally {
        if (!controlador.signal.aborted) {
          setCarregando((estado) => ({ ...estado, anos: false }))
        }
      }
    }

    carregarAnos()
    return () => controlador.abort()
  }, [tipo, marcaCod, modeloCod])

  useEffect(() => {
    if (!marcaCod || !modeloCod || !anoCod) return
    const controlador = new AbortController()

    async function consultarValor() {
      try {
        const dados = await buscarJson(
          `${API_FIPE}/${ENDPOINTS[tipo]}/marcas/${encodeURIComponent(marcaCod)}/modelos/${encodeURIComponent(modeloCod)}/anos/${encodeURIComponent(anoCod)}`,
          controlador.signal,
        )
        const valor = parsearValorFipe(dados?.Valor)
        if (valor === null) throw new Error("A FIPE não retornou um valor válido para essa versão e ano.")
        setDadosFipe({ ...dados, valor })
      } catch (erroConsulta) {
        if (erroConsulta.name !== "AbortError") {
          setErro(`Não foi possível consultar o valor da FIPE: ${mensagemErro(erroConsulta)}`)
        }
      } finally {
        if (!controlador.signal.aborted) {
          setCarregando((estado) => ({ ...estado, valor: false }))
        }
      }
    }

    consultarValor()
    return () => controlador.abort()
  }, [tipo, marcaCod, modeloCod, anoCod])

  function alterarTipo(novoTipo) {
    if (!ENDPOINTS[novoTipo] || novoTipo === tipo) return
    setTipo(novoTipo)
    setMarcas([])
    setMarcaCod("")
    setModelos([])
    setModeloCod("")
    setAnos([])
    setAnoCod("")
    setDadosFipe(null)
    setCarregando({ marcas: true, modelos: false, anos: false, valor: false })
    setErro("")
  }

  function selecionarMarca(novoCodigo) {
    setMarcaCod(novoCodigo)
    setModelos([])
    setModeloCod("")
    setAnos([])
    setAnoCod("")
    setDadosFipe(null)
    setCarregando((estado) => ({ ...estado, modelos: Boolean(novoCodigo), anos: false, valor: false }))
    setErro("")
  }

  function selecionarModelo(novoCodigo) {
    setModeloCod(novoCodigo)
    setAnos([])
    setAnoCod("")
    setDadosFipe(null)
    setCarregando((estado) => ({ ...estado, anos: Boolean(novoCodigo), valor: false }))
    setErro("")
  }

  function selecionarAno(novoCodigo) {
    setAnoCod(novoCodigo)
    setDadosFipe(null)
    setCarregando((estado) => ({ ...estado, valor: Boolean(novoCodigo) }))
    setErro("")
  }

  return {
    tipo,
    alterarTipo,
    marcas,
    marcaCod,
    marcaNome: marcas.find((marca) => String(marca.codigo) === marcaCod)?.nome || "",
    selecionarMarca,
    modelos,
    modeloCod,
    modeloNome: modelos.find((modelo) => String(modelo.codigo) === modeloCod)?.nome || "",
    selecionarModelo,
    anos,
    anoCod,
    anoNome: anos.find((ano) => String(ano.codigo) === anoCod)?.nome || "",
    selecionarAno,
    dadosFipe,
    carregando,
    erro,
  }
}
