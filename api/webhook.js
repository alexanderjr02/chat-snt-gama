require('dotenv').config();

const cors = require('cors');
const express = require('express');

const webhookController = require('../src/controllers/webhookController');

const app = express();

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/', webhookController);

module.exports = (req, res) => app(req, res);
