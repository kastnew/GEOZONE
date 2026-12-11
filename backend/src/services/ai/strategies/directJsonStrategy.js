import { BaseAiNarrativeStrategy } from './ilpStrategy.js';
import { generateJsonCompletion } from '../llmClient.js';
import { STRICT_PLANNER_SYSTEM_PROMPT } from '../prompts/systemPrompts.js';
import { buildDirectJsonPrompt } from '../prompts/narrativePrompt.js';
import { validateAndMergeNarrative } from '../outputValidator.js';
import { ENV } from '../../../config/env.config.js';
import { logger } from '../../../utils/logger.js';

/**
 * PHƯƠNG ÁN 1 (KHÔNG CÓ RAG):
 * - Đưa trực tiếp Draft JSON từ Backend vào DeepSeek LLM.
 * - Sử dụng System Prompt ràng buộc chống hallucination.
 * - LLM đóng vai trò thuần túy diễn đạt ngôn ngữ (Language Synthesizer).
 */
export class DirectJsonStrategy extends BaseAiNarrativeStrategy {
  constructor() {
    super('DIRECT_JSON');
  }

  async generateNarrative(draftDays, request, totalActualCost) {
    logger.info('[AI Strategy] Đang thực thi Phương án 1: KHÔNG CÓ RAG (DeepSeek Direct JSON)');

    const prompt = buildDirectJsonPrompt(draftDays, request.preferences);
    let rawAiResponse = '';

    try {
      rawAiResponse = await generateJsonCompletion({
        model: ENV.LLM_MODEL,
        systemPrompt: STRICT_PLANNER_SYSTEM_PROMPT,
        userPrompt: prompt
      });
    } catch (error) {
      logger.error('[AI Strategy] Lỗi khi gọi DeepSeek API, sử dụng fallback template mặc định', error);
      rawAiResponse = JSON.stringify({
        overallSummary: `Hành trình du lịch ${request.city} ${request.days} ngày tối ưu hóa theo phân vùng địa lý.`,
        days: draftDays.map(d => ({
          dayNumber: d.dayNumber,
          title: `Ngày ${d.dayNumber}: Trải nghiệm nét đặc trưng tại ${d.zoneName}`,
          activities: d.activities.map(a => ({
            placeId: a.placeId,
            aiDescription: `Khám phá địa điểm nổi bật ${a.placeName} với thời lượng dự kiến ${a.duration} phút.`
          }))
        }))
      });
    }

    const finalDays = validateAndMergeNarrative(draftDays, rawAiResponse);

    let overallSummary = `Chuyến đi ${request.city} được thiết kế tối ưu theo phân vùng địa lý và ngân sách của bạn.`;
    try {
      const parsed = JSON.parse(rawAiResponse.replace(/```json/g, '').replace(/```/g, '').trim());
      if (parsed?.overallSummary) {
        overallSummary = parsed.overallSummary;
      }
    } catch {
      // Giữ fallback summary nếu JSON parse lỗi
    }

    return {
      planId: `plan_${Date.now()}`,
      city: request.city,
      totalDays: request.days,
      totalBudget: request.totalBudget,
      actualCost: totalActualCost,
      strategyUsed: this.strategyName,
      overallSummary,
      days: finalDays
    };
  }
}
