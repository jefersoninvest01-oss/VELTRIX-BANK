import { useEffect, useMemo, useState } from "react"
import { calcularParcelasImobiliarias } from "./imoveisUtils"

const ESTADOS = [
  { uf: "AC", nome: "Acre", regiao: "Norte" },
  { uf: "AL", nome: "Alagoas", regiao: "Nordeste" },
  { uf: "AP", nome: "Amapá", regiao: "Norte" },
  { uf: "AM", nome: "Amazonas", regiao: "Norte" },
  { uf: "BA", nome: "Bahia", regiao: "Nordeste" },
  { uf: "CE", nome: "Ceará", regiao: "Nordeste" },
  { uf: "DF", nome: "Distrito Federal", regiao: "Centro-Oeste" },
  { uf: "ES", nome: "Espírito Santo", regiao: "Sudeste" },
  { uf: "GO", nome: "Goiás", regiao: "Centro-Oeste" },
  { uf: "MA", nome: "Maranhão", regiao: "Nordeste" },
  { uf: "MT", nome: "Mato Grosso", regiao: "Centro-Oeste" },
  { uf: "MS", nome: "Mato Grosso do Sul", regiao: "Centro-Oeste" },
  { uf: "MG", nome: "Minas Gerais", regiao: "Sudeste" },
  { uf: "PA", nome: "Pará", regiao: "Norte" },
  { uf: "PB", nome: "Paraíba", regiao: "Nordeste" },
  { uf: "PR", nome: "Paraná", regiao: "Sul" },
  { uf: "PE", nome: "Pernambuco", regiao: "Nordeste" },
  { uf: "PI", nome: "Piauí", regiao: "Nordeste" },
  { uf: "RJ", nome: "Rio de Janeiro", regiao: "Sudeste" },
  { uf: "RN", nome: "Rio Grande do Norte", regiao: "Nordeste" },
  { uf: "RS", nome: "Rio Grande do Sul", regiao: "Sul" },
  { uf: "RO", nome: "Rondônia", regiao: "Norte" },
  { uf: "RR", nome: "Roraima", regiao: "Norte" },
  { uf: "SC", nome: "Santa Catarina", regiao: "Sul" },
  { uf: "SP", nome: "São Paulo", regiao: "Sudeste" },
  { uf: "SE", nome: "Sergipe", regiao: "Nordeste" },
  { uf: "TO", nome: "Tocantins", regiao: "Norte" },
]

const MODALIDADES = [
  { id: "residencial-sfh", nome: "Compra residencial • SFH", detalhe: "Imóvel novo ou usado • enquadramento depende das regras vigentes" },
  { id: "residencial-sfi", nome: "Compra residencial • SFI", detalhe: "Aquisição imobiliária • condições definidas pela instituição" },
  { id: "mcmv", nome: "Minha Casa, Minha Vida", detalhe: "Programa habitacional • elegibilidade não verificada pelo protótipo" },
  { id: "terreno", nome: "Compra de terreno", detalhe: "Lote urbano • condições variam por instituição" },
  { id: "terreno-construcao", nome: "Terreno + construção", detalhe: "Aquisição do lote e execução da obra" },
  { id: "construcao", nome: "Construção", detalhe: "Obra em terreno próprio" },
  { id: "reforma", nome: "Reforma ou ampliação", detalhe: "Melhorias e conclusão de imóvel" },
  { id: "comercial", nome: "Imóvel comercial", detalhe: "Salas, lojas e outros imóveis comerciais" },
  { id: "home-equity", nome: "Crédito com imóvel em garantia", detalhe: "Home Equity • crédito com garantia imobiliária" },
]

const REGIOES = ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"]
const PRAZOS = [60, 120, 180, 240, 300, 360, 420]
const API_LOCALIDADES_IBGE = "https://servicodados.ibge.gov.br/api/v1/localidades"
const MUNICIPIOS_VAZIOS = []

function mensagemErro(erro) {
  return erro instanceof Error ? erro.message : "Não foi possível carregar os municípios."
}

export default function ImoveisFinanciamentoPanel({ formatarMoeda, onAbrirConsorcio }) {
  const [regiao, setRegiao] = useState("")
  const [uf, setUf] = useState("")
  const [dadosMunicipios, setDadosMunicipios] = useState({ uf: "", lista: [], erro: "" })
  const [municipio, setMunicipio] = useState("")
  const [buscaMunicipio, setBuscaMunicipio] = useState("")
  const [bairro, setBairro] = useState("")
  const [perfilArea, setPerfilArea] = useState("nao-informado")
  const [tipoImovel, setTipoImovel] = useState("Apartamento")
  const [origemValor, setOrigemValor] = useState("anuncio")
  const [modalidade, setModalidade] = useState("residencial-sfh")
  const [areaM2, setAreaM2] = useState("")
  const [quartos, setQuartos] = useState("")
  const [valor, setValor] = useState("")
  const [valorGarantia, setValorGarantia] = useState("")
  const [entrada, setEntrada] = useState("")
  const [prazoMeses, setPrazoMeses] = useState(360)
  const [taxaMensal, setTaxaMensal] = useState("0.95")
  const [amortizacao, setAmortizacao] = useState("PRICE")
  const [mostrarSimulacao, setMostrarSimulacao] = useState(false)

  const fmt =
    formatarMoeda ||
    ((numero) => Number(numero || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }))
  const estadosDisponiveis = useMemo(
    () => ESTADOS.filter((estado) => !regiao || estado.regiao === regiao),
    [regiao],
  )
  const municipios = dadosMunicipios.uf === uf ? dadosMunicipios.lista : MUNICIPIOS_VAZIOS
  const carregandoMunicipios = Boolean(uf) && dadosMunicipios.uf !== uf
  const erroMunicipios = dadosMunicipios.uf === uf ? dadosMunicipios.erro : ""
  const municipiosFiltrados = useMemo(() => {
    const termo = buscaMunicipio.trim().toLocaleLowerCase("pt-BR")
    return municipios.filter((item) => item.nome.toLocaleLowerCase("pt-BR").includes(termo))
  }, [buscaMunicipio, municipios])
  const modalidadeSelecionada = MODALIDADES.find((item) => item.id === modalidade)
  const valorOperacao = Number(valor)
  const valorEntrada = modalidade === "home-equity" ? 0 : Number(entrada || 0)
  const taxa = Number(taxaMensal)
  const simulacao = calcularParcelasImobiliarias({
    valor: valorOperacao,
    entrada: valorEntrada,
    prazoMeses,
    taxaMensal: taxa,
    amortizacao,
  })
  const estadoSelecionado = ESTADOS.find((item) => item.uf === uf)

  useEffect(() => {
    if (!uf) return undefined

    const controlador = new AbortController()

    async function carregarMunicipios() {
      try {
        const resposta = await fetch(
          `${API_LOCALIDADES_IBGE}/estados/${uf}/municipios?orderBy=nome`,
          { signal: controlador.signal },
        )
        if (!resposta.ok) throw new Error(`Consulta de municípios falhou (HTTP ${resposta.status}).`)
        const dados = await resposta.json()
        if (!Array.isArray(dados)) throw new Error("O IBGE retornou uma lista de municípios inválida.")
        if (!controlador.signal.aborted) setDadosMunicipios({ uf, lista: dados, erro: "" })
      } catch (erro) {
        if (!controlador.signal.aborted) setDadosMunicipios({ uf, lista: [], erro: mensagemErro(erro) })
      }
    }

    carregarMunicipios()
    return () => controlador.abort()
  }, [uf])

  function alterarRegiao(novaRegiao) {
    setRegiao(novaRegiao)
    setUf("")
    setMunicipio("")
    setBuscaMunicipio("")
  }

  function alterarUf(novaUf) {
    setUf(novaUf)
    setMunicipio("")
    setBuscaMunicipio("")
    setDadosMunicipios({ uf: "", lista: [], erro: "" })
  }

  function simular(evento) {
    evento.preventDefault()
    setMostrarSimulacao(true)
  }

  const camposValidos = Number.isFinite(valorOperacao) &&
    valorOperacao > 0 &&
    (modalidade === "home-equity" || (Number.isFinite(valorEntrada) && valorEntrada >= 0 && valorEntrada < valorOperacao)) &&
    (modalidade !== "home-equity" || (Number(valorGarantia) > 0 && Number.isFinite(Number(valorGarantia)))) &&
    Number.isFinite(taxa) &&
    taxa >= 0

  return (
    <div style={{ display: "grid", gap: "18px" }}>
      <section style={{ padding: "16px", border: "1px solid #bfdbfe", borderRadius: "10px", background: "#eff6ff" }}>
        <strong style={{ color: "#1e3a8a" }}>Consulta nacional de localização • 5 regiões e 27 UFs</strong>
        <p style={{ margin: "6px 0 0", color: "#334155", fontSize: "12px", lineHeight: 1.55 }}>
          Estados e municípios são carregados do serviço de localidades do IBGE. O bairro, o perfil de valorização e o valor do imóvel são informados pelo cliente: este protótipo não consulta anúncios, avaliações imobiliárias ou preços atuais por bairro.
        </p>
      </section>

      <form onSubmit={simular} style={{ display: "grid", gap: "18px" }}>
        <section style={{ padding: "18px", border: "1px solid #e2e8f0", borderRadius: "12px", background: "#fff" }}>
          <h4 style={{ margin: "0 0 14px", color: "#0f172a" }}>1. Localização e dados do imóvel</h4>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "12px" }}>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Região
              <select value={regiao} onChange={(evento) => alterarRegiao(evento.target.value)}>
                <option value="">Todas as regiões</option>
                {REGIOES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Estado (UF)
              <select value={uf} onChange={(evento) => alterarUf(evento.target.value)}>
                <option value="">Selecione um estado</option>
                {estadosDisponiveis.map((item) => (
                  <option key={item.uf} value={item.uf}>{item.nome} ({item.uf})</option>
                ))}
              </select>
            </label>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Buscar município
              <input
                type="search"
                value={buscaMunicipio}
                onChange={(evento) => setBuscaMunicipio(evento.target.value)}
                disabled={!uf || carregandoMunicipios || municipios.length === 0}
                placeholder="Digite o nome da cidade"
              />
            </label>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Município
              <select
                value={municipio}
                onChange={(evento) => setMunicipio(evento.target.value)}
                disabled={!uf || carregandoMunicipios || municipiosFiltrados.length === 0}
              >
                <option value="">{carregandoMunicipios ? "Carregando municípios..." : "Selecione um município"}</option>
                {municipiosFiltrados.map((item) => (
                  <option key={item.id} value={item.nome}>{item.nome}</option>
                ))}
              </select>
            </label>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Bairro
              <input
                type="text"
                value={bairro}
                onChange={(evento) => setBairro(evento.target.value)}
                placeholder="Informe o bairro do imóvel"
              />
            </label>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Perfil da área (informado pelo cliente)
              <select value={perfilArea} onChange={(evento) => setPerfilArea(evento.target.value)}>
                <option value="nao-informado">Não informado</option>
                <option value="valorizada">Área mais valorizada</option>
                <option value="intermediaria">Área intermediária</option>
                <option value="acessivel">Área mais acessível</option>
              </select>
            </label>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Tipo de imóvel
              <select value={tipoImovel} onChange={(evento) => setTipoImovel(evento.target.value)}>
                <option>Apartamento</option>
                <option>Casa</option>
                <option>Terreno</option>
                <option>Sala ou loja comercial</option>
                <option>Imóvel rural</option>
              </select>
            </label>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Origem do valor informado
              <select value={origemValor} onChange={(evento) => setOrigemValor(evento.target.value)}>
                <option value="anuncio">Anúncio de venda</option>
                <option value="avaliacao">Avaliação profissional</option>
                <option value="cliente">Estimativa informada pelo cliente</option>
                <option value="obra">Orçamento de obra ou reforma</option>
              </select>
            </label>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Área aproximada (m²)
              <input type="number" min="1" step="1" value={areaM2} onChange={(evento) => setAreaM2(evento.target.value)} />
            </label>
            {tipoImovel !== "Terreno" && (
              <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
                Quartos (opcional)
                <input type="number" min="0" step="1" value={quartos} onChange={(evento) => setQuartos(evento.target.value)} />
              </label>
            )}
          </div>
          {carregandoMunicipios && <p role="status" style={{ margin: "10px 0 0", color: "#475569", fontSize: "12px" }}>Carregando municípios do IBGE...</p>}
          {erroMunicipios && <p role="alert" style={{ margin: "10px 0 0", color: "#b91c1c", fontSize: "12px" }}>{erroMunicipios}</p>}
          {estadoSelecionado && municipio && (
            <p style={{ margin: "12px 0 0", color: "#475569", fontSize: "12px" }}>
              Local selecionado: {municipio}{bairro.trim() ? `, ${bairro.trim()}` : ""} — {estadoSelecionado.nome} ({estadoSelecionado.uf}) • Região {estadoSelecionado.regiao}
            </p>
          )}
        </section>

        <section style={{ padding: "18px", border: "1px solid #e2e8f0", borderRadius: "12px", background: "#fff" }}>
          <h4 style={{ margin: "0 0 6px", color: "#0f172a" }}>2. Modalidade de crédito imobiliário</h4>
          <p style={{ margin: "0 0 14px", color: "#475569", fontSize: "12px" }}>
            Opções para simulação. A disponibilidade, as regras de enquadramento e as condições reais dependem da instituição financeira.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "10px" }}>
            {MODALIDADES.map((item) => {
              const selecionada = modalidade === item.id
              return (
                <button
                  type="button"
                  key={item.id}
                  aria-pressed={selecionada}
                  onClick={() => {
                    setModalidade(item.id)
                    setMostrarSimulacao(false)
                  }}
                  style={{
                    padding: "12px",
                    border: selecionada ? "2px solid #0052cc" : "1px solid #cbd5e1",
                    borderRadius: "9px",
                    background: selecionada ? "#eff6ff" : "#fff",
                    color: "#0f172a",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <strong style={{ display: "block", fontSize: "13px" }}>{item.nome}</strong>
                  <span style={{ display: "block", marginTop: "5px", color: "#475569", fontSize: "11.5px", lineHeight: 1.4 }}>{item.detalhe}</span>
                </button>
              )
            })}
          </div>
          <div style={{ marginTop: "12px", padding: "12px", borderRadius: "8px", background: "#f8fafc", color: "#475569", fontSize: "12px", lineHeight: 1.5 }}>
            Para consórcio imobiliário, use a aba <strong>Consórcios Nacionais</strong>. A contemplação não é imediata nem garantida.
            {" "}
            {onAbrirConsorcio && (
              <button type="button" className="btn btn-navy" onClick={onAbrirConsorcio} style={{ width: "auto", padding: "6px 10px" }}>
                Ver consórcio
              </button>
            )}
          </div>
        </section>

        <section style={{ padding: "18px", border: "1px solid #e2e8f0", borderRadius: "12px", background: "#fff" }}>
          <h4 style={{ margin: "0 0 14px", color: "#0f172a" }}>3. Valores e condições da simulação</h4>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "12px" }}>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              {modalidade === "home-equity" ? "Crédito desejado (R$)" : "Valor do imóvel ou projeto (R$)"}
              <input
                type="number"
                min="1"
                step="any"
                value={valor}
                onChange={(evento) => {
                  setValor(evento.target.value)
                  setMostrarSimulacao(false)
                }}
                required
              />
            </label>
            {modalidade !== "home-equity" && (
              <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
                Entrada (R$)
                <input
                  type="number"
                  min="0"
                  max={valorOperacao > 0 ? valorOperacao - 1 : undefined}
                  step="1000"
                  value={entrada}
                  onChange={(evento) => {
                    setEntrada(evento.target.value)
                    setMostrarSimulacao(false)
                  }}
                />
              </label>
            )}
            {modalidade === "home-equity" && (
              <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
                Valor informado do imóvel em garantia (R$)
                <input
                  type="number"
                  min="1"
                  step="any"
                  value={valorGarantia}
                  onChange={(evento) => { setValorGarantia(evento.target.value); setMostrarSimulacao(false) }}
                  required
                />
              </label>
            )}
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Prazo
              <select value={prazoMeses} onChange={(evento) => { setPrazoMeses(Number(evento.target.value)); setMostrarSimulacao(false) }}>
                {PRAZOS.map((item) => <option key={item} value={item}>{item} meses</option>)}
              </select>
            </label>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Taxa mensal de cenário (%)
              <input
                type="number"
                min="0"
                max="10"
                step="0.01"
                value={taxaMensal}
                onChange={(evento) => { setTaxaMensal(evento.target.value); setMostrarSimulacao(false) }}
                required
              />
            </label>
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Sistema de amortização
              <select value={amortizacao} onChange={(evento) => { setAmortizacao(evento.target.value); setMostrarSimulacao(false) }}>
                <option value="PRICE">Price • parcela constante</option>
                <option value="SAC">SAC • parcelas decrescentes</option>
              </select>
            </label>
          </div>
          <p style={{ margin: "12px 0", color: "#64748b", fontSize: "11.5px", lineHeight: 1.5 }}>
            O valor do imóvel deve vir de anúncio, avaliação ou dado fornecido pelo cliente. A taxa inicial de 0,95% a.m. é apenas um parâmetro ajustável para demonstração; não representa taxa de mercado ou proposta de instituição.
          </p>
          <button type="submit" className="btn btn-primary" style={{ width: "auto", padding: "10px 16px" }}>
            Simular financiamento
          </button>
          {mostrarSimulacao && !camposValidos && (
            <p role="alert" style={{ margin: "12px 0 0", color: "#b91c1c", fontSize: "12px" }}>
              Informe um valor válido e, quando aplicável, uma entrada menor que o valor do imóvel ou projeto.
            </p>
          )}
        </section>
      </form>

      {mostrarSimulacao && camposValidos && simulacao && (
        <section aria-live="polite" style={{ padding: "18px", border: "1px solid #bfdbfe", borderRadius: "12px", background: "#eff6ff" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <span className="badge badge-in">Simulação local • sem aprovação ou contratação</span>
              <h4 style={{ margin: "10px 0 4px", color: "#0f172a" }}>{modalidadeSelecionada?.nome} · {tipoImovel}</h4>
              <p style={{ margin: 0, color: "#475569", fontSize: "12px" }}>
                {[bairro, municipio, estadoSelecionado?.uf].filter(Boolean).join(" • ") || "Localização não informada"}
                {areaM2 ? ` • ${areaM2} m²` : ""}
                {quartos && tipoImovel !== "Terreno" ? ` • ${quartos} quartos` : ""}
                  {modalidade !== "home-equity" ? ` • Valor informado com base em ${origemValor === "avaliacao" ? "avaliação profissional" : origemValor === "cliente" ? "estimativa do cliente" : origemValor === "obra" ? "orçamento de obra/reforma" : "anúncio de venda"}` : ""}
                {perfilArea !== "nao-informado" ? ` • Perfil de área ${perfilArea === "valorizada" ? "mais valorizada" : perfilArea === "acessivel" ? "mais acessível" : "intermediária"} (informado pelo cliente)` : ""}
              </p>
            </div>
            <strong style={{ color: "#0052cc", fontSize: "21px" }}>{fmt(valorOperacao)}</strong>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "10px", marginTop: "16px" }}>
            {modalidade !== "home-equity" && <div><small>Entrada</small><strong style={{ display: "block" }}>{fmt(valorEntrada)}</strong></div>}
            {modalidade === "home-equity" && <div><small>Valor informado do imóvel em garantia</small><strong style={{ display: "block" }}>{fmt(Number(valorGarantia))}</strong></div>}
            {modalidade === "home-equity" && (
              <div>
                <small>Crédito / garantia (indicador)</small>
                <strong style={{ display: "block" }}>{((valorOperacao / Number(valorGarantia)) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</strong>
              </div>
            )}
            {modalidade !== "home-equity" && Number(areaM2) > 0 && (
              <div><small>Valor informado por m²</small><strong style={{ display: "block" }}>{fmt(valorOperacao / Number(areaM2))}/m²</strong></div>
            )}
            <div><small>Saldo simulado</small><strong style={{ display: "block" }}>{fmt(simulacao.saldo)}</strong></div>
            <div><small>{amortizacao === "SAC" ? "1ª parcela estimada" : "Parcela mensal estimada"}</small><strong style={{ display: "block" }}>{fmt(simulacao.parcelaInicial)}</strong></div>
            {amortizacao === "SAC" && <div><small>Última parcela estimada</small><strong style={{ display: "block" }}>{fmt(simulacao.parcelaFinal)}</strong></div>}
            <div><small>Total estimado incluindo entrada</small><strong style={{ display: "block" }}>{fmt(simulacao.totalComEntrada)}</strong></div>
            <div><small>Juros estimados</small><strong style={{ display: "block" }}>{fmt(simulacao.juros)}</strong></div>
          </div>
          <p style={{ margin: "14px 0 0", color: "#475569", fontSize: "11.5px", lineHeight: 1.5 }}>
            Cenário de {prazoMeses} meses a {taxa.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% a.m. pelo sistema {amortizacao}. Cálculo ilustrativo sem seguros, tarifas, impostos, correção monetária, avaliação, custos cartorários ou análise de crédito. Condições reais devem ser confirmadas com uma instituição autorizada.
          </p>
        </section>
      )}
    </div>
  )
}
