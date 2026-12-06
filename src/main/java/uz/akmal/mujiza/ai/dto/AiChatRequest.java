package uz.akmal.mujiza.ai.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Mijoz AI'ga yuborgan xabar va suhbat tarixi.
 */
@Schema(description = "Mijozning AI chat so'rovi")
public record AiChatRequest(
        @Schema(description = "Mijozning joriy xabari", example = "Onamga 50 yoshga mevali tort kerak")
        @NotBlank(message = "Xabar bo'sh bo'lmasligi kerak")
        @Size(max = 1000, message = "Xabar 1000 belgidan oshmasligi kerak")
        String message,

        @Schema(description = "Oldingi suhbat tarixi (oxirgi 6 tagacha xabar)")
        List<AiChatMessage> history
) {
}
