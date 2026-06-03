# Chatbot WhatsApp - Arraiá Sara Gama 🌽🪗

Chatbot integrado com WhatsApp via Z-API para o Arraiá Sara Gama, com fluxo completo de atendimento, venda de ingressos e dúvidas frequentes.

---

## 📋 Funcionalidades

- ✅ Atendimento automático com menu interativo
- ✅ Venda de ingressos via PIX
- ✅ Validação de quantidade de ingressos
- ✅ Controle de lotes promocionais
- ✅ Resposta a dúvidas frequentes (data, local, horário, atrações, etc)
- ✅ Atendente humano (com validação de horário)
- ✅ Proteções contra abusos (rate limiting, spam, mensagens longas)
- ✅ Normalização de texto (acentos, caracteres especiais, typos)
- ✅ Fallback inteligente para mensagens não entendidas
- ✅ Mensagem especial para o dia do evento

---

## 🚀 Começando

### Pré-requisitos

- Node.js (versão 16 ou superior)
- npm ou yarn
- Conta na Z-API (https://z-api.io)
- Conta no ngrok (para testes locais, https://ngrok.com)

---

## ⚙️ Instalação e Configuração

### 1. Clonar/baixar o projeto

Se você já tem o projeto, pule para o passo 2.

### 2. Instalar as dependências

```bash
npm install
```

### 3. Configurar variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto com as seguintes informações:

```env
PORT=3000
ZAPI_INSTANCE_ID=SEU_INSTANCE_ID_AQUI
ZAPI_TOKEN=SEU_TOKEN_AQUI
ZAPI_CLIENT_TOKEN=SEU_CLIENT_TOKEN_AQUI
```

**Onde encontrar essas informações?**
- **ZAPI_INSTANCE_ID e ZAPI_TOKEN**: No painel da sua instância na Z-API
- **ZAPI_CLIENT_TOKEN**: No painel da Z-API > Segurança > Token de Segurança da Conta

*(Você pode usar o arquivo `.env.example` como modelo)*

### 4. Conectar sua instância Z-API ao WhatsApp

1. Acesse o painel da Z-API (https://developer.z-api.io)
2. Vá para sua instância
3. Escaneie o QR Code com o aplicativo WhatsApp no seu celular (como o WhatsApp Web)
4. Aguarde a conexão ficar "online"

---

## 🎯 Uso

### Opção 1: Testes locais (usando ngrok)

1. **Inicie o servidor**:
   ```bash
   npm start
   ```
   (O servidor irá rodar na porta 3000)

2. **Inicie o ngrok** (em outro terminal):
   ```bash
   ngrok http 3000
   ```
   O ngrok irá gerar uma URL pública (ex: `https://sua-url.ngrok-free.dev`)

3. **Configurar o webhook na Z-API**:
   1. Acesse o painel da sua instância na Z-API
   2. Vá para a seção **Webhooks**
   3. Adicione um novo webhook com:
      - **URL**: `https://sua-url.ngrok-free.dev/webhook`
      - **Evento**: Selecione `on-message-received` (ou similar, para receber mensagens)

4. **Testar o chatbot**:
   Envie uma mensagem para o número WhatsApp conectado à sua instância Z-API! (ex: "olá", "quero comprar", etc)

---

### Opção 2: Testes no terminal (sem WhatsApp)

Se você quiser testar o fluxo do chatbot diretamente no terminal:

*(Nota: Você precisa criar um arquivo `chatbot-teste.js` para isso, se não tiver)*

```bash
node chatbot-teste.js
```

---

## 🔧 Arquitetura do Projeto

```
chat-snt/
├── node_modules/        # Dependências do projeto
├── src/
│   ├── controllers/
│   │   └── webhookController.js  # Controlador do webhook da Z-API
│   ├── flows/
│   │   └── messageFlow.js        # Lógica principal do chatbot, fluxo de mensagens
│   └── services/
│       └── zapiService.js        # Integração com a API da Z-API
├── server.js            # Arquivo principal do servidor Express
├── package.json         # Configurações e dependências do projeto
├── .env                 # Variáveis de ambiente (não versionar!)
├── .env.example         # Exemplo de variáveis de ambiente
└── .gitignore           # Arquivos/diretórios ignorados pelo Git
```

---

## 📱 Comandos e Opções do Chatbot

### Menu Principal
1️⃣ Quero comprar minha entrada
2️⃣ Informações sobre o evento (data, local, horário)
3️⃣ Atrações e programação
4️⃣ Valores e formas de pagamento
5️⃣ Falar com um atendente

### Outros Comandos
- **0**: Voltar ao menu principal (funciona em qualquer estado)
- Palavras-chave como "oi", "olá", "obrigado", "quanto custa", "onde", "quando", etc, também são reconhecidas!

---

## 🛡️ Proteções Implementadas

1. **Rate Limiting**: Previne spam de mensagens muito rápidas (1 segundo de intervalo mínimo)
2. **Validação de entrada**:
   - Rejeita mensagens vazias
   - Rejeita mensagens muito longas (> 500 caracteres)
   - Valida quantidade de ingressos (não negativa, ≤ 50)
3. **Normalização de texto**:
   - Remove acentos
   - Remove caracteres especiais
   - Ignora case (maiúsculas/minúsculas)
   - Lida com espaços excessivos
4. **Fallback inteligente**: Se o bot não entender, guia o usuário de volta ao menu
5. **Controle de estado seguro**: Evita saltos não autorizados no fluxo

---

## 📅 Dados do Evento (Arraiá Sara Gama)

- **Data**: 20 de junho de 2026 (sábado)
- **Horário**: 18h às 23h
- **Local**: Igreja Sara Gama - St. Leste Q 13 Área Especial - Gama, Brasília - DF
- **Mapa**: https://maps.app.goo.gl/RdLPDA6X6jZm5GqT9
- **Lotes**:
  - 1º Lote (promocional): R$10 + cartela de bingo grátis (válido até 10/06 ou 250 primeiros ingressos)
  - 2º Lote: R$15 (somente entrada, a partir de 11/06)
- **Formas de pagamento**: PIX (antecipado), dinheiro, PIX ou cartão (no dia do evento)
- **Atrações**:
  - Banda Os Varões ao vivo
  - Quadrilha junina tradicional
  - Bingo com prêmios
  - Brincadeiras para crianças (tobogã inflável, castelinho, cama elástica, totó)
  - Comidas típicas
- **Atendente humano**: Horário de atendimento das 08h às 22h

---

## 💡 Personalizações

Para personalizar o chatbot:

### Alterar mensagens e fluxo:
Edite o arquivo `src/flows/messageFlow.js`:
- Altere as mensagens em `MESSAGE_INITIAL`, `MESSAGE_DIA_EVENTO`, `FALLBACK_MESSAGE`
- Modifique o `KNOWLEDGE_BASE` para alterar/adiciona/remover gatilhos e respostas
- Atualize a função `handleMessage` para mudar o fluxo principal

### Alterar credenciais:
Edite o arquivo `.env`

---

## 📚 Recursos Adicionais

- Documentação da Z-API: https://developer.z-api.io
- Documentação do ngrok: https://ngrok.com/docs
- Node.js: https://nodejs.org
- Express.js: https://expressjs.com

---

## 🤝 Suporte

Se precisar de ajuda:
1. Verifique as instruções acima
2. Confira as variáveis de ambiente no arquivo `.env`
3. Verifique se a instância Z-API está conectada e com o token correto
4. Verifique os logs do servidor para erros

---

## 📝 Licença

Este projeto foi desenvolvido para o Arraiá Sara Gama.

---

🎉 Aproveite o Arraiá Sara Gama! 🌽🪗
