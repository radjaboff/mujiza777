package uz.akmal.mujiza.ai.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;

/**
 * Suhbat tarixidagi bitta xabar (mijoz yoki AI javobi).
 */
@Schema(description = "Suhbat tarixidagi bitta xabar")
public record AiChatMessage(
        @Schema(description = "Xabar egasi: user yoki model", example = "user")
        @NotBlank
        String role,

        @Schema(description = "Xabar matni", example = "Qanday tortlarni tavsiya qilasiz?")
        @NotBlank
        String content
) {
}
