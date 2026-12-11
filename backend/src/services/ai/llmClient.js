import { ENV } from '../../config/env.config.js';
import { logger } from '../../utils/logger.js';

/**
 * Gọi DeepSeek Chat Completions API (chuẩn OpenAI-compatible) và ép trả về JSON.
 * @param {object} params
 * @param {string} params.systemPrompt
 * @param {string} params.userPrompt
 * @param {string} [params.model]
 * @param {number} [params.temperature]
 * @returns {Promise<string>}
 */
export async function generateJsonCompletion({
  systemPrompt,
  userPrompt,
  model = ENV.LLM_MODEL,
  temperature = 0.4
}) {
  if (!ENV.DEEPSEEK_API_KEY || ENV.DEEPSEEK_API_KEY === 'your-deepseek-api-key-here') {
    throw new Error('Chưa thiết lập DEEPSEEK_API_KEY hợp lệ trong file .env');
  }

  const baseUrl = ENV.DEEPSEEK_BASE_URL.replace(/\/+$/, '');
  const endpoint = `${baseUrl}/chat/completions`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ENV.DEEPSEEK_API_KEY}`
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' },
      temperature
    })
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    logger.error(`[DeepSeek Client] HTTP ${response.status}: ${errorText}`);
    throw new Error(`DeepSeek API lỗi HTTP ${response.status}`);
  }

  const data = await response.json();
  return data?.choices?.[0]?.message?.content || '{}';
}
