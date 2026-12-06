import { useMemo, useState } from "react"
import { abrirRascunhoEmail, enviarEmailDemonstrativo } from "./emailService"
import { useFipe } from "./useFipe"

const PRAZOS_DISPONIVEIS = [12, 24, 36, 48, 60]
const TAXA_MENSAL_DEMONSTRATIVA = 0.0139
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:3001").replace(/\/+$/, "")

function normalizarPlaca(valor) {
  return String(valor || "").toUpperCase().replace(/[\s-]/g, "")
}

function placaValida(valor) {
  const normalizada = normalizarPlaca(valor)
  return /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(normalizada) || /^[A-Z]{3}[0-9]{4}$/.test(normalizada)
}

function gerarProtocoloPreProposta() {
  return `VTX-AUTO-${Date.now().toString().slice(-8)}`
}

function criarTextoPreProposta(proposta) {
  return [
    "PRÉ-PROPOSTA DEMONSTRATIVA DE FINANCIAMENTO",
    `Protocolo: ${proposta.protocolo}`,
    `Data: ${proposta.data}`,
    `Cliente: ${proposta.nome}`,
    `E-mail: ${proposta.email}`,
    `WhatsApp: +${proposta.whatsapp}`,
    "",
    `Veículo: ${proposta.veiculo.marca} ${proposta.veiculo.modelo} (${proposta.veiculo.ano})`,
    `Categoria: ${proposta.veiculo.tipo}`,
    `Valor de referência (${proposta.veiculo.fonteValor || "catálogo demonstrativo"}): ${proposta.valorVeiculo}`,
    `Entrada informada: ${proposta.valorEntrada}`,
    `Saldo estimado para financiar: ${proposta.saldoFinanciado}`,
    `Prazo: ${proposta.prazo} parcelas`,
    `Parcela mensal estimada: ${proposta.parcela}`,
    `Total estimado das parcelas: ${proposta.totalParcelas}`,
    `Total estimado incluindo entrada: ${proposta.totalComEntrada}`,
    "",
    "Esta pré-proposta é apenas uma simulação demonstrativa. Não constitui contrato, oferta de crédito ou aprovação.",
    "Taxas, CET, tarifas, seguros, documentação, disponibilidade e condições finais dependem de análise e confirmação por instituição autorizada.",
    "A simulação não substitui vistoria, conferência documental ou análise de crédito.",
  ].join("\n")
}

export default function VeiculosEmprestimosSubPanel({ formatarMoeda }) {
  const fipe = useFipe("Carro")
  const [buscaModelo, setBuscaModelo] = useState("")
  const [veiculoCatalogoSelecionado, setVeiculoCatalogoSelecionado] = useState(null)
  const [entrada, setEntrada] = useState(0)
  const [prazo, setPrazo] = useState(48)
  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [whatsapp, setWhatsapp] = useState("")
  const [consentimento, setConsentimento] = useState(false)
  const [consentimentoEnvioEmail, setConsentimentoEnvioEmail] = useState(false)
  const [enviandoEmail, setEnviandoEmail] = useState(false)
  const [proposta, setProposta] = useState(null)
  const [mensagem, setMensagem] = useState("")
  const [placa, setPlaca] = useState("")
  const [consentimentoConsultaPlaca, setConsentimentoConsultaPlaca] = useState(false)
  const [consultandoPlaca, setConsultandoPlaca] = useState(false)
  const [resultadoConsultaPlaca, setResultadoConsultaPlaca] = useState(null)
  const [erroConsultaPlaca, setErroConsultaPlaca] = useState("")
  const [veiculoConsultado, setVeiculoConsultado] = useState(null)

  const fmt =
    formatarMoeda ||
    ((valor) => Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }))

  const modelosFiltrados = useMemo(() => {
    const termo = buscaModelo.trim().toLocaleLowerCase("pt-BR")
    return fipe.modelos.filter((modelo) => modelo.nome.toLocaleLowerCase("pt-BR").includes(termo))
  }, [buscaModelo, fipe.modelos])
  const veiculoAtual = veiculoConsultado || veiculoCatalogoSelecionado
  const valorReferencia = veiculoAtual?.fipe || 0
  const valorEntrada = Math.min(Math.max(0, Number(entrada) || 0), valorReferencia * 0.8)
  const saldoFinanciado = Math.max(0, valorReferencia - valorEntrada)
  const parcela =
    saldoFinanciado > 0
      ? (saldoFinanciado * TAXA_MENSAL_DEMONSTRATIVA) /
        (1 - Math.pow(1 + TAXA_MENSAL_DEMONSTRATIVA, -prazo))
      : 0
  const totalParcelas = parcela * prazo

  function limparSelecaoVeiculo() {
    setVeiculoConsultado(null)
    setVeiculoCatalogoSelecionado(null)
    setResultadoConsultaPlaca(null)
    setProposta(null)
    setMensagem("")
  }

  function selecionarVeiculo(veiculo) {
    setVeiculoConsultado(null)
    setResultadoConsultaPlaca(null)
    setVeiculoCatalogoSelecionado(veiculo)
    setEntrada(Math.round(veiculo.fipe * 0.2))
    setProposta(null)
    setMensagem("")
  }

  async function consultarVeiculoPorPlaca(evento) {
    evento.preventDefault()
    setErroConsultaPlaca("")

    if (!placaValida(placa)) {
      setErroConsultaPlaca("Placa inválida. Use ABC1D23 (Mercosul) ou ABC-1234 (padrão antigo).")
      return
    }
    if (!consentimentoConsultaPlaca) {
      setErroConsultaPlaca("Autorize o envio da placa ao provedor antes de consultar.")
      return
    }

    setConsultandoPlaca(true)
    setResultadoConsultaPlaca(null)
    try {
      const resposta = await fetch(`${API_BASE_URL}/api/vehicles/plate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plate: normalizarPlaca(placa), consent: true }),
      })
      const dados = await resposta.json()
      if (!resposta.ok) throw new Error(dados.erro || `Consulta recusada (HTTP ${resposta.status}).`)

      setResultadoConsultaPlaca(dados)
      setVeiculoCatalogoSelecionado(null)
      setProposta(null)
      const valorFipe = Number(dados.fipe?.price)
      if (Number.isFinite(valorFipe) && valorFipe > 0 && dados.fipe.level === "exact") {
        const info = dados.vehicle_info
        const versao = [info.model, info.version].filter(Boolean).join(" ")
        const ano = info.model_year || info.year
        setVeiculoConsultado({
          id: "consulta-placa",
          tipo: info.vehicle_type || "Carro",
          marca: info.brand || "Marca não informada",
          modelo: versao || "Modelo não informado",
          nome: `${info.brand || ""} ${versao}`.trim(),
          ano: ano ? String(ano) : "—",
          fipe: valorFipe,
          fonteValor: `FIPE via ${dados.fonte} · ${dados.fipe.price_month || "mês não informado"}`,
        })
        setEntrada(Math.round(valorFipe * 0.2))
        setMensagem("Veículo identificado e selecionado para a simulação com correspondência FIPE exata.")
      } else if (Number.isFinite(valorFipe) && valorFipe > 0) {
        setVeiculoConsultado(null)
        setMensagem("A correspondência FIPE é provável, não exata. O valor foi exibido, mas não será usado automaticamente na simulação.")
      } else {
        setVeiculoConsultado(null)
        setMensagem("Veículo identificado, mas a fonte não encontrou um valor FIPE vinculado. Não foi inventado um preço.")
      }
      setConsentimentoConsultaPlaca(false)
    } catch (erro) {
      setErroConsultaPlaca(erro instanceof Error ? erro.message : "Não foi possível consultar a placa.")
    } finally {
      setConsultandoPlaca(false)
    }
  }

  function gerarPreProposta(evento) {
    evento.preventDefault()
    const telefone = whatsapp.replace(/\D/g, "")
    const telefoneNacional = telefone.startsWith("55") ? telefone.slice(2) : telefone

    if (!veiculoAtual) {
      setMensagem("Selecione um veículo antes de preparar a pré-proposta.")
      return
    }
    if (!nome.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || ![10, 11].includes(telefoneNacional.length)) {
      setMensagem("Informe o nome, um e-mail válido e um WhatsApp com DDD.")
      return
    }
    if (!consentimento) {
      setMensagem("Confirme que autoriza abrir um rascunho com os dados desta simulação.")
      return
    }

    const novaProposta = {
      protocolo: gerarProtocoloPreProposta(),
      data: new Date().toLocaleString("pt-BR"),
      nome: nome.trim(),
      email: email.trim(),
      whatsapp: telefone.startsWith("55") ? telefone : `55${telefone}`,
      veiculo: veiculoAtual,
      valorVeiculo: fmt(valorReferencia),
      valorEntrada: fmt(valorEntrada),
      saldoFinanciado: fmt(saldoFinanciado),
      prazo,
      parcela: fmt(parcela),
      totalParcelas: fmt(totalParcelas),
      totalComEntrada: fmt(totalParcelas + valorEntrada),
    }

    novaProposta.conteudo = criarTextoPreProposta(novaProposta)
    setProposta(novaProposta)
    setConsentimentoEnvioEmail(false)
    setMensagem("Pré-proposta preparada nesta sessão. Nada foi salvo ou enviado automaticamente.")
  }

  function abrirEmail() {
    if (!proposta) return
    try {
      abrirRascunhoEmail({
        emailDestino: proposta.email,
        titulo: `Pré-proposta demonstrativa ${proposta.protocolo}`,
        mensagem: proposta.conteudo,
      })
      setMensagem("Rascunho de e-mail aberto. Revise o conteúdo e confirme o envio no seu aplicativo.")
    } catch (erro) {
      setMensagem(erro instanceof Error ? erro.message : "Não foi possível abrir o rascunho de e-mail.")
    }
  }

  async function enviarEmailDemo() {
    if (!proposta || !consentimentoEnvioEmail) return

    setEnviandoEmail(true)
    setMensagem("Enviando a proposta demonstrativa pelo provedor configurado...")
    try {
      const resultado = await enviarEmailDemonstrativo({
        emailDestino: proposta.email,
        mensagem: proposta.conteudo,
        tipo: "proposta-veiculo",
      })
      setMensagem(`O provedor aceitou o envio da demonstração (protocolo ${resultado.id}). Confira a caixa de entrada e spam do destinatário.`)
    } catch (erro) {
      setMensagem(erro instanceof Error ? erro.message : "Não foi possível enviar a proposta demonstrativa.")
    } finally {
      setEnviandoEmail(false)
    }
  }

  const urlWhatsApp = proposta
    ? `https://wa.me/${proposta.whatsapp}?text=${encodeURIComponent(proposta.conteudo)}`
    : ""

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      <section
        aria-labelledby="consulta-placa-titulo"
        style={{ padding: "18px", background: "#f8fafc", border: "1px solid #bfdbfe", borderRadius: "12px" }}
      >
        <div style={{ marginBottom: "14px" }}>
          <h4 id="consulta-placa-titulo" style={{ margin: 0, color: "#0f172a" }}>Consulte seu veículo pela placa</h4>
          <p style={{ margin: "5px 0 0", color: "#475569", fontSize: "13px" }}>
            Consulta de dados cadastrais do veículo e, quando houver correspondência, versão e valor FIPE.
          </p>
        </div>
        <form onSubmit={consultarVeiculoPorPlaca}>
          <div className="vehicle-plate-input-row">
            <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
              Placa (Mercosul ou padrão antigo)
              <input
                type="text"
                autoComplete="off"
                autoCapitalize="characters"
                maxLength={8}
                value={placa}
                onChange={(evento) => {
                  setPlaca(evento.target.value.toUpperCase())
                  setConsentimentoConsultaPlaca(false)
                  setResultadoConsultaPlaca(null)
                  setVeiculoConsultado(null)
                  setVeiculoCatalogoSelecionado(null)
                  setProposta(null)
                  setErroConsultaPlaca("")
                  setMensagem("")
                }}
                placeholder="ABC1D23 ou ABC-1234"
                aria-describedby="consulta-placa-aviso"
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={!placaValida(placa) || !consentimentoConsultaPlaca || consultandoPlaca}>
              {consultandoPlaca ? "Consultando..." : "Consultar placa"}
            </button>
          </div>
          <p id="consulta-placa-aviso" style={{ margin: "10px 0", color: "#475569", fontSize: "11.5px", lineHeight: 1.5 }}>
            A Simples API informa crédito inicial de R$ 5,00 e consulta avulsa de R$ 0,10. A cobrança depende da conta do provedor; confira os valores atuais antes de usar.
          </p>
          <label style={{ display: "flex", gap: "8px", alignItems: "flex-start", margin: "10px 0 0", fontSize: "12px", lineHeight: 1.5 }}>
            <input
              type="checkbox"
              checked={consentimentoConsultaPlaca}
              onChange={(evento) => setConsentimentoConsultaPlaca(evento.target.checked)}
              style={{ marginTop: "3px" }}
            />
            Autorizo enviar esta placa à Simples API para consulta e entendo que a chamada pode consumir créditos do provedor.
          </label>
          <p style={{ margin: "8px 0 0", color: "#64748b", fontSize: "11px", lineHeight: 1.5 }}>
            A placa é enviada somente após clicar em Consultar e não é salva pelo Veltrix. A consulta não retorna dados do proprietário, multas, débitos ou situação legal do veículo.{" "}
            <a href="https://simplesapi.com.br/privacidade" target="_blank" rel="noreferrer">Política de privacidade do provedor</a>
          </p>
        </form>

        {erroConsultaPlaca && <p role="alert" style={{ margin: "12px 0 0", color: "#b91c1c", fontSize: "13px" }}>{erroConsultaPlaca}</p>}

        {resultadoConsultaPlaca && (
          <article style={{ marginTop: "16px", padding: "16px", border: "1px solid #cbd5e1", borderRadius: "10px", background: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
              <strong style={{ color: "#0f172a" }}>Dados retornados da {resultadoConsultaPlaca.fonte}</strong>
              <span className="badge badge-in">Consulta externa</span>
            </div>
            {mensagem && <p role="status" style={{ margin: "8px 0 0", color: "#334155", fontSize: "12px" }}>{mensagem}</p>}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "12px", marginTop: "14px" }}>
              <div><small>Marca</small><p><strong>{resultadoConsultaPlaca.vehicle_info.brand || "Não informado"}</strong></p></div>
              <div><small>Modelo / versão</small><p><strong>{[resultadoConsultaPlaca.vehicle_info.model, resultadoConsultaPlaca.vehicle_info.version].filter(Boolean).join(" ") || "Não informado"}</strong></p></div>
              <div><small>Ano fabricação / modelo</small><p><strong>{resultadoConsultaPlaca.vehicle_info.year || "—"} / {resultadoConsultaPlaca.vehicle_info.model_year || "—"}</strong></p></div>
              <div><small>Cor / combustível</small><p><strong>{[resultadoConsultaPlaca.vehicle_info.color, resultadoConsultaPlaca.vehicle_info.fuel].filter(Boolean).join(" · ") || "Não informado"}</strong></p></div>
              <div><small>Município / UF</small><p><strong>{[resultadoConsultaPlaca.vehicle_info.city, resultadoConsultaPlaca.vehicle_info.state].filter(Boolean).join(" / ") || "Não informado"}</strong></p></div>
            </div>
            {resultadoConsultaPlaca.fipe?.price ? (
              <div style={{ marginTop: "12px", padding: "12px", borderRadius: "8px", background: "#eff6ff" }}>
                <div style={{ color: "#334155", fontSize: "12px" }}>
                  Referência FIPE · {resultadoConsultaPlaca.fipe.price_month || "mês não informado"} · Código {resultadoConsultaPlaca.fipe.code || "não informado"}
                </div>
                <strong style={{ display: "block", marginTop: "4px", color: "#0052cc", fontSize: "20px" }}>
                  {fmt(resultadoConsultaPlaca.fipe.price)}
                </strong>
                {resultadoConsultaPlaca.fipe.level === "probable" && (
                  <p style={{ margin: "6px 0 0", color: "#92400e", fontSize: "12px" }}>
                    Correspondência FIPE provável, não exata. Confira as versões alternativas antes de usar o valor na simulação.
                  </p>
                )}
                {resultadoConsultaPlaca.fipe.alternatives?.length > 0 && (
                  <ul style={{ margin: "8px 0 0 18px", color: "#475569", fontSize: "12px" }}>
                    {resultadoConsultaPlaca.fipe.alternatives.map((alternativa, indice) => (
                      <li key={`${alternativa.code || alternativa.name || "alternativa"}-${indice}`}>
                        {alternativa.name || "Versão alternativa"}{alternativa.price ? ` — ${fmt(alternativa.price)}` : ""}
                      </li>
                    ))}
                  </ul>
                )}
                <p style={{ margin: "8px 0 0", color: "#475569", fontSize: "11px" }}>
                  {veiculoConsultado
                    ? "Veículo com valor FIPE selecionado para a simulação abaixo."
                    : resultadoConsultaPlaca.fipe.level === "probable"
                      ? "A correspondência não é exata; não usamos esse valor automaticamente na simulação."
                      : "O provedor não retornou um valor FIPE exato; não é possível calcular parcelas com este resultado."}
                </p>
              </div>
            ) : (
              <p style={{ margin: "12px 0 0", color: "#92400e", fontSize: "12px" }}>
                Veículo identificado, mas sem correspondência FIPE disponível. Nenhum preço estimado foi inventado.
              </p>
            )}
          </article>
        )}
      </section>

      <section
        aria-labelledby="catalogo-veiculos-titulo"
        style={{ padding: "18px", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "12px" }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h4 id="catalogo-veiculos-titulo" style={{ margin: 0, color: "#0f172a" }}>Consulte veículos na Tabela FIPE</h4>
            <p style={{ margin: "5px 0 0", color: "#475569", fontSize: "13px" }}>
              Pesquise marcas, versões e anos. O valor é uma referência FIPE do mês informado, não uma oferta de venda.
            </p>
          </div>
          <span className="badge badge-in">
            {fipe.modelos.length ? `${fipe.modelos.length} versões disponíveis` : "Carros, motos e caminhões"}
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: "10px", margin: "16px 0" }}>
          <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
            Categoria
            <select
              value={fipe.tipo}
              onChange={(evento) => {
                fipe.alterarTipo(evento.target.value)
                setBuscaModelo("")
                limparSelecaoVeiculo()
              }}
            >
              <option value="Carro">Carros</option>
              <option value="Moto">Motos</option>
              <option value="Caminhão">Caminhões</option>
            </select>
          </label>
          <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
            Marca
            <select
              value={fipe.marcaCod}
              disabled={fipe.carregando.marcas || !fipe.marcas.length}
              onChange={(evento) => {
                fipe.selecionarMarca(evento.target.value)
                setBuscaModelo("")
                limparSelecaoVeiculo()
              }}
            >
              <option value="">Selecione uma marca</option>
              {fipe.marcas.map((item) => <option key={item.codigo} value={item.codigo}>{item.nome}</option>)}
            </select>
          </label>
          <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
            Buscar versão
            <input
              type="search"
              value={buscaModelo}
              disabled={!fipe.modelos.length}
              onChange={(evento) => setBuscaModelo(evento.target.value)}
              placeholder="Ex.: Civic, Argo, FH"
            />
          </label>
          <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
            Modelo ou versão
            <select
              value={fipe.modeloCod}
              disabled={!fipe.marcaCod || fipe.carregando.modelos}
              onChange={(evento) => {
                fipe.selecionarModelo(evento.target.value)
                limparSelecaoVeiculo()
              }}
            >
              <option value="">Selecione uma versão</option>
              {modelosFiltrados.map((item) => <option key={item.codigo} value={item.codigo}>{item.nome}</option>)}
            </select>
          </label>
          <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
            Ano / combustível
            <select
              value={fipe.anoCod}
              disabled={!fipe.modeloCod || fipe.carregando.anos}
              onChange={(evento) => {
                fipe.selecionarAno(evento.target.value)
                limparSelecaoVeiculo()
              }}
            >
              <option value="">Selecione o ano</option>
              {fipe.anos.map((item) => <option key={item.codigo} value={item.codigo}>{item.nome}</option>)}
            </select>
          </label>
        </div>

        {Object.values(fipe.carregando).some(Boolean) && (
          <p role="status" style={{ margin: "8px 0", color: "#475569", fontSize: "12px" }}>
            Consultando dados da Tabela FIPE...
          </p>
        )}
        {fipe.erro && (
          <p role="alert" style={{ margin: "8px 0", color: "#b91c1c", fontSize: "12px" }}>
            {fipe.erro}
          </p>
        )}
        {fipe.marcaCod && fipe.modelos.length > 0 && modelosFiltrados.length === 0 && (
          <p role="status" style={{ margin: "8px 0", color: "#475569", fontSize: "12px" }}>
            Nenhuma versão corresponde à busca.
          </p>
        )}

        {fipe.dadosFipe && (
          <article style={{ marginTop: "14px", padding: "16px", border: "1px solid #bfdbfe", borderRadius: "10px", background: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "14px", flexWrap: "wrap" }}>
              <div>
                <span className="badge badge-in">Referência FIPE • {fipe.dadosFipe.MesReferencia}</span>
                <h5 style={{ margin: "10px 0 5px", color: "#0f172a", fontSize: "16px" }}>
                  {fipe.dadosFipe.Marca} {fipe.dadosFipe.Modelo}
                </h5>
                <p style={{ margin: 0, color: "#475569", fontSize: "12px" }}>
                  Ano/modelo {fipe.dadosFipe.AnoModelo} • {fipe.dadosFipe.Combustivel} • Código FIPE {fipe.dadosFipe.CodigoFipe}
                </p>
              </div>
              <div style={{ minWidth: "180px" }}>
                <span style={{ display: "block", color: "#475569", fontSize: "12px" }}>Valor de referência</span>
                <strong style={{ color: "#0052cc", fontSize: "22px" }}>{fmt(fipe.dadosFipe.valor)}</strong>
              </div>
            </div>
            <p style={{ margin: "12px 0", color: "#475569", fontSize: "11.5px", lineHeight: 1.5 }}>
              O preço de negociação pode variar conforme estado, quilometragem, região e conservação do veículo.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: "auto", padding: "9px 14px" }}
              onClick={() => selecionarVeiculo({
                id: `fipe-${fipe.dadosFipe.CodigoFipe}`,
                tipo: fipe.tipo,
                marca: fipe.dadosFipe.Marca,
                modelo: fipe.dadosFipe.Modelo,
                ano: String(fipe.dadosFipe.AnoModelo),
                combustivel: fipe.dadosFipe.Combustivel,
                codigoFipe: fipe.dadosFipe.CodigoFipe,
                fipe: fipe.dadosFipe.valor,
                fonteValor: `Tabela FIPE · ${fipe.dadosFipe.MesReferencia}`,
              })}
            >
              Usar este veículo na simulação
            </button>
          </article>
        )}
      </section>

      {veiculoAtual && (
        <section
          aria-labelledby="simulacao-veiculo-titulo"
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "18px" }}
        >
          <div style={{ padding: "18px", border: "1px solid #dbe3ee", borderRadius: "12px", background: "#fff" }}>
            <span className="badge badge-in">{veiculoAtual.tipo} • Ano/modelo {veiculoAtual.ano}</span>
            <h4 id="simulacao-veiculo-titulo" style={{ margin: "12px 0 8px", color: "#0f172a" }}>
              Dados do veículo
            </h4>
            <h5 style={{ margin: "0 0 12px", color: "#1e293b", fontSize: "15px" }}>
              {veiculoAtual.marca} {veiculoAtual.modelo}
            </h5>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "10px", marginBottom: "12px", fontSize: "12px" }}>
              {veiculoAtual.combustivel && (
                <div><span style={{ display: "block", color: "#64748b" }}>Combustível</span><strong>{veiculoAtual.combustivel}</strong></div>
              )}
              {veiculoAtual.codigoFipe && (
                <div><span style={{ display: "block", color: "#64748b" }}>Código FIPE</span><strong>{veiculoAtual.codigoFipe}</strong></div>
              )}
              <div><span style={{ display: "block", color: "#64748b" }}>Valor FIPE de referência</span><strong>{fmt(valorReferencia)}</strong></div>
            </div>
            <p style={{ margin: 0, color: "#475569", fontSize: "11.5px", lineHeight: 1.5 }}>
              {veiculoAtual.fonteValor || "Valor FIPE informado pelo provedor"}.
            </p>
          </div>

          <div style={{ padding: "18px", border: "1px solid #dbe3ee", borderRadius: "12px", background: "#fff" }}>
            <h4 style={{ margin: "0 0 14px", color: "#0f172a" }}>Simulação de parcelas</h4>
            <label style={{ display: "grid", gap: "5px", marginBottom: "12px", fontSize: "13px", fontWeight: 600 }}>
              Entrada (R$)
              <input
                type="number"
                min="0"
                max={Math.round(valorReferencia * 0.8)}
                step="100"
                value={entrada}
                onChange={(evento) =>
                  setEntrada(Math.min(Math.max(0, Number(evento.target.value) || 0), valorReferencia * 0.8))
                }
              />
            </label>
            <label style={{ display: "grid", gap: "5px", marginBottom: "14px", fontSize: "13px", fontWeight: 600 }}>
              Prazo
              <select value={prazo} onChange={(evento) => setPrazo(Number(evento.target.value))}>
                {PRAZOS_DISPONIVEIS.map((meses) => <option key={meses} value={meses}>{meses} parcelas</option>)}
              </select>
            </label>
            <div style={{ padding: "14px", borderRadius: "9px", background: "#eff6ff", lineHeight: 1.8, fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                <span>Entrada considerada</span><strong>{fmt(valorEntrada)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                <span>Saldo estimado a financiar</span><strong>{fmt(saldoFinanciado)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", color: "#0052cc", fontSize: "15px" }}>
                <span>Parcela estimada ({prazo}x)</span><strong>{fmt(parcela)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                <span>Total estimado com entrada</span><strong>{fmt(totalParcelas + valorEntrada)}</strong>
              </div>
            </div>
            <p style={{ margin: "12px 0 0", color: "#475569", fontSize: "11.5px", lineHeight: 1.5 }}>
              Cálculo ilustrativo a 1,39% a.m.; não inclui CET, tarifas, seguros ou análise de crédito. Não é oferta nem aprovação.
            </p>
          </div>
        </section>
      )}

      {veiculoAtual && (
        <section style={{ padding: "18px", border: "1px solid #dbe3ee", borderRadius: "12px", background: "#fff" }}>
          <h4 style={{ margin: "0 0 6px", color: "#0f172a" }}>Preparar pré-proposta demonstrativa</h4>
          <p style={{ margin: "0 0 14px", color: "#475569", fontSize: "12px", lineHeight: 1.5 }}>
            Informe os contatos para abrir um rascunho. Esses dados ficam apenas na memória desta página e não são enviados nem salvos pelo site.
            Não informe CPF, documentos ou dados bancários.
          </p>
          <form onSubmit={gerarPreProposta}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
              <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
                Nome
                <input required autoComplete="name" value={nome} onChange={(evento) => setNome(evento.target.value)} />
              </label>
              <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
                E-mail
                <input required type="email" autoComplete="email" value={email} onChange={(evento) => setEmail(evento.target.value)} />
              </label>
              <label style={{ display: "grid", gap: "5px", fontSize: "12px", fontWeight: 600 }}>
                WhatsApp com DDD
                <input
                  required
                  type="tel"
                  autoComplete="tel"
                  value={whatsapp}
                  onChange={(evento) => setWhatsapp(evento.target.value)}
                  placeholder="Ex.: (71) 98476-5758"
                />
              </label>
            </div>
            <label style={{ display: "flex", gap: "8px", alignItems: "flex-start", margin: "14px 0", fontSize: "12px", lineHeight: 1.5 }}>
              <input
                type="checkbox"
                checked={consentimento}
                onChange={(evento) => setConsentimento(evento.target.checked)}
                style={{ marginTop: "3px" }}
              />
              Autorizo abrir um rascunho com os dados desta simulação no aplicativo escolhido. Eu revisarei e farei o envio manualmente.
            </label>
            <button type="submit" className="btn btn-primary" style={{ width: "auto", padding: "10px 16px" }}>
              Gerar pré-proposta demonstrativa
            </button>
          </form>

          {mensagem && <p role="status" style={{ margin: "12px 0 0", color: "#334155", fontSize: "13px" }}>{mensagem}</p>}

          {proposta && (
            <div style={{ marginTop: "16px", padding: "16px", border: "1px solid #bfdbfe", borderRadius: "10px", background: "#f8fbff" }}>
              <article className="vehicle-proposal-document">
                <header className="vehicle-proposal-brand">
                  <span className="vehicle-proposal-logo" aria-hidden="true">V</span>
                  <div>
                    <strong>Veltrix Bank</strong>
                    <span>Financiamento de veículos • proposta demonstrativa</span>
                  </div>
                  <span className="vehicle-proposal-stamp">DEMONSTRAÇÃO<br />PORTFÓLIO</span>
                </header>
                <h3>Pré-proposta de financiamento</h3>
                <p className="vehicle-proposal-protocol">Protocolo {proposta.protocolo} • {proposta.data}</p>
                <div className="vehicle-proposal-grid">
                  <div><span>Cliente</span><strong>{proposta.nome}</strong></div>
                  <div><span>E-mail</span><strong>{proposta.email}</strong></div>
                  <div><span>WhatsApp</span><strong>+{proposta.whatsapp}</strong></div>
                  <div><span>Veículo</span><strong>{proposta.veiculo.marca} {proposta.veiculo.modelo} ({proposta.veiculo.ano})</strong></div>
                  <div><span>Categoria</span><strong>{proposta.veiculo.tipo}</strong></div>
                  <div><span>Valor de referência cadastrado</span><strong>{proposta.valorVeiculo}</strong></div>
                  <div><span>Entrada informada</span><strong>{proposta.valorEntrada}</strong></div>
                  <div><span>Saldo estimado para financiar</span><strong>{proposta.saldoFinanciado}</strong></div>
                  <div><span>Prazo</span><strong>{proposta.prazo} parcelas</strong></div>
                  <div><span>Parcela mensal estimada</span><strong>{proposta.parcela}</strong></div>
                  <div><span>Total estimado das parcelas</span><strong>{proposta.totalParcelas}</strong></div>
                  <div><span>Total estimado incluindo entrada</span><strong>{proposta.totalComEntrada}</strong></div>
                </div>
                <footer className="vehicle-proposal-disclaimer">
                  <strong>Simulação de portfólio — não é oferta, aprovação de crédito ou contrato.</strong>
                  <p>
                    Taxas, CET, tarifas, seguros, documentação, disponibilidade e condições finais dependem de análise e confirmação por instituição autorizada.
                    As imagens são ilustrativas e os valores cadastrados podem não corresponder a uma cotação FIPE atual.
                  </p>
                </footer>
              </article>
              <div className="vehicle-proposal-actions">
                <a
                  className="btn btn-primary"
                  href={urlWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMensagem("WhatsApp aberto. Revise a mensagem e toque em Enviar; o site não envia automaticamente.")}
                  style={{ width: "auto", padding: "9px 12px", textDecoration: "none" }}
                >
                  Abrir rascunho no WhatsApp
                </a>
                <button type="button" className="btn btn-navy" onClick={abrirEmail} style={{ padding: "9px 12px" }}>
                  Abrir rascunho por e-mail
                </button>
                <button type="button" className="btn btn-navy" onClick={() => window.print()} style={{ padding: "9px 12px" }}>
                  Imprimir / salvar como PDF
                </button>
              </div>
              <label className="vehicle-proposal-email-consent">
                <input
                  type="checkbox"
                  checked={consentimentoEnvioEmail}
                  onChange={(evento) => setConsentimentoEnvioEmail(evento.target.checked)}
                  disabled={enviandoEmail}
                />
                Autorizo enviar esta proposta demonstrativa ao e-mail informado por meio do provedor configurado. O provedor processará o conteúdo para realizar a entrega.
              </label>
              <button
                type="button"
                className="vehicle-proposal-send-button btn btn-primary"
                onClick={enviarEmailDemo}
                disabled={!consentimentoEnvioEmail || enviandoEmail}
                style={{ width: "auto", padding: "9px 12px", marginTop: "10px" }}
              >
                {enviandoEmail ? "Enviando..." : "Enviar demonstração por e-mail"}
              </button>
              <p className="vehicle-proposal-print-note">
                O envio automático por e-mail inclui o resumo HTML, não um anexo PDF. Para WhatsApp, abra a conversa e envie manualmente; o PDF também precisa ser anexado por você.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  )
}
