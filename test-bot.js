const messageFlow = require('./src/flows/messageFlow');

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function testBot() {
  const phone = '5561999999999'; // Número de teste
  const testMessages = [
    'Bom dia!',
    '1',
    '3',
    '5'
  ];

  console.log('🤖 Testando o fluxo do bot...\n');

  for (const message of testMessages) {
    await sleep(600); // Espera 0,6s entre mensagens para evitar rate limiting
    console.log(`👤 Usuário: ${message}`);
    const response = await messageFlow.handleMessage(phone, message);
    console.log(`🤖 Bot:`, response);
    console.log('---\n');
  }
}

testBot();