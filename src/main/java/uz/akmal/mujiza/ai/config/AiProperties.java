package uz.akmal.mujiza.ai.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Google Gemini AI sozlamalari {@code application.properties} ({@code app.ai.*}) dan o'qiladi.
 */
@Data
@Component
@ConfigurationProperties(prefix = "app.ai")
public class AiProperties {

    private boolean enabled = true;
    private Gemini gemini = new Gemini();

    @Data
    public static class Gemini {
        private String apiKey = "";
        private String model = "gemini-3-flash-preview";
        private List<String> fallbackModels = new ArrayList<>();
        private String baseUrl = "https://generativelanguage.googleapis.com/v1beta";
        private int timeoutSeconds = 15;
    }
}
