package uz.akmal.mujiza.ai.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import uz.akmal.mujiza.ai.dto.AiChatRequest;
import uz.akmal.mujiza.ai.dto.AiChatResponse;
import uz.akmal.mujiza.ai.service.AiAssistantService;
import uz.akmal.mujiza.common.RateLimiter;

import java.time.Duration;

/**
 * Mijozlar uchun sun'iy intellekt (Gemini AI) yordamida tort tanlash
 * va do'kon savollariga javob berish kontrolleri.
 */
@Tag(name = "AI Maslahatchi", description = "Google Gemini AI orqali aqlli tort tavsiya qilish")
@RestController
@RequestMapping("/api/public/ai")
@RequiredArgsConstructor
public class PublicAiController {

    private final AiAssistantService aiAssistantService;
    private final RateLimiter rateLimiter;

    /**
     * Mijoz xabarini qabul qiladi va AI orqali mos tortlar tavsiyasini qaytaradi.
     * Manzil: POST /api/public/ai/chat
     *
     * @param request mijoz xabari va suhbat tarixi
     * @param http    IP manzilni aniqlash uchun
     * @return AI javob matni va tavsiya etilgan tortlar kartochkalari
     */
    @PostMapping("/chat")
    @Operation(summary = "AI orqali tort tavsiya olish va savollarga javob olish")
    public AiChatResponse chat(@Valid @RequestBody AiChatRequest request, HttpServletRequest http) {
        // Bitta IP dan daqiqasiga ko'pi bilan 20 ta so'rov qabul qilinadi (spam himoyasi)
        rateLimiter.acquireOrThrow("ai-chat-ip:" + http.getRemoteAddr(), 20, Duration.ofMinutes(1));
        String acceptLang = http.getHeader("Accept-Language");
        return aiAssistantService.chat(request, acceptLang);
    }
}
