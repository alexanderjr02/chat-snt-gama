module.exports = (req, res) => {
  const hasInstanceId = Boolean(process.env.ZAPI_INSTANCE_ID);
  const hasToken = Boolean(process.env.ZAPI_TOKEN);
  const hasClientToken = Boolean(process.env.ZAPI_CLIENT_TOKEN);
  const hasUpstashUrl = Boolean(process.env.UPSTASH_REDIS_REST_URL);
  const hasUpstashToken = Boolean(process.env.UPSTASH_REDIS_REST_TOKEN);
  const stateStore = (process.env.STATE_STORE || 'memory').toLowerCase();

  res.status(200).json({
    message: 'Chatbot WhatsApp com Z-API está rodando!',
    env: {
      stateStore,
      hasInstanceId,
      hasToken,
      hasClientToken,
      hasUpstashUrl,
      hasUpstashToken
    }
  });
};
