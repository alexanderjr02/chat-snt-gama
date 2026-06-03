require('dotenv').config();
const axios = require('axios');

const ZAPI_BASE_URL = process.env.ZAPI_BASE_URL;
const ZAPI_INSTANCE_ID = process.env.ZAPI_INSTANCE_ID;
const ZAPI_TOKEN = process.env.ZAPI_TOKEN;
const ZAPI_CLIENT_TOKEN = process.env.ZAPI_CLIENT_TOKEN;

console.log('🔑 Credenciais carregadas:');
console.log('   Instance ID:', ZAPI_INSTANCE_ID);
console.log('   Token:', ZAPI_TOKEN ? ZAPI_TOKEN.substring(0,10) + '...' : 'Não encontrado');
console.log('   Client Token:', ZAPI_CLIENT_TOKEN ? ZAPI_CLIENT_TOKEN.substring(0,10) + '...' : 'Não encontrado');
console.log('');

const zapiClient = axios.create({
  baseURL: `${ZAPI_BASE_URL}/${ZAPI_INSTANCE_ID}/token/${ZAPI_TOKEN}`,
  headers: {
    'Content-Type': 'application/json',
    'Client-Token': ZAPI_CLIENT_TOKEN
  }
});

async function testSendMessage() {
  try {
    console.log('🧪 Tentando enviar mensagem de teste...\n');
    
    // Dados de teste
    const testPhone = '5561999999999';
    const testMessage = 'Teste do chatbot Arraiá Sara Gama!';
    
    // Vamos logar a requisição para depurar
    const url = `${ZAPI_BASE_URL}/${ZAPI_INSTANCE_ID}/token/${ZAPI_TOKEN}/send-text`;
    console.log('📍 URL:', url);
    console.log('📧 Body:', { phone: testPhone, message: testMessage });
    
    const response = await zapiClient.post('/send-text', {
      phone: testPhone,
      message: testMessage
    });
    
    console.log('\n✅ Resposta do Z-API:', response.data);
  } catch (error) {
    console.error('\n❌ Erro ao enviar mensagem:');
    console.error('   Status:', error.response?.status);
    console.error('   Dados:', JSON.stringify(error.response?.data, null, 2));
    console.error('   Mensagem:', error.message);
  }
}

testSendMessage();