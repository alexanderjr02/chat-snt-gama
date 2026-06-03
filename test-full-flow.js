const { handleMessage } = require('./src/flows/messageFlow');

const testPhone = '5561999999999';
const messages = [
  { from: 'user', text: 'olá' },
  { from: 'user', text: 'quando é o evento?' },
  { from: 'user', text: 'quero comprar' },
  { from: 'user', text: '3' },
  { from: 'user', text: 'paguei' },
  { from: 'user', text: 'obrigado' },
  { from: 'user', text: 'atendente' },
  { from: 'user', text: 'qual o local?' }
];

async function runFullTest() {
  console.log('🎭 Fluxo completo de teste\n');
  console.log('='.repeat(70));

  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    const response = await handleMessage(testPhone, msg.text);
    
    console.log(`\n👤 ${msg.text}`);
    console.log(`🤖 ${response}`);
    console.log('-'.repeat(70));
  }
  
  console.log('\n✅ Teste completo finalizado!');
}

runFullTest();
