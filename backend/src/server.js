import app from './app.js';
import { ENV } from './config/env.config.js';
import { logger } from './utils/logger.js';
import { globalVectorStore } from './services/ai/rag/vectorStore.js';
import { DEFAULT_VECTORS_DIR } from './services/ai/rag/ingestKnowledge.js';

const PORT = ENV.PORT;

const loadedChunks = globalVectorStore.loadFromDirectory(DEFAULT_VECTORS_DIR);
logger.info(`📚 RAG VectorStore đã nạp ${loadedChunks} chunks từ ${DEFAULT_VECTORS_DIR}`);

app.listen(PORT, () => {
  logger.info(`🚀 GeoZone AI Server đang chạy tại http://localhost:${PORT}`);
  logger.info(`📌 Chế độ AI mặc định: ${ENV.AI_STRATEGY} (RAG Enabled: ${ENV.ENABLE_RAG})`);
  logger.info(`🔗 Health check: http://localhost:${PORT}/api/v1/health`);
});
