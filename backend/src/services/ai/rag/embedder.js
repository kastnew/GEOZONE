import { pipeline } from '@huggingface/transformers';
import { ENV } from '../../../config/env.config.js';
import { logger } from '../../../utils/logger.js';

let extractorPromise = null;

async function getExtractor() {
  if (!extractorPromise) {
    logger.info(`[RAG Embedder] Đang nạp model HuggingFace local: ${ENV.EMBEDDING_MODEL}`);
    extractorPromise = pipeline('feature-extraction', ENV.EMBEDDING_MODEL).catch(err => {
      extractorPromise = null;
      throw err;
    });
  }
  return extractorPromise;
}

/**
 * Chuẩn hóa tiền tố cho dòng model E5 (multilingual-e5-small/base/large)
 * @param {string} text
 * @param {'query' | 'passage'} role
 */
function formatInputForModel(text, role) {
  const cleanText = String(text || '').trim();
  if (ENV.EMBEDDING_MODEL.toLowerCase().includes('e5')) {
    return `${role}: ${cleanText}`;
  }
  return cleanText;
}

/**
 * Sinh vector embedding bằng model HuggingFace chạy local qua @huggingface/transformers.
 * Trả về null nếu thất bại (không sinh vector ngẫu nhiên gây nhiễu kết quả).
 *
 * @param {string} text
 * @param {'query' | 'passage'} [role='query']
 * @returns {Promise<number[] | null>}
 */
export async function generateEmbedding(text, role = 'query') {
  if (!text || !String(text).trim()) return null;

  try {
    const extractor = await getExtractor();
    const formattedText = formatInputForModel(text, role);
    const output = await extractor(formattedText, { pooling: 'mean', normalize: true });
    return Array.from(output.data);
  } catch (error) {
    logger.error('[RAG Embedder] Lỗi khi sinh embedding từ HuggingFace model:', error);
    return null;
  }
}
