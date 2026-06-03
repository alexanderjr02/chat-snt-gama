const readline = require('readline');
const { handleMessage } = require('./src/flows/messageFlow');

// Cria interface para o terminal
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const TEST_PHONE = '5561999999999';

console.log('🌽🤖 Chatbot do Arraiá Sara Gama - Teste no Terminal!');
console.log('Digite suas mensagens para testar o fluxo (digite "sair" para encerrar)\n');
console.log('='.repeat(60) + '\n');

// Função para fazer a pergunta recursivamente
function askQuestion() {
  rl.question('👤 Você: ', async (input) => {
    if (input.toLowerCase() === 'sair' || input.toLowerCase() === 'exit') {
      console.log('\n👋 Até mais! Obrigado por testar!');
      rl.close();
      return;
    }
    
    try {
      const response = await handleMessage(TEST_PHONE, input);
      console.log(`🤖 Bot: ${response}\n`);
    } catch (error) {
      console.error('❌ Erro:', error.message);
    }
    
    askQuestion();
  });
}

askQuestion();