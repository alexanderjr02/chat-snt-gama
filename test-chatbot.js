const { handleMessage } = require('./src/flows/messageFlow');

const testMessages = [
  'oi',
  'quanto custa o ingresso?',
  'quero comprar',
  '2',
  'paguei',
  'obrigado'
];

const testPhone = '5561999999999';

async function runTests() {
  console.log('🧪 Iniciando testes do chatbot Arraiá Sara Gama\n');
  console.log('='.repeat(60));
  
  for (const message of testMessages) {
    console.log(`\n👤 Usuário: ${message}`);
    const response = await handleMessage(testPhone, message);
    console.log(`🤖 Bot: ${response}`);
    console.log('-' . repeat(40));
  }
  
  console.log('\n✅ Testes finalizados!');
}

runTests();
