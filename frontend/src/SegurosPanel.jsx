import { useState } from "react"
import { calcularEstimativaSeguro } from "./segurosUtils"

const PRODUTOS = [
  { id: "vida", nome: "Vida", detalhe: "Proteção financeira e capital segurado" },
  { id: "residencial", nome: "Residencial", detalhe: "Imóvel, conteúdo e assistências" },
  { id: "viagem", nome: "Viagem", detalhe: "Cobertura nacional ou internacional" },
  { id: "saude", nome: "Saúde", detalhe: "Plano individual ou familiar" },
]

export default function SegurosPanel({ formatarMoeda }) {
  const [produto, setProduto] = useState("vida")
  const [idade, setIdade] = useState("35")
  const [capitalVida, setCapitalVida] = useState("200000")
  const [coberturaVida, setCoberturaVida] = useState("basica")
  const [valorImovel, setValorImovel] = useState("350000")
  const [tipoImovel, setTipoImovel] = useState("apartamento")
  const [coberturaResidencial, setCoberturaResidencial] = useState("basica")
  const [destinoViagem, setDestinoViagem] = useState("nacional")
  const [diasViagem, setDiasViagem] = useState("7")
  const [coberturaViagem, setCoberturaViagem] = useState("essencial")
  const [redeSaude, setRedeSaude] = useState("regional")
  const [coparticipacao, setCoparticipacao] = useState(true)
  const [dependentes, setDependentes] = useState([])
  const [idadeNovoDependente, setIdadeNovoDependente] = useState("")
  const [erroDependente, setErroDependente] = useState("")
  const [simulacao, setSimulacao] = useState(null)

  const parametros = produto === "vida"
    ? { idade, capital: capitalVida, cobertura: coberturaVida }
    : produto === "residencial"
      ? { valorImovel, tipoImovel, cobertura: coberturaResidencial }
      : produto === "viagem"
        ? { idade, dias: diasViagem, destino: destinoViagem, cobertura: coberturaViagem }
        : { idades: [idade, ...dependentes], rede: redeSaude, coparticipacao }
  const estimativa = calcularEstimativaSeguro(produto, parametros)
  const produtoAtual = PRODUTOS.find((item) => item.id === produto)

  function prepararSimulacao(evento) {
    evento.preventDefault()
    if (!estimativa.disponivel) return

    setSimulacao({
      produto: produtoAtual.nome,
      minimo: estimativa.minimo,
      maximo: estimativa.maximo,
      periodicidade: estimativa.periodicidade,
      criadoEm: new Date().toLocaleString("pt-BR"),
    })
  }

  function adicionarDependente() {
    const idadeNumerica = Number(idadeNovoDependente)
    if (idadeNovoDependente === "" || !Number.isInteger(idadeNumerica) || idadeNumerica < 0 || idadeNumerica > 100) {
      setErroDependente("Informe uma idade válida entre 0 e 100 anos.")
      return
    }
    if (dependentes.length >= 5) {
      setErroDependente("Esta simulação aceita até cinco dependentes.")
      return
    }

    setDependentes((anteriores) => [...anteriores, idadeNovoDependente])
    setIdadeNovoDependente("")
    setErroDependente("")
    setSimulacao(null)
  }

  const opcoesProduto = {
    vida: (
      <>
        <div className="form-group">
          <label htmlFor="seguro-vida-idade">Idade da pessoa segurada</label>
          <input id="seguro-vida-idade" type="number" min="18" max="75" step="1" value={idade} onChange={(evento) => setIdade(evento.target.value)} required />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="seguro-vida-capital">Capital segurado</label>
            <select id="seguro-vida-capital" value={capitalVida} onChange={(evento) => setCapitalVida(evento.target.value)}>
              <option value="50000">R$ 50.000</option>
              <option value="100000">R$ 100.000</option>
              <option value="200000">R$ 200.000</option>
              <option value="500000">R$ 500.000</option>
              <option value="1000000">R$ 1.000.000</option>
              <option value="2000000">R$ 2.000.000</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="seguro-vida-cobertura">Cobertura simulada</label>
            <select id="seguro-vida-cobertura" value={coberturaVida} onChange={(evento) => setCoberturaVida(evento.target.value)}>
              <option value="basica">Vida básica</option>
              <option value="ampliada">Vida ampliada (adicional estimado)</option>
            </select>
          </div>
        </div>
        <p className="insurance-help">A idade e o capital segurado alteram a faixa estimada. Aceitação e coberturas dependem de análise de uma seguradora.</p>
      </>
    ),
    residencial: (
      <>
        <div className="form-group">
          <label htmlFor="seguro-residencial-valor">Valor aproximado do imóvel</label>
          <input id="seguro-residencial-valor" type="number" min="50000" max="5000000" step="10000" value={valorImovel} onChange={(evento) => setValorImovel(evento.target.value)} required />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="seguro-residencial-tipo">Tipo de imóvel</label>
            <select id="seguro-residencial-tipo" value={tipoImovel} onChange={(evento) => setTipoImovel(evento.target.value)}>
              <option value="apartamento">Apartamento</option>
              <option value="casa">Casa</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="seguro-residencial-cobertura">Nível de cobertura ilustrativo</label>
            <select id="seguro-residencial-cobertura" value={coberturaResidencial} onChange={(evento) => setCoberturaResidencial(evento.target.value)}>
              <option value="basica">Essencial</option>
              <option value="completa">Ampla + conteúdo</option>
            </select>
          </div>
        </div>
        <p className="insurance-help">O cálculo considera valor e tipo do imóvel; a idade não é usada neste produto demonstrativo. Localização, estrutura e coberturas mudam o preço real.</p>
      </>
    ),
    viagem: (
      <>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="seguro-viagem-idade">Idade do viajante</label>
            <input id="seguro-viagem-idade" type="number" min="18" max="85" step="1" value={idade} onChange={(evento) => setIdade(evento.target.value)} required />
          </div>
          <div className="form-group">
            <label htmlFor="seguro-viagem-dias">Duração da viagem (dias)</label>
            <input id="seguro-viagem-dias" type="number" min="1" max="365" step="1" value={diasViagem} onChange={(evento) => setDiasViagem(evento.target.value)} required />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="seguro-viagem-destino">Destino</label>
            <select id="seguro-viagem-destino" value={destinoViagem} onChange={(evento) => setDestinoViagem(evento.target.value)}>
              <option value="nacional">Brasil</option>
              <option value="internacional">Internacional</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="seguro-viagem-cobertura">Cobertura simulada</label>
            <select id="seguro-viagem-cobertura" value={coberturaViagem} onChange={(evento) => setCoberturaViagem(evento.target.value)}>
              <option value="essencial">Essencial</option>
              <option value="ampla">Ampla</option>
            </select>
          </div>
        </div>
        <p className="insurance-help">A faixa considera destino, duração e idade. Países, atividades, limites médicos e regras de elegibilidade dependem do produto contratado.</p>
      </>
    ),
    saude: (
      <>
        <div className="form-group">
          <label htmlFor="seguro-saude-idade">Idade da pessoa titular</label>
          <input id="seguro-saude-idade" type="number" min="0" max="100" step="1" value={idade} onChange={(evento) => setIdade(evento.target.value)} required />
        </div>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="seguro-saude-rede">Abrangência ilustrativa</label>
            <select id="seguro-saude-rede" value={redeSaude} onChange={(evento) => setRedeSaude(evento.target.value)}>
              <option value="regional">Regional</option>
              <option value="nacional">Nacional</option>
              <option value="premium">Ampla (referência premium)</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="seguro-saude-coparticipacao">Participação</label>
            <select id="seguro-saude-coparticipacao" value={coparticipacao ? "sim" : "nao"} onChange={(evento) => setCoparticipacao(evento.target.value === "sim")}>
              <option value="sim">Com coparticipação</option>
              <option value="nao">Sem coparticipação</option>
            </select>
          </div>
        </div>
        <div className="insurance-dependent">
          <div className="form-group">
            <label htmlFor="seguro-saude-dependente">Adicionar idade de dependente (opcional)</label>
            <input id="seguro-saude-dependente" type="number" min="0" max="100" step="1" value={idadeNovoDependente} onChange={(evento) => setIdadeNovoDependente(evento.target.value)} />
          </div>
          <button type="button" className="btn btn-navy" onClick={adicionarDependente}>Adicionar dependente</button>
        </div>
        {dependentes.map((idadeDependente, indice) => (
          <div className="insurance-dependent-row" key={`${indice}-${idadeDependente}`}>
            <span>Dependente {indice + 1} · {idadeDependente} anos</span>
            <button type="button" className="btn btn-navy" aria-label={`Remover dependente ${indice + 1}`} onClick={() => {
              setDependentes((anteriores) => anteriores.filter((_, posicao) => posicao !== indice))
              setSimulacao(null)
            }}>Remover</button>
          </div>
        ))}
        {erroDependente && <p className="alert alert-error" role="alert">{erroDependente}</p>}
        <p className="insurance-help">A simulação soma faixas etárias dos beneficiários. Rede, acomodação, cidade, regras da ANS e operadora alteram a mensalidade real.</p>
      </>
    ),
  }

  return (
    <div className="insurance-page">
      <section className="card insurance-intro">
        <div className="section-title">
          <span>Proteção para você e sua família</span>
          <span className="badge badge-in">Simulador demonstrativo</span>
        </div>
        <p>Compare referências de seguro de vida, residencial, viagem e plano de saúde. As estimativas reagem aos dados informados, incluindo idade quando aplicável.</p>
        <div className="alert" role="note">
          <strong>Transparência:</strong> não há seguradora, operadora ou tabela de preços conectada. As faixas são parâmetros ilustrativos do protótipo, não preços atualizados de mercado, oferta, proposta vinculante ou apólice. Nenhum dado é enviado e nenhum valor é cobrado.
        </div>
      </section>

      <section className="insurance-product-grid" aria-label="Modalidades de proteção">
        {PRODUTOS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`card insurance-product ${produto === item.id ? "insurance-product-active" : ""}`}
            aria-pressed={produto === item.id}
            onClick={() => {
              setProduto(item.id)
              setSimulacao(null)
            }}
          >
            <strong>{item.nome}</strong>
            <span>{item.detalhe}</span>
          </button>
        ))}
      </section>

      <div className="insurance-layout">
        <form className="card" onSubmit={prepararSimulacao} onChange={() => setSimulacao(null)}>
          <div className="section-title">Personalize: {produtoAtual.nome}</div>
          {opcoesProduto[produto]}
          {!estimativa.disponivel && <p className="alert alert-error" role="alert">{estimativa.motivo}</p>}
          <button type="submit" className="btn btn-primary" disabled={!estimativa.disponivel}>
            Preparar resumo demonstrativo
          </button>
        </form>

        <aside className="card insurance-estimate" aria-live="polite">
          <span className="badge badge-in">Faixa estimada • {estimativa.disponivel ? estimativa.periodicidade : "sem cálculo"}</span>
          {estimativa.disponivel ? (
            <>
              <div className="insurance-estimate-value">{formatarMoeda(estimativa.minimo)} – {formatarMoeda(estimativa.maximo)}</div>
              <p>{estimativa.periodicidade === "por viagem" ? "Valor estimado para toda a viagem" : "Referência mensal demonstrativa"}</p>
            </>
          ) : (
            <p>{estimativa.motivo}</p>
          )}
          <p className="insurance-help">A idade altera as faixas de vida, viagem e saúde; no residencial, os fatores usados aqui são valor e tipo do imóvel.</p>
          {simulacao && simulacao.produto === produtoAtual.nome && (
            <div className="insurance-summary">
              <strong>Resumo local preparado</strong>
              <p>{simulacao.produto} · {formatarMoeda(simulacao.minimo)} – {formatarMoeda(simulacao.maximo)} {simulacao.periodicidade === "por viagem" ? "no total" : "por mês"}</p>
              <small>Gerado em {simulacao.criadoEm}. Não foi enviado a uma seguradora ou operadora.</small>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
