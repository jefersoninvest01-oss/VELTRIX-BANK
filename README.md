# Veltrix Bank 
<img width="1161" height="600" alt="image_a2119d52" src="https://github.com/user-attachments/assets/ebdb1435-63c6-4370-bcd7-e8fe0c57e76e" />

Este é um projeto de portfólio que estou desenvolvendo para apresentar uma interface de serviços financeiros e praticar a criação de fluxos responsivos. Os dados e as operações financeiras são demonstrativos.

Acessar o Projeto no Ar https://veltrix-bank-delta.vercel.app

## O que tem no projeto

- Painel de conta, cartões, faturas e planejamento financeiro.
- Simulações de crédito, financiamento de veículos com referência FIPE, financiamento imobiliário demonstrativo, consórcio e seguros.
- Área de investimentos com operações e proventos demonstrativos.
- Geração local de QR Code Pix e leitura de boletos por PDF ou imagem.
- Formulário de contato por e-mail e atalho para conversar pelo WhatsApp.

## Estrutura

- `frontend/`: aplicação React/Vite responsável pela interface.
- `backend/`: API Express responsável pelos serviços que precisam ser executados no servidor.
- `frontend/node_modules/` e `backend/node_modules/`: dependências instaladas localmente pelo npm. Essas pastas são geradas e não devem ser editadas.
- `frontend/dist/`: arquivos gerados pelo build de produção do frontend.

## Tecnologias

- React 19 e JavaScript
- Vite 8
- CSS
- Node.js e Express 5 no backend
- PDF.js e Tesseract.js para leitura de documentos
- `qrcode.react` para gerar QR Codes

## Como executar

É necessário ter Node.js na versão `20.19+` ou `22.12+` instalado.

Abra um terminal na raiz do projeto para iniciar o frontend:

```powershell
cd frontend
npm install
npm run dev
```

O Vite informa o endereço local ao iniciar. Normalmente é `http://localhost:5173`.

Para usar as telas que dependem de API, abra outro terminal na raiz do projeto e execute:

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm start
```

O backend inicia em `http://localhost:3001`. Para usar serviços externos, configure no arquivo `.env` apenas as chaves necessárias. Não publique esse arquivo nem compartilhe chaves de acesso.

## Verificações

Na pasta `frontend`, estes comandos executam o build, o lint e os testes disponíveis:

```powershell
npm run build
npm run lint
node --test src/fipeUtils.test.js src/imoveisUtils.test.js src/homeBrokerUtils.test.js src/segurosUtils.test.js
```

## Observações

Este projeto não é um banco nem processa transações financeiras reais. Saldo, Pix, boletos, operações de investimento, proventos e seguros são demonstrações. A leitura de documentos pode extrair texto, mas não confirma a autenticidade do boleto nem o pagamento.

As referências FIPE e a lista de municípios usam serviços externos. A consulta de placa depende do backend. A simulação imobiliária não consulta anúncios nem preços atuais por bairro: valor, bairro e perfil de valorização são informados pelo cliente, e não há contratação real de crédito. O botão do WhatsApp abre uma mensagem pronta; o cliente revisa e envia pelo próprio aplicativo.

## Segurança

- Nunca envie o arquivo `backend/.env` para o repositório.
- Mantém todas as chaves de provedores no backend.
- Configure apenas os valores necessários em ambientes externos.
- Revise os dados demonstrativos antes de usar o projeto em ambientes públicos.

## Status de qualidade

- Build de produção do frontend validado com Vite.
- 14 testes unitários das funções financeiras validados.
- Lint executado no frontend.
- Endpoint de saúde disponível em `http://localhost:3001/api/health`.
