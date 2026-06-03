require('dotenv').config();
const express = require('express');
const cors = require('cors');
const webhookController = require('./src/controllers/webhookController');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/webhook', webhookController);

app.get('/', (req, res) => {
  res.json({ message: 'Chatbot WhatsApp com Z-API está rodando!' });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
