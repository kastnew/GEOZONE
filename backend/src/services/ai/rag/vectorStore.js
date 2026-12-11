import fs from 'fs';
import path from 'path';
import { ENV } from '../../../config/env.config.js';
import { logger } from '../../../utils/logger.js';

function cosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length !== vecB.length || vecA.length === 0) {
    return 0;
  }
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB) || 1e-6);
}

/**
 * Chuẩn hóa tên thành phố về dạng key thống nhất (không dấu, chữ thường)
 * Ví dụ: "Đà Nẵng" / "Da Nang" / "danang" -> "da nang"
 * @param {string} city
 */
export function normalizeCityKey(city) {
  if (!city) return 'default';
  const normalized = String(city)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  if (normalized === 'danang') return 'da nang';
  if (normalized === 'hoian') return 'hoi an';
  if (normalized === 'hanoi') return 'ha noi';
  if (normalized === 'halong') return 'ha long';
  if (normalized === 'ninhbinh') return 'ninh binh';
  if (normalized === 'nhatrang') return 'nha trang';
  if (normalized === 'phuquoc') return 'phu quoc';
  if (normalized === 'dalat') return 'da lat';
  if (normalized === 'hcm' || normalized === 'tphcm' || normalized === 'sai gon' || normalized === 'saigon') {
    return 'ho chi minh';
  }
  return normalized || 'default';
}

/**
 * In-Memory Vector Store tách kho dữ liệu riêng theo từng thành phố.
 */
export class VectorStore {
  constructor() {
    /** @type {Map<string, any[]>} */
    this.storesByCity = new Map();
  }

  /**
   * Nạp danh sách chunks vào kho của một thành phố
   * @param {any[]} docs
   * @param {string} [city]
   */
  addDocuments(docs, city) {
    for (const doc of docs) {
      const cityKey = normalizeCityKey(city || doc.city);
      if (!this.storesByCity.has(cityKey)) {
        this.storesByCity.set(cityKey, []);
      }
      this.storesByCity.get(cityKey).push(doc);
    }
  }

  clearCity(city) {
    this.storesByCity.delete(normalizeCityKey(city));
  }

  clearAll() {
    this.storesByCity.clear();
  }

  getTotalCount() {
    let total = 0;
    for (const docs of this.storesByCity.values()) {
      total += docs.length;
    }
    return total;
  }

  /**
   * Nạp toàn bộ file vector JSON (*.vectors.json) từ thư mục chỉ định
   * @param {string} dirPath
   */
  loadFromDirectory(dirPath) {
    if (!fs.existsSync(dirPath)) {
      logger.warn(`[VectorStore] Không tìm thấy thư mục vector: ${dirPath}`);
      return 0;
    }

    const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.vectors.json'));
    let loadedCount = 0;

    for (const file of files) {
      const fullPath = path.join(dirPath, file);
      try {
        const raw = fs.readFileSync(fullPath, 'utf-8');
        const parsed = JSON.parse(raw);
        const city = parsed.city || file.replace(/\.vectors\.json$/, '');
        const chunks = Array.isArray(parsed.chunks) ? parsed.chunks : [];

        this.clearCity(city);
        this.addDocuments(chunks, city);
        loadedCount += chunks.length;
        logger.info(`[VectorStore] Đã nạp ${chunks.length} chunks cho "${city}" từ ${file}`);
      } catch (err) {
        logger.error(`[VectorStore] Lỗi khi đọc file vector ${file}:`, err);
      }
    }

    return loadedCount;
  }

  /**
   * Tìm kiếm các chunk tương đồng nhất trong phạm vi thành phố và vượt ngưỡng minScore
   * @param {number[]} queryEmbedding
   * @param {object} [options]
   * @param {string} [options.city]
   * @param {number} [options.topK]
   * @param {number} [options.minScore]
   */
  similaritySearch(queryEmbedding, options = {}) {
    if (!Array.isArray(queryEmbedding) || queryEmbedding.length === 0) return [];

    const {
      city,
      topK = ENV.RAG_TOP_K,
      minScore = ENV.RAG_MIN_SCORE
    } = options;

    let candidateDocs = [];
    if (city) {
      const cityKey = normalizeCityKey(city);
      candidateDocs = this.storesByCity.get(cityKey) || [];
    } else {
      for (const docs of this.storesByCity.values()) {
        candidateDocs.push(...docs);
      }
    }

    if (candidateDocs.length === 0) return [];

    const scored = candidateDocs
      .map(doc => ({
        doc,
        score: cosineSimilarity(queryEmbedding, doc.embedding)
      }))
      .filter(item => item.score >= minScore);

    scored.sort((a, b) => b.score - a.score);

    return scored.slice(0, topK).map(item => ({
      ...item.doc,
      score: Number(item.score.toFixed(4))
    }));
  }
}

export const globalVectorStore = new VectorStore();
