const express = require('express');
const router = express.Router();
const zapiService = require('../services/zapiService');
const messageFlow = require('../flows/messageFlow');

router.post('/', async (req, res) => {
  try {
    const data = req.body;
    
    // Log completo do que está sendo recebido
    console.log('📩 Dados recebidos do Z-API:', JSON.stringify(data, null, 2));
    
    // Verifica se é uma mensagem recebida (type ReceivedCallback)
    if (data.type === 'ReceivedCallback') {
      const message = data;
      
      if (message.fromMe) {
        console.log('ℹ️ Mensagem enviada por mim, ignorando.');
        return res.status(200).json({ success: true });
      }
      
      const phone = message.phone;
      const text = message.text?.message || '';
      
      console.log(`💬 Mensagem de ${phone}: ${text}`);
      
      const response = await messageFlow.handleMessage(phone, text);
      console.log(`🤖 Resposta do bot:`, response);
      
      if (response && response.text) {
        try {
          const result = await zapiService.sendTextMessage(phone, response.text);
          console.log('📤 Mensagem de texto enviada com sucesso:', result);
        } catch (sendError) {
          console.warn('⚠️ Não foi possível enviar a mensagem, mas o fluxo continuou:', sendError.response?.data || sendError.message);
          console.log('📤 Resposta do bot (não enviada):', response);
        }
      }
    } else {
      console.log('ℹ️ Evento não é ReceivedCallback:', data.type);
    }
    
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('❌ Erro no webhook:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
