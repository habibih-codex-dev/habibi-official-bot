/**
 * AI Chat plugin.
 * Uses OpenAI if config.apikey.openai is set; otherwise falls back to a
 * custom API endpoint ({customApiBase}/ai/chat?q=...).
 */
const axios = require('axios');
const config = require('../../config');

async function askOpenAI(prompt) {
  const { data } = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: `You are ${config.botName}, a helpful WhatsApp assistant. Answer concisely.` },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
    },
    { headers: { Authorization: `Bearer ${config.apikey.openai}`, 'Content-Type': 'application/json' } },
  );
  return data.choices?.[0]?.message?.content?.trim();
}

async function askCustom(prompt) {
  const base = config.apikey.customApiBase;
  if (!base) throw new Error('No AI provider configured (set config.apikey.openai or customApiBase).');
  const { data } = await axios.get(`${base.replace(/\/$/, '')}/ai/chat`, {
    params: { q: prompt },
    headers: config.apikey.customApiKey ? { 'x-api-key': config.apikey.customApiKey } : {},
  });
  return data?.result || data?.answer || data?.message;
}

module.exports = [
  {
    name: 'ai',
    command: ['ai', 'gpt', 'chatgpt', 'tanya'],
    category: 'ai',
    desc: 'Chat with the AI assistant',
    usage: '.ai <question>',
    limit: 1,
    async run(m, { text }) {
      const prompt = text || m.quoted?.text;
      if (!prompt) return m.reply('🤖 Ask me anything.\nExample: *.ai explain recursion simply*');
      await m.react('🤖');
      try {
        const answer = config.apikey.openai ? await askOpenAI(prompt) : await askCustom(prompt);
        await m.reply(answer || '🤖 (no response)');
        await m.react('✅');
      } catch (e) {
        await m.react('❌');
        await m.reply(`❌ AI error: _${e.response?.data?.error?.message || e.message}_`);
      }
    },
  },
];
