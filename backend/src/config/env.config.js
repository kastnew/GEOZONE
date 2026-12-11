import dotenv from 'dotenv';
dotenv.config();

export const ENV = {
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  FRONTEND_ORIGINS: process.env.FRONTEND_ORIGINS || 'http://localhost:3000',
  DATABASE_URL: process.env.DATABASE_URL || '',

  // Auth / Dual-Token Security (Chỉ nạp từ .env, tuyệt đối không hardcode secret trong source code)
  ACCESS_TOKEN_SECRET: process.env.ACCESS_TOKEN_SECRET,
  REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET,
  ACCESS_TOKEN_EXPIRES_IN: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m',
  REFRESH_TOKEN_EXPIRES_IN: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',

  // AI Configuration (DeepSeek LLM + HuggingFace Local Embedding)
  DEEPSEEK_API_KEY: process.env.DEEPSEEK_API_KEY || '',
  DEEPSEEK_BASE_URL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com',
  LLM_MODEL: process.env.LLM_MODEL || 'deepseek-chat',
  EMBEDDING_MODEL: process.env.EMBEDDING_MODEL || 'Xenova/multilingual-e5-small',
  RAG_CHUNK_SIZE: parseInt(process.env.RAG_CHUNK_SIZE || '800', 10),
  RAG_CHUNK_OVERLAP: parseInt(process.env.RAG_CHUNK_OVERLAP || '120', 10),
  RAG_TOP_K: parseInt(process.env.RAG_TOP_K || '2', 10),
  RAG_MIN_SCORE: parseFloat(process.env.RAG_MIN_SCORE || '0.85'),
  AI_STRATEGY: process.env.AI_STRATEGY || 'DIRECT_JSON',
  ENABLE_RAG: process.env.ENABLE_RAG === 'true'
};
