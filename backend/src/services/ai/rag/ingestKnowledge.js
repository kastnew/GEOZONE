import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateEmbedding } from './embedder.js';
import { normalizeCityKey } from './vectorStore.js';
import { ENV } from '../../../config/env.config.js';
import { logger } from '../../../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Mặc định trỏ tới <repo_root>/data/knowledge_base
export const DEFAULT_KNOWLEDGE_DIR = path.resolve(__dirname, '../../../../../data/knowledge_base');
export const DEFAULT_VECTORS_DIR = path.join(DEFAULT_KNOWLEDGE_DIR, 'vectors');

/**
 * Suy luận tên thành phố từ tên thư mục/tên file hoặc tiêu đề đầu file Markdown.
 * @param {string} filePath
 * @param {string} content
 */
function resolveCityFromFile(filePath, content) {
  const lowerName = path.basename(filePath).toLowerCase();
  const parentDir = path.basename(path.dirname(filePath)).toLowerCase();

  const cityHints = [
    { keys: ['danang', 'da_nang', 'da-nang', 'đà nẵng'], city: 'Da Nang' },
    { keys: ['hoian', 'hoi_an', 'hoi-an', 'hội an'], city: 'Hoi An' },
    { keys: ['hue', 'huế'], city: 'Hue' },
    { keys: ['hanoi', 'ha_noi', 'ha-noi', 'hà nội'], city: 'Ha Noi' },
    { keys: ['halong', 'ha_long', 'ha-long', 'hạ long'], city: 'Ha Long' },
    { keys: ['ninhbinh', 'ninh_binh', 'ninh-binh', 'ninh bình'], city: 'Ninh Binh' },
    { keys: ['dalat', 'da_lat', 'da-lat', 'đà lạt'], city: 'Da Lat' },
    { keys: ['nhatrang', 'nha_trang', 'nha-trang', 'nha trang'], city: 'Nha Trang' },
    { keys: ['phuquoc', 'phu_quoc', 'phu-quoc', 'phú quốc'], city: 'Phu Quoc' },
    { keys: ['hcm', 'hochiminh', 'ho_chi_minh', 'hồ chí minh'], city: 'Ho Chi Minh' }
  ];

  for (const hint of cityHints) {
    if (hint.keys.some(k => parentDir.includes(k) || lowerName.includes(k))) {
      return hint.city;
    }
  }

  const firstHeading = content.split('\n').find(line => line.trim().startsWith('# ')) || '';
  const lowerHeading = firstHeading.toLowerCase();
  for (const hint of cityHints) {
    if (hint.keys.some(k => lowerHeading.includes(k))) {
      return hint.city;
    }
  }

  return 'Da Nang';
}

/**
 * Cắt một đoạn văn bản dài thành các chunk có kích thước chunkSize và độ gối đầu chunkOverlap.
 * @param {string} text
 * @param {number} chunkSize
 * @param {number} chunkOverlap
 * @returns {string[]}
 */
export function splitTextWithOverlap(text, chunkSize, chunkOverlap) {
  const clean = text.trim();
  if (!clean) return [];
  if (clean.length <= chunkSize) return [clean];

  const safeOverlap = Math.min(Math.max(0, chunkOverlap), Math.floor(chunkSize / 2));
  const chunks = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + chunkSize, clean.length);

    // Cố gắng ngắt tại dấu xuống dòng hoặc dấu chấm câu gần nhất để không đứt giữa từ
    if (end < clean.length) {
      const slice = clean.slice(start, end);
      const lastBreak = Math.max(slice.lastIndexOf('\n'), slice.lastIndexOf('. '));
      if (lastBreak > chunkSize * 0.5) {
        end = start + lastBreak + 1;
      }
    }

    const piece = clean.slice(start, end).trim();
    if (piece) chunks.push(piece);

    if (end >= clean.length) break;
    start = Math.max(end - safeOverlap, start + 1);
  }

  return chunks;
}

/**
 * Tách file Markdown theo heading ## (hoặc ###), sau đó áp dụng chunkSize + chunkOverlap nếu mục quá dài.
 * @param {string} markdown
 * @param {string} sourceFile
 * @param {number} chunkSize
 * @param {number} chunkOverlap
 */
export function chunkMarkdownContent(markdown, sourceFile, chunkSize, chunkOverlap) {
  const lines = markdown.split(/\r?\n/);
  const sections = [];
  let currentTitle = path.basename(sourceFile, '.md');
  let buffer = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('## ') || trimmed.startsWith('### ')) {
      if (buffer.length > 0) {
        sections.push({ title: currentTitle, body: buffer.join('\n').trim() });
      }
      currentTitle = trimmed.replace(/^#{2,3}\s+/, '').trim();
      buffer = [];
    } else if (!trimmed.startsWith('# ')) {
      buffer.push(line);
    }
  }

  if (buffer.length > 0) {
    sections.push({ title: currentTitle, body: buffer.join('\n').trim() });
  }

  const results = [];
  for (const sec of sections) {
    if (!sec.body) continue;
    const subChunks = splitTextWithOverlap(sec.body, chunkSize, chunkOverlap);
    subChunks.forEach((content, idx) => {
      results.push({
        title: subChunks.length > 1 ? `${sec.title} (phần ${idx + 1})` : sec.title,
        content,
        sourceFile
      });
    });
  }

  return results;
}

/**
 * Tách file cẩm nang dạng .txt (mỗi dòng: "Tên địa điểm : Nội dung chi tiết") thành các chunks.
 * @param {string} text
 * @param {string} sourceFile
 * @param {number} chunkSize
 * @param {number} chunkOverlap
 */
export function chunkTextGuideContent(text, sourceFile, chunkSize, chunkOverlap) {
  const lines = text.split(/\r?\n/);
  const results = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const sepIdx = trimmed.indexOf(' : ');
    let title = path.basename(sourceFile, '.txt');
    let body = trimmed;

    if (sepIdx > 0) {
      title = trimmed.slice(0, sepIdx).trim();
      body = trimmed.slice(sepIdx + 3).trim();
    }

    if (!body) continue;
    const subChunks = splitTextWithOverlap(body, chunkSize, chunkOverlap);
    subChunks.forEach((content, idx) => {
      results.push({
        title: subChunks.length > 1 ? `${title} (phần ${idx + 1})` : title,
        content,
        sourceFile
      });
    });
  }

  return results;
}

/**
 * Đệ quy lấy toàn bộ file .md và .txt trong thư mục knowledge_base (trừ thư mục vectors/)
 * @param {string} dir
 * @returns {string[]}
 */
function collectKnowledgeFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'vectors') continue;
      files.push(...collectKnowledgeFiles(fullPath));
    } else if (entry.isFile() && (entry.name.endsWith('.md') || entry.name.endsWith('.txt'))) {
      files.push(fullPath);
    }
  }

  return files;
}

/**
 * Đọc toàn bộ cẩm nang (.md và .txt), chunking theo tham số và sinh embedding lưu thành từng file theo thành phố.
 */
export async function ingestAllKnowledge({
  knowledgeDir = DEFAULT_KNOWLEDGE_DIR,
  vectorsDir = DEFAULT_VECTORS_DIR,
  chunkSize = ENV.RAG_CHUNK_SIZE,
  chunkOverlap = ENV.RAG_CHUNK_OVERLAP
} = {}) {
  const knowledgeFiles = collectKnowledgeFiles(knowledgeDir);
  if (knowledgeFiles.length === 0) {
    logger.warn(`[RAG Ingest] Không tìm thấy file .md/.txt nào trong ${knowledgeDir}`);
    return { totalChunks: 0, cities: [] };
  }

  fs.mkdirSync(vectorsDir, { recursive: true });

  /** @type {Map<string, { city: string, chunks: any[] }>} */
  const chunksByCity = new Map();

  for (const filePath of knowledgeFiles) {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const city = resolveCityFromFile(filePath, raw);
    const cityKey = normalizeCityKey(city);

    if (!chunksByCity.has(cityKey)) {
      chunksByCity.set(cityKey, { city, chunks: [] });
    }

    const relPath = path.relative(knowledgeDir, filePath).replace(/\\/g, '/');
    const rawChunks = filePath.endsWith('.txt')
      ? chunkTextGuideContent(raw, relPath, chunkSize, chunkOverlap)
      : chunkMarkdownContent(raw, relPath, chunkSize, chunkOverlap);

    logger.info(`[RAG Ingest] Đang embed ${rawChunks.length} chunks từ ${relPath} (${city})...`);

    for (let i = 0; i < rawChunks.length; i++) {
      const chunk = rawChunks[i];
      const textToEmbed = `${chunk.title}\n${chunk.content}`;
      const embedding = await generateEmbedding(textToEmbed, 'passage');
      if (!embedding) {
        logger.warn(`[RAG Ingest] Bỏ qua chunk "${chunk.title}" vì không sinh được embedding`);
        continue;
      }

      chunksByCity.get(cityKey).chunks.push({
        id: `${cityKey.replace(/\s+/g, '-')}_${chunksByCity.get(cityKey).chunks.length + 1}`,
        city,
        title: chunk.title,
        content: chunk.content,
        sourceFile: chunk.sourceFile,
        embedding
      });
    }
  }

  let totalChunks = 0;
  const cities = [];

  for (const [cityKey, payload] of chunksByCity.entries()) {
    const slug = cityKey.replace(/\s+/g, '-');
    const outFile = path.join(vectorsDir, `${slug}.vectors.json`);
    const outputJson = {
      city: payload.city,
      embeddingModel: ENV.EMBEDDING_MODEL,
      chunkSize,
      chunkOverlap,
      generatedAt: new Date().toISOString(),
      chunks: payload.chunks
    };

    fs.writeFileSync(outFile, JSON.stringify(outputJson, null, 2), 'utf-8');
    totalChunks += payload.chunks.length;
    cities.push(payload.city);
    logger.info(`[RAG Ingest] Đã lưu ${payload.chunks.length} chunks cho "${payload.city}" -> ${outFile}`);
  }

  return { totalChunks, cities };
}

// Cho phép chạy trực tiếp bằng CLI: node src/services/ai/rag/ingestKnowledge.js
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  logger.info(`[RAG Ingest] Bắt đầu nạp dữ liệu (model=${ENV.EMBEDDING_MODEL}, chunkSize=${ENV.RAG_CHUNK_SIZE}, overlap=${ENV.RAG_CHUNK_OVERLAP})`);
  ingestAllKnowledge()
    .then(res => {
      logger.info(`[RAG Ingest] Hoàn tất! Tổng ${res.totalChunks} chunks cho các thành phố: ${res.cities.join(', ')}`);
      process.exit(0);
    })
    .catch(err => {
      logger.error('[RAG Ingest] Thất bại:', err);
      process.exit(1);
    });
}
