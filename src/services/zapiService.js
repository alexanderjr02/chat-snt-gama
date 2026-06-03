const axios = require('axios');

const ZAPI_BASE_URL = process.env.ZAPI_BASE_URL || 'https://api.z-api.io/instances';
const ZAPI_INSTANCE_ID = process.env.ZAPI_INSTANCE_ID;
const ZAPI_TOKEN = process.env.ZAPI_TOKEN;
const ZAPI_CLIENT_TOKEN = process.env.ZAPI_CLIENT_TOKEN;

const zapiClient = axios.create({
  baseURL: `${ZAPI_BASE_URL}/${ZAPI_INSTANCE_ID}/token/${ZAPI_TOKEN}`,
  headers: {
    'Content-Type': 'application/json',
    ...(ZAPI_CLIENT_TOKEN ? { 'Client-Token': ZAPI_CLIENT_TOKEN } : {})
  }
});

const sendTextMessage = async (phone, message) => {
  try {
    const response = await zapiClient.post('/send-text', {
      phone,
      message
    });
    return response.data;
  } catch (error) {
    console.error('Erro ao enviar mensagem:', error.response?.data || error.message);
    throw error;
  }
};

module.exports = {
  sendTextMessage
};
