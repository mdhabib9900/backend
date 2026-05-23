const axios = require('axios');

const API_KEY = process.env.OPENAI_API_KEY;
const BASE_URL = 'https://text.pollinations.ai/openai';

async function getCompletion(prompt, options = {}) {
  try {
    const response = await axios.post(
      BASE_URL,
      {
        model: options.model || 'openai',        // Pollinations এ মডেল নাম 'openai'
        messages: [{ role: 'user', content: prompt }],
        max_tokens: options.max_tokens || 500,
        temperature: options.temperature || 0.7,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`,
        },
      }
    );
    return response.data.choices[0].message.content.trim();
  } catch (error) {
    console.error('Pollinations API error:', error.response ? error.response.data : error.message);
    throw new Error('AI generation failed');
  }
}

module.exports = { getCompletion };