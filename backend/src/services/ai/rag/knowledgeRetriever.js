import { globalVectorStore } from './vectorStore.js';
import { generateEmbedding } from './embedder.js';
import { ENV } from '../../../config/env.config.js';
import { logger } from '../../../utils/logger.js';

export class KnowledgeRetriever {
  /**
   * Truy xuất tri thức cẩm nang liên quan đến danh sách địa điểm theo từng thành phố.
   * Không phụ thuộc placeId; dùng Semantic Search + ngưỡng minScore.
   *
   * @param {any[]} places
   * @param {string} [defaultCity]
   * @returns {Promise<string[]>}
   */
  async retrieveContextForPlaces(places, defaultCity) {
    if (!Array.isArray(places) || places.length === 0) return [];

    if (globalVectorStore.getTotalCount() === 0) {
      logger.warn('[RAG Retriever] VectorStore đang rỗng, bỏ qua truy xuất cẩm nang');
      return [];
    }

    // Khử trùng lặp địa điểm nếu trùng nhau trong lịch trình
    const uniquePlaces = [];
    const seen = new Set();
    for (const p of places) {
      const key = `${p.id || ''}_${p.name || ''}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniquePlaces.push(p);
      }
    }

    logger.info(`[RAG Retriever] Đang truy xuất cẩm nang cho ${uniquePlaces.length} địa điểm`);
    const contexts = [];

    for (const place of uniquePlaces) {
      const city = place.city || defaultCity;
      const tagsText = Array.isArray(place.tags) && place.tags.length > 0
        ? ` (${place.tags.join(', ')})`
        : '';
      const zoneText = place.zoneName ? ` tại khu vực ${place.zoneName}` : '';

      const query = `${place.name}${tagsText}${zoneText} ${city || ''}: kinh nghiệm tham quan, ẩm thực, lưu ý`.trim();
      const queryVec = await generateEmbedding(query, 'query');

      if (!queryVec) continue;

      const topDocs = globalVectorStore.similaritySearch(queryVec, {
        city,
        topK: ENV.RAG_TOP_K,
        minScore: ENV.RAG_MIN_SCORE
      });

      if (topDocs.length > 0) {
        contexts.push(
          `[CẨM NANG CHO: ${place.name}]:\n${topDocs
            .map(d => `- ${d.title} (score=${d.score}): ${d.content}`)
            .join('\n')}`
        );
      }
    }

    return contexts;
  }
}

export const knowledgeRetriever = new KnowledgeRetriever();
