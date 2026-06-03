const express = require('express');
const router = express.Router();
const zapiService = require('../services/zapiService');
const messageFlow = require('../flows/messageFlow');

router.post('/', async (req, res) => {
  try {
    const data = req.body;
    
    console.log('📩 Dados recebidos do Z-API:', JSON.stringify(data, null, 2));
    
    const phone =
      data.phone ||
      data?.sender?.phone ||
      data?.sender?.id ||
      data?.from ||
      data?.chatId ||
      null;

    const fromMe = Boolean(data.fromMe || data?.message?.fromMe);

    const text =
      data?.text?.message ||
      data?.message?.text ||
      data?.message?.body ||
      data?.body ||
      data?.text ||
      '';

    if (!phone) {
      console.log('ℹ️ Webhook sem phone, ignorando.');
      return res.status(200).json({ success: true });
    }

    if (fromMe) {
      console.log('ℹ️ Mensagem enviada por mim, ignorando.');
      return res.status(200).json({ success: true });
    }

    const safeText = String(text || '').trim() || 'mídia';

    console.log(`💬 Mensagem de ${phone}: ${safeText}`);

    const response = await messageFlow.handleMessage(phone, safeText);
    console.log(`🤖 Resposta do bot:`, response);

    if (response && response.text) {
      try {
        const result = await zapiService.sendTextMessage(phone, response.text);
        console.log('📤 Mensagem de texto enviada com sucesso:', result);
      } catch (sendError) {
        console.warn(
          '⚠️ Não foi possível enviar a mensagem:',
          sendError.response?.data || sendError.message
        );
      }
    }
    
    res.status(200).json({ success: true });
  } catch (error) {
    console.error('❌ Erro no webhook:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
