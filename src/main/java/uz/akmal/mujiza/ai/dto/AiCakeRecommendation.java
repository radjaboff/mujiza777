package uz.akmal.mujiza.ai.dto;

import io.swagger.v3.oas.annotations.media.Schema;

/**
 * AI tomonidan tavsiya etilgan tort ma'lumotlari.
 */
@Schema(description = "AI tomonidan tavsiya qilingan tort")
public record AiCakeRecommendation(
        @Schema(description = "Mahsulot ID raqami", example = "101")
        Long id,

        @Schema(description = "Mahsulot nomi (o'zbek tilida)", example = "Mo'jiza 777 Maxsus Torti")
        String name,

        @Schema(description = "URL slug manzili", example = "mojiza-777-maxsus-torti")
        String slug,

        @Schema(description = "Sotuv narxi, so'mda", example = "180000")
        Long price,

        @Schema(description = "Chegirmadan oldingi eski narx (agar bo'lsa)", example = "210000")
        Long oldPrice,

        @Schema(description = "Asosiy rasm URL manzili")
        String imageUrl,

        @Schema(description = "Vazn yoki o'lchami", example = "1.2 kg")
        String weightLabel,

        @Schema(description = "Qisqa tavsifi")
        String description,

        @Schema(description = "AI nima uchun aynan shu tortni tanlagani sababi", example = "Shokoladli va bayramona")
        String matchReason
) {
}
