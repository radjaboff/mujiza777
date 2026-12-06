package uz.akmal.mujiza.ai.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.util.List;

/**
 * AI tomonidan qaytarilgan javob va tavsiya etilgan tortlar.
 */
@Schema(description = "AI chat javobi va tavsiyalari")
public record AiChatResponse(
        @Schema(description = "AI maslahatchisining matnli javobi")
        String replyText,

        @Schema(description = "Tavsiya qilingan tortlar ro'yxati (3-5 ta)")
        List<AiCakeRecommendation> recommendedCakes
) {
}
