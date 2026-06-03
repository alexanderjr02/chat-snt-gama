const axios = require('axios');

// Dados simulados de uma requisição do Z-API (MESSAGES_RECEIVED)
const mockZapiRequest = {
  event: 'MESSAGES_RECEIVED',
  messages: [
    {
      fromMe: false,
      phone: '5561999999999',
      text: {
        message: 'olá'
      }
    }
  ]
};

async function testWebhook() {
  try {
    console.log('🧪 Testando webhook do Z-API...\n');
    
    const response = await axios.post(
      'http://localhost:3000/webhook',
      mockZapiRequest,
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );
    
    console.log('✅ Resposta do servidor:', response.data);
    console.log('\n🔍 Verifique o terminal do servidor para ver os logs detalhados!');
  } catch (error) {
    console.error('❌ Erro no teste:', error.response?.data || error.message);
  }
}

testWebhook();