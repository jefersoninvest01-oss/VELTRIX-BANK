export const DADOS_INICIAIS = {
  conta: { titular: "Jefferson Teles", agencia: "0001", numero: "847657-8", saldo: 24500.00, limiteCredito: 15000.00, faturaAtual: 3180.50 },
  cartoes: [{ id: "CARD-1", titular: "JEFFERSON TELES", bandeira: "Visa Infinite", ultimosDigitos: "4829", validade: "08/30", modalidade: "Múltiplo (Crédito/Débito)", bloqueado: false }],
  boletosDDA: [
    { id: "DDA-901", beneficiario: "Neoenergia Coelba S.A.", vencimento: "15/12/2026", valor: 342.90, status: "Em aberto" },
    { id: "DDA-902", beneficiario: "AWS Cloud Services Brasil", vencimento: "20/12/2026", valor: 890.00, status: "Em aberto" }
  ],
  caixinhas: [
    { id: "CX-1", nome: "Reserva de Emergência (100% CDI)", saldo: 12000.00, meta: 20000.00 },
    { id: "CX-2", nome: "Infraestrutura & Tech SaaS", saldo: 4500.00, meta: 10000.00 }
  ],
  openFinance: [
    { id: "OF-1", banco: "Itaú Unibanco", tipo: "Conta Corrente", saldo: 8420.00, conectado: true },
    { id: "OF-2", banco: "BTG Pactual", tipo: "Carteira Investimentos", saldo: 31500.00, conectado: true },
    { id: "OF-3", banco: "Nubank", tipo: "Conta Digital", saldo: 2150.00, conectado: false }
  ],
  consorcios: [
    { id: "GRP-4092", categoria: "Imóvel Residencial", carta: 320000, parcelasPagas: 28, totalParcelas: 180, status: "Ativa — Assembleia dia 18" },
    { id: "GRP-1184", categoria: "Veículo Utilitário / Caminhão", carta: 180000, parcelasPagas: 42, totalParcelas: 72, status: "Contemplada por Lance" }
  ],
  orcamentos: [
    { categoria: "Moradia", limite: 5000 },
    { categoria: "Alimentação", limite: 1800 },
    { categoria: "Transporte", limite: 900 },
    { categoria: "Saúde", limite: 600 },
    { categoria: "Lazer", limite: 700 },
    { categoria: "Assinaturas", limite: 400 },
    { categoria: "Outros", limite: 1000 }
  ],
  metasFinanceiras: [
    { id: "META-1", nome: "Reserva de emergência", saldoAtual: 12000, valorAlvo: 20000, prazo: "" },
    { id: "META-2", nome: "Viagem", saldoAtual: 2500, valorAlvo: 8000, prazo: "" }
  ],
  contasRecorrentes: [
    { id: "REC-1", descricao: "Internet", valor: 129.9, diaVencimento: 10, categoria: "Moradia", ativa: true, ultimoPagamento: "" },
    { id: "REC-2", descricao: "Streaming", valor: 49.9, diaVencimento: 20, categoria: "Assinaturas", ativa: true, ultimoPagamento: "" }
  ],
  cenarioDemo: "padrao",
  transacoes: [
    { id: "TX-1001", data: new Date().toLocaleDateString("pt-BR"), descricao: "Transferência Recebida - Pix", categoria: "Entrada", modalidade: "Pix", valor: 24500.00 },
    { id: "TX-1002", data: new Date().toLocaleDateString("pt-BR"), descricao: "Assinatura Cloud SaaS", categoria: "Saída", modalidade: "Crédito", valor: 3180.50, categoriaOrcamento: "Assinaturas" }
  ]
}
