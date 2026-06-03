const axios = require('axios');

const userStates = new Map();
const userTickets = new Map();
const userLastMessageTime = new Map(); // Para controle de rate limiting

const STATE_STORE = (process.env.STATE_STORE || 'memory').toLowerCase();
const UPSTASH_REDIS_REST_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_REDIS_REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const STORE_TTL_SECONDS = Number(process.env.STATE_TTL_SECONDS || 60 * 60 * 24);

const upstashClient =
  STATE_STORE === 'upstash' && UPSTASH_REDIS_REST_URL && UPSTASH_REDIS_REST_TOKEN
    ? axios.create({
        baseURL: UPSTASH_REDIS_REST_URL,
        headers: { Authorization: `Bearer ${UPSTASH_REDIS_REST_TOKEN}` }
      })
    : null;

const upstashPipeline = async (commands) => {
  const response = await upstashClient.post('/pipeline', commands);
  return response.data;
};

const makeKey = (prefix, phone) => `${prefix}:${phone}`;

const getStoredValue = async (key) => {
  if (!upstashClient) return undefined;
  const results = await upstashPipeline([['GET', key]]);
  return results?.[0]?.result ?? undefined;
};

const setStoredValue = async (key, value) => {
  if (!upstashClient) return;
  await upstashPipeline([['SET', key, value, 'EX', STORE_TTL_SECONDS]]);
};

const delStoredValue = async (key) => {
  if (!upstashClient) return;
  await upstashPipeline([['DEL', key]]);
};

const getConversationState = async (phone) => {
  if (!upstashClient) return userStates.get(phone);
  return await getStoredValue(makeKey('state', phone));
};

const setConversationState = async (phone, state) => {
  if (!upstashClient) {
    userStates.set(phone, state);
    return;
  }
  await setStoredValue(makeKey('state', phone), state);
};

const clearConversationState = async (phone) => {
  if (!upstashClient) {
    userStates.delete(phone);
    userTickets.delete(phone);
    userLastMessageTime.delete(phone);
    return;
  }
  await Promise.all([
    delStoredValue(makeKey('state', phone)),
    delStoredValue(makeKey('tickets', phone)),
    delStoredValue(makeKey('last', phone))
  ]);
};

const getConversationTickets = async (phone) => {
  if (!upstashClient) return userTickets.get(phone);
  const raw = await getStoredValue(makeKey('tickets', phone));
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
};

const setConversationTickets = async (phone, tickets) => {
  if (!upstashClient) {
    userTickets.set(phone, tickets);
    return;
  }
  await setStoredValue(makeKey('tickets', phone), JSON.stringify(tickets));
};

const clearConversationTickets = async (phone) => {
  if (!upstashClient) {
    userTickets.delete(phone);
    return;
  }
  await delStoredValue(makeKey('tickets', phone));
};

const getLastMessageTime = async (phone) => {
  if (!upstashClient) return userLastMessageTime.get(phone);
  const raw = await getStoredValue(makeKey('last', phone));
  const asNumber = raw ? Number(raw) : NaN;
  return Number.isFinite(asNumber) ? asNumber : undefined;
};

const setLastMessageTime = async (phone, timestampMs) => {
  if (!upstashClient) {
    userLastMessageTime.set(phone, timestampMs);
    return;
  }
  await setStoredValue(makeKey('last', phone), String(timestampMs));
};
const MAX_MESSAGE_LENGTH = 500; // Limite de caracteres por mensagem
const MIN_TIME_BETWEEN_MESSAGES = 500; // 0,5s entre mensagens (ajustado)

const getTimeBasedGreeting = () => {
  const now = new Date();
  const hour = now.getHours();
  
  if (hour >= 0 && hour < 12) {
    return 'Bom dia!';
  } else if (hour >= 12 && hour < 18) {
    return 'Boa tarde!';
  } else {
    return 'Boa noite!';
  }
};

const MESSAGE_INITIAL = (greeting = getTimeBasedGreeting()) => `🌽 ${greeting} Tudo bem? Que prazer ter você aqui no Arraiá Sara Gama! 🪗

Eu sou o assistente do evento e vou te ajudar com TUDO: desde garantir sua entrada até responder suas dúvidas!

Escolha o que você precisa agora:

1️⃣ Quero comprar minha entrada
2️⃣ Quero saber sobre o evento (data, local, horário)
3️⃣ Quero ver as atrações e programação
4️⃣ Quero saber valores e como pagar
5️⃣ Quero falar com alguém da equipe

📅 O evento é no dia 20 de junho, sábado!
🪗 Vamos ter a banda Os Varões ao vivo!
🎟️ Primeiro lote: R$10 + cartela de bingo GRÁTIS (só até 10 de junho ou enquanto durar!)`;

const MESSAGE_DIA_EVENTO = `🎉 HOJE É O DIA DO ARRAIÁ! 🎉🌽🪗

Uau, eu estou tão animado! 🥳 A partir das 18h, esperamos você na Igreja Sara Gama!

📍 Lembre-se do endereço: St. Leste Q 13 Área Especial - Gama, Brasília - DF
🗺️ Se precisar, aqui está o mapa: https://maps.app.goo.gl/RdLPDA6X6jZm5GqT9 

Qualquer dúvida hoje, é só mandar uma mensagem que eu te ajudo!`;

const MESSAGE_END = `✅ Certinho! Vou encerrar por aqui. 😊\n\nQuando quiser falar comigo de novo, é só mandar um “oi” e eu te ajudo na hora!\n\n🌽🪗 Te espero no Arraiá Sara Gama!`;

const FALLBACK_MESSAGE = `Hmm, não entendi exatamente o que você quis dizer... 😅

Mas não tem problema! Vamos tentar novamente: eu posso te ajudar com:

1️⃣ Comprar sua entrada
2️⃣ Saber data, local e horário
3️⃣ Ver as atrações
4️⃣ Valores e formas de pagamento
5️⃣ Falar com alguém da equipe

Só escolha a opção ou reformule sua pergunta que eu vou entender! 😊`;

const isEndOfSupportRequest = (normalizedMessage) => {
  const endTriggers = [
    'encerrar atendimento',
    'finalizar atendimento',
    'encerrar',
    'finalizar',
    'sair',
    'tchau',
    'ate mais',
    'até mais',
    'adeus'
  ];

  return endTriggers.some((t) => normalizedMessage === t || normalizedMessage.includes(t));
};

const KNOWLEDGE_BASE = {
  'cumprimento': {
    triggers: ['oi', 'olá', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'eae', 'e ai', 'salve', 'opa', 'oie', 'oii', 'oiii', 'hey', 'hi', 'hello'],
    response: null // Usamos MESSAGE_INITIAL com greeting inteligente
  },
  'agradecimento': {
    triggers: ['obrigado', 'valeu', 'obrigada', 'tmj', 'brigado', 'thanks', 'vlw', 'blz', 'beleza', 'tranquilo', 'ok', 'certo', 'perfeito', 'show', 'top'],
    response: `🤗 De nada! Fico feliz em ajudar!

E aí, precisa de mais alguma coisa?
1️⃣ Comprar minha entrada
2️⃣ Ver informações do evento
3️⃣ Voltar ao menu inicial

Qualquer dúvida, é só chamar! E não se esqueça: te espero no Arraiá dia 20! 🌽🪗`
  },
  'atendente': {
    triggers: ['atendente', 'humano', 'pessoa', 'falar com alguém', 'falar com alguem', 'ajuda', 'suporte', 'responsável', 'responsavel', 'falar com pessoa real', 'falar com humano', 'gente', 'pessoa de verdade', 'alguém real', 'alguem real', 'urgente'],
    response: `👋 Claro! Vou encaminhar você para alguém da nossa equipe AGORA MESMO!

Só espera um instante que a pessoa já responde você. Nosso atendimento humano é das 08h às 22h, ok?

Enquanto você aguarda, eu posso te ajudar com:
1️⃣ Comprar sua entrada
2️⃣ Informações do evento
3️⃣ Voltar ao menu inicial

É só escolher! 😊`
  },
  'reclamacao': {
    triggers: ['reclamar', 'reclamação', 'reclamacao', 'problema', 'péssimo', 'pessimo', 'ruim', 'decepção', 'decepcao', 'insatisfeito', 'horrível', 'horrivel', 'descaso', 'golpe', 'fraude', 'enganacao'],
    response: `😔 Poxa, sinto muito que você está passando por isso!

Sua opinião é super importante para nós. Vou encaminhar você para alguém da equipe que vai resolver isso da melhor forma possível!

Enquanto aguarda, eu posso te ajudar com:
1️⃣ Comprar sua entrada
2️⃣ Informações do evento
3️⃣ Voltar ao menu inicial

Só um instante que já vamos conversar!`
  },
  'comprar': {
    triggers: ['comprar', 'comprar entrada', 'quero ir', 'garantir', 'reservar', 'ingresso', 'quero comprar', 'quero ingresso', 'comprar agora', 'como comprar', 'como adquirir', 'fechar'],
    response: `🎟️ Que ótimo! Vamos garantir sua entrada! É super fácil, prometo!

Só precisa fazer 4 passos rapidinhos:
1️⃣ Me diga quantas entradas você quer
2️⃣ Eu te passo a chave PIX e o valor total
3️⃣ Você paga e me manda o comprovante
4️⃣ Eu confirmo sua entrada e envio sua cartela de bingo (se for primeiro lote!)

Então, quantas entradas você precisa? (Só me manda o número, tipo "3"!)

Ou, se quiser voltar:
• Digita "0" para voltar ao menu principal`,
    nextState: 'WAITING_QUANTITY'
  },
  'comprovante': {
    triggers: ['paguei', 'comprovante', 'já paguei', 'ja paguei', 'fiz o pix', 'segue o comprovante', 'pix feito', 'paguei aqui', 'ta pago', 'confirmar pagamento', 'paguei o pix'],
    response: `✅ Show! Me manda o comprovante aqui que eu confirmo sua entrada NA HORA!

Depois que eu receber, vou te enviar:
🎟️ Sua cartela de bingo digital (se for primeiro lote)
📍 O endereço e horário do evento
📅 Um lembrete na semana do evento

Enquanto isso, se precisar:
1️⃣ Ver o valor total
2️⃣ Ver a chave PIX novamente
3️⃣ Voltar ao menu principal

Te espero no dia 20! 🌽🪗`
  },
  'data': {
    triggers: ['quando', 'data', 'dia', 'que dia', 'qual dia', 'quando vai ser', 'qual a data', 'qdo', 'qdo é', 'qual que data', 'q dia', 'vai ser quando'],
    response: `📅 O Arraiá Sara Gama vai ser NO DIA 20 DE JUNHO, SÁBADO!

Tá chegando, hein? 🥳 Eu já estou animado!

E aí, o que mais você quer saber?
1️⃣ Quero comprar minha entrada (agora que já sei a data!)
2️⃣ Saber o horário e o local
3️⃣ Ver as atrações
4️⃣ Voltar ao menu inicial

📌 Já garantiu sua entrada? O primeiro lote tá acabando rápido! 🏃‍♂️`
  },
  'horario': {
    triggers: ['horário', 'horario', 'hora', 'que horas', 'q horas', 'começa', 'comeca', 'abre', 'abertura', 'abertura dos portões', 'q hora', 'até que horas', 'qual horario', 'ate q hora'],
    response: `⏰ O Arraiá começa ÀS 18H e vai até por volta das 23h!

📌 Recomendo chegar um pouco mais cedo para aproveitar tudo: pegar sua cartela de bingo, experimentar as comidas típicas e se acomodar bem!

O que mais você quer saber?
1️⃣ Qual o local?
2️⃣ Comprar minha entrada
3️⃣ Ver as atrações
4️⃣ Voltar ao menu inicial

Já garantiu sua entrada? Digita 1 que eu te ajudo! 🎟️`
  },
  'local': {
    triggers: ['onde', 'local', 'endereço', 'endereco', 'lugar', 'fica onde', 'qual lugar', 'como chegar', 'qual endereco', 'e onde', 'endereço completo', 'localizacao', 'localização', 'maps', 'mapa'],
    response: `📍 O Arraiá vai ser na Igreja Sara Gama, em Gama-DF!

O endereço completo é:
St. Leste Q 13 Área Especial - Gama, Brasília - DF, CEP 72450-115

📌 É super fácil de chegar! Tem lugar para estacionar e várias linhas de ônibus passam na região.
🗺️ Aqui está o mapa: https://maps.app.goo.gl/RdLPDA6X6jZm5GqT9 

E agora?
1️⃣ Quero comprar minha entrada
2️⃣ Saber a data e horário
3️⃣ Ver as atrações
4️⃣ Voltar ao menu inicial

Precisa de mais alguma coisa?`
  },
  'valor': {
    triggers: ['quanto', 'preço', 'preco', 'valor', 'custa', 'ingresso', 'custo', 'é quanto', 'e quanto', 'qual valor', 'qual preco', 'qto', 'qto custa', 'ingressos', 'entrada', 'qual o valor'],
    response: `🎟️ Vamos aos valores? É muito simples!

🥇 PRIMEIRO LOTE PROMOCIONAL (APROVEITA!):
• Valor: R$10 por pessoa
• Brinde: Cartela de bingo GRÁTIS
• Válido até: 10 de junho OU 250 primeiros ingressos (o que acabar primeiro!)

🥈 SEGUNDO LOTE:
• Valor: R$15 por pessoa
• Sem brinde de cartela
• Válido de 11 de junho até o dia do evento (enquanto durar!)

📌 O primeiro lote tá voando, hein? Quem garantir agora economiza R$5 e ganha a cartela de bingo! 🚀

O que você quer fazer?
1️⃣ Quero comprar AGORA!
2️⃣ Ver formas de pagamento
3️⃣ Voltar ao menu principal`
  },
  'pagamento': {
    triggers: ['pagamento', 'pagar', 'pix', 'dinheiro', 'cartão', 'cartao', 'débito', 'debito', 'crédito', 'credito', 'formas de pagamento', 'como pago', 'posso pagar', 'qual pagamento'],
    response: `💳 Vamos às formas de pagamento?

Para comprar ANTES do evento (melhor, pois você garante seu lugar!):
• Somente PIX (é o mais rápido e seguro!)

Para comprar NO DIA do evento, na portaria:
• Dinheiro
• PIX
• Cartão de débito ou crédito

E aí?
1️⃣ Quero comprar via PIX AGORA!
2️⃣ Ver o valor das entradas
3️⃣ Voltar ao menu principal`
  },
  'dadospix': {
    triggers: ['chave pix', 'fazer pix', 'dados pix', 'qual chave', 'dados para pagar', 'copia e cola', 'pix copia'],
    response: `✅ Perfeito! Aqui estão os dados do PIX:

🔑 Chave aleatória: f7786bb7-8587-487d-9f1a-23b538dc6e20
👤 Favorecido: Frederico Carneiro Couto
🏦 Banco: CAIXA

💰 Valor:
• R$10 por pessoa (primeiro lote, até 10/06 ou 250 primeiros)
• R$15 por pessoa (segundo lote, a partir de 11/06)

Depois que pagar, só me mandar o comprovante aqui que eu confirmo sua entrada e envio sua cartela de bingo digital! 🎟️

O que você quer fazer agora?
1️⃣ Já paguei! Vou enviar o comprovante
2️⃣ Ver o valor novamente
3️⃣ Voltar ao menu principal`
  },
  'crianca': {
    triggers: ['criança', 'criancas', 'crianças', 'crianca', 'filho', 'filha', 'idade', 'menor', 'gratis pra crianca', 'infantil', 'paga crianca', 'crianca paga', 'ate que idade', 'idade minima', 'idade limite'],
    response: `👶 Crianças de ATÉ 11 ANOS NÃO PAGAM! Entrada TOTALMENTE GRÁTIS! 🎉

A partir de 12 anos, paga normal: R$10 no primeiro lote ou R$15 no segundo lote.

E vai levar a criançada? Vamos ter MUITA DIVERSÃO para elas:
🎪 Tobogã inflável
🏰 Castelinho
🤸 Cama elástica
⚽ Totó

E agora?
1️⃣ Quero comprar entradas para os adultos
2️⃣ Ver mais informações do evento
3️⃣ Voltar ao menu inicial

Vamos lá? 🌽`
  },
  'atracoes': {
    triggers: ['atração', 'atracoes', 'atrações', 'atracao', 'programação', 'programacao', 'o que tem', 'vai ter o que', 'show', 'banda', 'oq tem', 'o q tem', 'vai rolar', 'vai ter'],
    response: `🎉 Vamos às atrações do Arraiá Sara Gama? Vamos ter muita diversão para todo mundo!\n\n🪗 Banda Os Varões ao vivo: forró pé-de-serra para dançar muito!\n💃 Quadrilha junina tradicional: vamos brincar juntos!\n🎟️ Bingo com prêmios legais: quem sabe você ganha?\n🌽 Comidas típicas deliciosas: canjica, pinhão, pamonha e mais!\n🎪 Brincadeiras para crianças: tobogã, castelinho, cama elástica e totó!\n\n[MENU]\n1️⃣ Quero comprar minha entrada!\n0️⃣ Voltar ao menu principal`
  },
  'primeirolote': {
    triggers: ['lote', '1 lote', 'primeiro lote', '1º lote', 'lote promocional', 'promocional', 'qual lote', 'tem lote', 'qual o lote', 'esta no lote'],
    response: `🥇 O primeiro lote é a melhor opção! 😊\n\n💰 Valor: R$10 por pessoa\n🎁 Brinde: cartela de bingo GRÁTIS para você participar!\n📅 Válido até: 10 de junho ou até acabarem os 250 ingressos promocionais!\n\nCorre que tá voando! Depois disso, o segundo lote é R$15 sem a cartela de bingo.\n\n[MENU]\n1️⃣ Quero garantir o meu agora!\n0️⃣ Voltar ao menu principal`
  },
  'seguranca': {
    triggers: ['segurança', 'seguranca', 'seguro', 'é seguro', 'e seguro', 'perigo', 'problema', 'é tranquilo', 'e tranquilo'],
    response: `🛡️ Pode vir tranquilo que o Arraiá Sara Gama é super seguro!\n\nO que você pode esperar:\n✅ Ambiente organizado pela equipe da igreja\n✅ Sem bebidas alcoólicas\n✅ Equipe de organização presente durante todo o evento\n✅ Ambiente familiar e acolhedor\n✅ Acessibilidade com intérprete em Libras\n\nVocê e sua família vão adorar!\n\n[MENU]\n0️⃣ Voltar ao menu principal`
  },
  'parceria': {
    triggers: ['parceria', 'patrocinio', 'patrocínio', 'divulgar', 'vender', 'expor', 'barraca', 'montar barraca', 'ser parceiro', 'anunciar', 'propaganda'],
    response: `🤝 Que LEGAL que você quer fazer parceria com a gente!

Vou encaminhar você para alguém da equipe que vai conversar com você sobre todas as possibilidades!

Enquanto aguarda, eu posso te ajudar com:
1️⃣ Comprar sua entrada
2️⃣ Informações do evento
3️⃣ Voltar ao menu inicial

Só um instante que já vamos conversar!`
  },
  'forahorario': {
    triggers: [],
    response: `🌙 Oi! Nosso atendente humano está descansando agora...

Nosso horário é das 08h às 22h. Você pode deixar sua mensagem aqui que a gente responde assim que voltarmos!

Enquanto isso, eu posso te ajudar com:
1️⃣ Informações do evento (data, local, horário)
2️⃣ Valores e lotes
3️⃣ Atrações
4️⃣ Como comprar via PIX
5️⃣ Voltar ao menu principal

É só escolher! 😊`
  }
};

const findMatchingKnowledge = (message) => {
  const normalizedMessage = normalizeText(message);
  
  for (const [key, data] of Object.entries(KNOWLEDGE_BASE)) {
    for (const trigger of data.triggers) {
      const normalizedTrigger = normalizeText(trigger);
      if (normalizedMessage.includes(normalizedTrigger) || normalizedTrigger.includes(normalizedMessage)) {
        return data;
      }
    }
  }
  
  return null;
};

const normalizeText = (text) => {
  return text
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ");
};

const isRateLimited = async (phone) => {
  const now = Date.now();
  const lastTime = (await getLastMessageTime(phone)) || 0;
  await setLastMessageTime(phone, now);
  return (now - lastTime) < MIN_TIME_BETWEEN_MESSAGES;
};

const validateInput = (message) => {
  const issues = [];
  
  if (!message || message.trim().length === 0) {
    issues.push('Mensagem vazia');
  }
  
  if (message.length > MAX_MESSAGE_LENGTH) {
    issues.push('Mensagem muito longa');
  }
  
  return issues;
};

const isWithinBusinessHours = () => {
  const now = new Date();
  const hour = now.getHours();
  return hour >= 8 && hour < 22;
};

const isEventDay = () => {
  const now = new Date();
  return now.getDate() === 20 && now.getMonth() === 5;
};

const handleMessage = async (phone, message) => {
  // Validação inicial
  const validationIssues = validateInput(message);
  if (validationIssues.length > 0) {
    if (validationIssues.includes('Mensagem vazia')) {
      return { text: 'Ei, você não mandou nada! 😅 Me envie uma mensagem que eu vou ajudar!' };
    }
    if (validationIssues.includes('Mensagem muito longa')) {
      return { text: 'Nossa, sua mensagem está um pouco longa... 😅 Pode reformular em textos mais curtos que eu vou entender melhor!' };
    }
  }

  // Rate limiting
  if (await isRateLimited(phone)) {
    return { text: 'Ei, pera lá! 😅 Vamos com calma? Envie uma mensagem de cada vez, ok?' };
  }

  let state = (await getConversationState(phone)) || 'INITIAL';
  let response = { text: '' };
  const normalizedMessage = normalizeText(message);

  if (isEndOfSupportRequest(normalizedMessage)) {
    await clearConversationState(phone);
    return { text: MESSAGE_END };
  }
  
  if (isEventDay()) {
    response.text = MESSAGE_DIA_EVENTO;
    await setConversationState(phone, state);
    return response;
  }
  
  if (state === 'INITIAL') {
    if (normalizedMessage === '1' || normalizedMessage.includes('1')) {
      response.text = KNOWLEDGE_BASE['comprar'].response;
      state = 'WAITING_QUANTITY';
    } else if (normalizedMessage === '2' || normalizedMessage.includes('2')) {
      response.text = `📅 Data do Arraiá Sara Gama:\n20 de junho (sábado)\n\n⏰ Horário:\nA partir das 18h (recomendamos chegar cedo para aproveitar tudo!)\n\n📍 Local:\nIgreja Sara Gama\nSt. Leste Q 13 Área Especial - Gama, Brasília - DF\nCEP: 72450-115\n\n🗺️ Como chegar:\nFácil acesso por ônibus e tem lugar para estacionar!\nGoogle Maps: https://maps.app.goo.gl/RdLPDA6X6jZm5GqT9\n\n[MENU]\n1️⃣ Comprar entrada\n0️⃣ Voltar ao menu principal`;
    } else if (normalizedMessage === '3' || normalizedMessage.includes('3')) {
      response.text = KNOWLEDGE_BASE['atracoes'].response;
    } else if (normalizedMessage === '4' || normalizedMessage.includes('4')) {
      response.text = `🎟️ Vamos aos valores das entradas do Arraiá Sara Gama!\n\n🥇 Primeiro lote (até 10 de junho):\n• R$10 por pessoa\n• Ganha cartela de bingo GRÁTIS!\n\n🥈 Segundo lote (de 11 de junho até o dia do evento):\n• R$15 por pessoa\n• Sem cartela de bingo\n\n💳 Formas de pagamento:\n• Antes do evento: só PIX\n• No dia do evento: dinheiro, PIX ou cartão (débito/crédito)\n\n[MENU]\n1️⃣ Quero comprar agora!\n0️⃣ Voltar ao menu principal`;
    } else if (normalizedMessage === '5' || normalizedMessage.includes('5')) {
      if (!isWithinBusinessHours()) {
        response.text = KNOWLEDGE_BASE['forahorario'].response;
      } else {
        response.text = KNOWLEDGE_BASE['atendente'].response;
      }
    } else if (normalizedMessage === '0') {
      response.text = MESSAGE_INITIAL();
    } else {
      const match = findMatchingKnowledge(message);
      if (match) {
        if ((match === KNOWLEDGE_BASE['atendente'] || match === KNOWLEDGE_BASE['reclamacao'] || match === KNOWLEDGE_BASE['parceria']) && !isWithinBusinessHours()) {
          response.text = KNOWLEDGE_BASE['forahorario'].response;
        } else if (match === KNOWLEDGE_BASE['cumprimento']) {
          const greeting = getTimeBasedGreeting();
          response.text = MESSAGE_INITIAL(greeting);
        } else {
          response.text = match.response;
        }
        
        if (match.nextState) {
          state = match.nextState;
        }
      } else {
        response.text = FALLBACK_MESSAGE;
      }
    }
  } else if (state === 'WAITING_QUANTITY') {
    if (normalizedMessage === '0') {
      response.text = MESSAGE_INITIAL();
      state = 'INITIAL';
    } else {
      const cleanedNumber = message.replace(/[^0-9]/g, '');
      const quantity = parseInt(cleanedNumber);
      
      if (isNaN(quantity) || quantity <= 0) {
        response.text = 'Hmm, não entendi... 😅 Só me manda o número de entradas, tipo "2" ou "5"! Ou digita "0" para voltar ao menu!';
      } else if (quantity > 50) {
        response.text = 'Uau, que festa! 🎉 Para mais de 50 entradas, é melhor conversar diretamente com a equipe (opção 5) ou escolhe um número menor, ok?';
      } else {
        await setConversationTickets(phone, { quantity });
        const isFirstLot = new Date() <= new Date('2026-06-10');
        const price = isFirstLot ? 10 : 15;
        const total = quantity * price;
        
        response.text = `${KNOWLEDGE_BASE['dadospix'].response}\n\n💰 Valor total: R$${total.toFixed(2)} (${quantity} ${quantity === 1 ? 'entrada' : 'entradas'})\n\nDepois de pagar, só me enviar o comprovante!`;
        state = 'WAITING_PROOF';
      }
    }
  } else if (state === 'WAITING_PROOF') {
    if (normalizedMessage === '0') {
      response.text = MESSAGE_INITIAL();
      state = 'INITIAL';
      await clearConversationTickets(phone);
    } else {
      const hasProofKeywords = normalizedMessage.includes('comprovante') || 
                             normalizedMessage.includes('paguei') || 
                             normalizedMessage.includes('pix') || 
                             normalizedMessage.includes('pagamento') ||
                             normalizedMessage.includes('ta pago') ||
                             normalizedMessage.includes('fiz o pix');
      
      response.text = hasProofKeywords 
        ? `✅ Perfeito! Recebi o seu comprovante! Vou confirmar sua entrada e enviar sua(s) cartela(s) de bingo em breve! 🎟️\n\n📅 Lembre-se: o evento é dia 20 de junho às 18h na Igreja Sara Gama!\n\n🌽 Te esperamos lá!`
        : `Tudo bem! Se já tiver pago, é só me enviar o comprovante que confirmo sua entrada! Se precisar de mais alguma coisa, é só dizer ou digitar "0" para voltar! 😊`;
      
      if (hasProofKeywords) {
        state = 'INITIAL';
        await clearConversationTickets(phone);
      }
    }
  } else {
    state = 'INITIAL';
    response.text = MESSAGE_INITIAL();
  }
  
  await setConversationState(phone, state);
  return response;
};

module.exports = {
  handleMessage
};
