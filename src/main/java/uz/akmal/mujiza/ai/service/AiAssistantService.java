package uz.akmal.mujiza.ai.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import uz.akmal.mujiza.ai.config.AiProperties;
import uz.akmal.mujiza.ai.dto.AiCakeRecommendation;
import uz.akmal.mujiza.ai.dto.AiChatMessage;
import uz.akmal.mujiza.ai.dto.AiChatRequest;
import uz.akmal.mujiza.ai.dto.AiChatResponse;
import uz.akmal.mujiza.catalog.entity.Product;
import uz.akmal.mujiza.catalog.repository.ProductRepository;
import uz.akmal.mujiza.shop.entity.Branch;
import uz.akmal.mujiza.shop.repository.BranchRepository;
import uz.akmal.mujiza.shop.repository.ShopSettingsRepository;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Google Gemini AI orqali mijozlarga tortlarni tavsiya qilish
 * va savollariga javob beruvchi aqlli maslahatchi servisi.
 */
@Slf4j
@Service
public class AiAssistantService {

    private final ProductRepository productRepository;
    private final ShopSettingsRepository shopSettingsRepository;
    private final BranchRepository branchRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private final boolean enabled;
    private final String apiKey;
    private final String model;
    private final List<String> fallbackModels;
    private final String baseUrl;
    private final RestClient restClient;

    @Autowired
    public AiAssistantService(
            ProductRepository productRepository,
            ShopSettingsRepository shopSettingsRepository,
            BranchRepository branchRepository,
            AiProperties aiProperties) {
        this(
                productRepository,
                shopSettingsRepository,
                branchRepository,
                aiProperties.isEnabled(),
                aiProperties.getGemini().getApiKey(),
                aiProperties.getGemini().getModel(),
                aiProperties.getGemini().getFallbackModels(),
                aiProperties.getGemini().getBaseUrl(),
                aiProperties.getGemini().getTimeoutSeconds()
        );
    }

    public AiAssistantService(
            ProductRepository productRepository,
            ShopSettingsRepository shopSettingsRepository,
            BranchRepository branchRepository,
            boolean enabled,
            String apiKey,
            String model,
            String baseUrl,
            int timeoutSeconds) {
        this(
                productRepository,
                shopSettingsRepository,
                branchRepository,
                enabled,
                apiKey,
                model,
                List.of(),
                baseUrl,
                timeoutSeconds
        );
    }

    public AiAssistantService(
            ProductRepository productRepository,
            ShopSettingsRepository shopSettingsRepository,
            BranchRepository branchRepository,
            boolean enabled,
            String apiKey,
            String model,
            List<String> fallbackModels,
            String baseUrl,
            int timeoutSeconds) {

        this.productRepository = productRepository;
        this.shopSettingsRepository = shopSettingsRepository;
        this.branchRepository = branchRepository;

        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.model = model != null && !model.isBlank() ? model.trim() : "gemini-3-flash-preview";
        this.fallbackModels = fallbackModels != null
                ? fallbackModels.stream()
                        .filter(m -> m != null && !m.isBlank())
                        .map(String::trim)
                        .toList()
                : List.of();
        this.baseUrl = baseUrl != null && !baseUrl.isBlank()
                ? baseUrl.trim()
                : "https://generativelanguage.googleapis.com/v1beta";
        this.enabled = enabled && !this.apiKey.isBlank();

        if (this.enabled) {
            int safeTimeout = timeoutSeconds > 0 ? timeoutSeconds : 15;
            HttpClient httpClient = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(5))
                    .build();
            JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
            requestFactory.setReadTimeout(Duration.ofSeconds(safeTimeout));

            this.restClient = RestClient.builder()
                    .baseUrl(this.baseUrl)
                    .requestFactory(requestFactory)
                    .build();
            log.info("Gemini AI Maslahatchi faollashtirildi (model: {})", this.model);
        } else {
            this.restClient = null;
            log.warn("Gemini AI o'chirilgan yoki GEMINI_API_KEY kiritilmagan. Standart javoblar rejimida ishlaydi.");
        }
    }

    public AiChatResponse chat(AiChatRequest request) {
        return chat(request, "uz");
    }

    /**
     * Mijoz xabarini qabul qiladi, do'kon kontekstini yuklaydi,
     * Gemini AI'dan javob oladi va mos tortlar ro'yxatini qaytaradi.
     */
    public AiChatResponse chat(AiChatRequest request, String lang) {
        boolean isRu = lang != null && lang.toLowerCase(Locale.ROOT).startsWith("ru");
        List<Product> availableProducts = productRepository.findByIsDeletedFalseAndIsAvailableTrue();

        if (!enabled || restClient == null) {
            return buildFallbackResponse(request.message(), availableProducts, isRu);
        }

        String systemInstruction = buildSystemPrompt(availableProducts, isRu);
        Map<String, Object> geminiPayload = buildGeminiPayload(systemInstruction, request);

        // Bir nechta model zaxirasi: asosiy model band/503 bo'lsa avtomatik zaxira modelga o'tadi
        LinkedHashSet<String> candidateModels = new LinkedHashSet<>();
        candidateModels.add(this.model);
        candidateModels.addAll(this.fallbackModels);

        for (String targetModel : candidateModels) {
            try {
                String responseBody = restClient.post()
                        .uri(uriBuilder -> uriBuilder
                                .path("/models/" + targetModel + ":generateContent")
                                .queryParam("key", this.apiKey)
                                .build())
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(geminiPayload)
                        .retrieve()
                        .body(String.class);

                AiChatResponse parsed = parseGeminiResponse(responseBody, availableProducts, isRu);
                if (parsed != null) {
                    return parsed;
                }
            } catch (Exception e) {
                log.warn("Gemini AI modeli ({}) xato berdi: {}", targetModel, e.getMessage());
            }
        }

        log.error("Barcha Gemini modellari javob bermadi, mahalliy zaxira javobga o'tildi.");
        return buildFallbackResponse(request.message(), availableProducts, isRu);
    }

    /**
     * AI uchun do'kon ma'lumotlari, filiallar, qoidalar va tortlar tavsifini o'z ichiga olgan tizim ko'rsatmasi.
     */
    private String buildSystemPrompt(List<Product> products, boolean isRu) {
        StringBuilder sb = new StringBuilder();
        sb.append("Sen Qarshi shahridagi 'Mo‘jiza 777' premium qandolatchilik do'konining samimiy, xushmuomala va zukko maslahatchisisan.\n");
        sb.append("Vazifang: Mijoz bilan tabiiy, jonli muloqot qilish va agar u tort/shirinlik so'rasa, quyidagi do'kon katalogidan eng mos 1 tadan 4 tagacha tortni tanlab berish.\n\n");

        shopSettingsRepository.findById(1L).ifPresent(s -> {
            sb.append("DO'KON MA'LUMOTLARI:\n");
            sb.append("- Ish vaqti: ").append(s.getOpenTime()).append(" dan ").append(s.getCloseTime()).append(" gacha\n");
            sb.append("- Telefon: ").append(s.getPhone()).append("\n");
            sb.append("- Yetkazib berish narxi: ").append(s.getDeliveryFee()).append(" so'm (agar xarid ").append(s.getFreeDeliveryFrom()).append(" so'mdan oshsa — yetkazib berish BEPUL)\n");
            sb.append("- Minimal buyurtma summasi: ").append(s.getMinOrderAmount()).append(" so'm\n\n");
        });

        List<Branch> branches = branchRepository.findAll();
        if (!branches.isEmpty()) {
            sb.append("FILIALLAR:\n");
            for (Branch b : branches) {
                if (Boolean.TRUE.equals(b.getIsActive()) && !Boolean.TRUE.equals(b.getIsDeleted())) {
                    sb.append("- ").append(b.getNameUz()).append(": ").append(b.getAddressUz()).append(" (Ish vaqti: ").append(b.getWorkHours()).append(")\n");
                }
            }
            sb.append("\n");
        }

        sb.append("DO'KONDAGI MAVJUD TORTLAR VA SHIRINLIKLAR RO'YXATI (Faqat shular orasidan tavsiya qil):\n");
        for (Product p : products) {
            String prodName = isRu && p.getNameRu() != null && !p.getNameRu().isBlank() ? p.getNameRu() : p.getNameUz();
            String prodDesc = isRu && p.getDescriptionRu() != null && !p.getDescriptionRu().isBlank()
                    ? p.getDescriptionRu()
                    : (p.getDescriptionUz() != null ? p.getDescriptionUz() : "Mazali va yangi");
            sb.append(String.format("[ID: %d] \"%s\" | Narxi: %d so'm | Vazni: %s | Tavsifi: %s\n",
                    p.getId(),
                    prodName,
                    p.getPrice(),
                    p.getWeightLabel() != null ? p.getWeightLabel() : "1 dona",
                    prodDesc));
        }

        sb.append("\nMUHIM QOIDALAR:\n");
        if (isRu) {
            sb.append("1. Отвечай ТОЛЬКО на русском языке, очень тепло, вежливо и естественно.\n");
        } else {
            sb.append("1. Faqat va faqat o'zbek tilida (lotin yozuvida), samimiy, xushmuomala va jonli ohangda javob ber.\n");
        }
        sb.append("2. Ro'yxatda yo'q tortlarni to'qib chiqarma, faqat yuqoridagi ID lardan foydalan.\n");
        sb.append("3. Agar mijoz shunchaki salomlashsa, hol-ahvol so'rasa (masalan: 'salom', 'qalesan', 'nima gaplar'), hazil qilsa yoki umumiy savol bersa — mijoz gapiga mos samimiy javob ber va 'recommendedProductIds' massivini BO'SH [] qoldir! Tort so'ramaguncha majburan tort tiqishtirma.\n");
        sb.append("4. Agar mijoz tort, shirinlik, narx, ta'm yoki bayram uchun tavsiya so'rasa, mos tortlarning ID raqamlarini 'recommendedProductIds' massiviga kirit va nega mosligini qisqa izohla.\n");
        sb.append("5. Javobingni STRICT JSON formatida qaytar:\n");
        sb.append("{\n");
        sb.append("  \"reply\": \"Mijozga yo'llangan jonli javob matni\",\n");
        sb.append("  \"recommendedProductIds\": [],\n");
        sb.append("  \"reasons\": {\n");
        sb.append("    \"101\": \"Tavsiya sababi qisqacha\"\n");
        sb.append("  }\n");
        sb.append("}\n");

        return sb.toString();
    }

    /**
     * Gemini API formati uchun so'rov tanasini shakllantirish.
     */
    private Map<String, Object> buildGeminiPayload(String systemInstruction, AiChatRequest request) {
        List<Map<String, Object>> contents = new ArrayList<>();
        String currentMessage = request.message() != null ? request.message().trim() : "";

        if (request.history() != null) {
            List<AiChatMessage> history = request.history();
            for (int i = 0; i < history.size(); i++) {
                AiChatMessage msg = history.get(i);
                if (msg.content() == null || msg.content().isBlank()) continue;

                String text = msg.content().trim();
                boolean isModel = "model".equalsIgnoreCase(msg.role()) || "assistant".equalsIgnoreCase(msg.role());

                // Gemini suhbatini sintetik salomlashish xabaridan emas, birinchi foydalanuvchi xabaridan boshlaymiz
                if (contents.isEmpty() && isModel) {
                    continue;
                }
                // Oxirgi tarix xabari joriy request.message() bilan bir xil bo'lsa ikki marta qo'shmaymiz
                if (i == history.size() - 1 && !isModel && text.equals(currentMessage)) {
                    continue;
                }

                contents.add(Map.of(
                        "role", isModel ? "model" : "user",
                        "parts", List.of(Map.of("text", text))
                ));
            }
        }

        if (!currentMessage.isBlank()) {
            contents.add(Map.of(
                    "role", "user",
                    "parts", List.of(Map.of("text", currentMessage))
            ));
        }

        Map<String, Object> payload = new HashMap<>();
        payload.put("systemInstruction", Map.of(
                "parts", List.of(Map.of("text", systemInstruction))
        ));
        payload.put("contents", contents);
        payload.put("generationConfig", Map.of(
                "response_mime_type", "application/json",
                "temperature", 0.7
        ));

        return payload;
    }

    /**
     * Gemini qaytargan JSON matnini o'qib, AiChatResponse obyektiga aylantirish.
     */
    private AiChatResponse parseGeminiResponse(String responseBody, List<Product> availableProducts, boolean isRu) {
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
            if (textNode.isMissingNode() || textNode.asText().isBlank()) {
                return null;
            }

            String jsonText = stripMarkdownFences(textNode.asText());
            JsonNode parsedJson = objectMapper.readTree(jsonText);

            String defaultReply = isRu
                    ? "С радостью помогу подобрать идеальный десерт!"
                    : "Sizga bajonidil yordam beraman!";
            String reply = parsedJson.path("reply").asText(defaultReply);
            JsonNode idsNode = parsedJson.path("recommendedProductIds");
            JsonNode reasonsNode = parsedJson.path("reasons");

            Map<Long, Product> productMap = availableProducts.stream()
                    .collect(Collectors.toMap(Product::getId, p -> p, (a, b) -> a));

            List<AiCakeRecommendation> recommendations = new ArrayList<>();
            if (idsNode.isArray()) {
                for (JsonNode idNode : idsNode) {
                    Long id = idNode.asLong();
                    Product product = productMap.get(id);
                    if (product != null) {
                        String matchReason = reasonsNode.path(String.valueOf(id)).asText(
                                isRu ? "Отлично подходит под ваш вкус" : "Sizning ta'mingizga juda mos"
                        );
                        String prodName = isRu && product.getNameRu() != null && !product.getNameRu().isBlank()
                                ? product.getNameRu() : product.getNameUz();
                        String prodDesc = isRu && product.getDescriptionRu() != null && !product.getDescriptionRu().isBlank()
                                ? product.getDescriptionRu() : product.getDescriptionUz();
                        recommendations.add(new AiCakeRecommendation(
                                product.getId(),
                                prodName,
                                product.getSlug(),
                                product.getPrice(),
                                product.getOldPrice(),
                                product.getImageUrl(),
                                product.getWeightLabel(),
                                prodDesc,
                                matchReason
                        ));
                    }
                }
            }

            return new AiChatResponse(reply, recommendations);
        } catch (Exception e) {
            log.warn("Gemini javobini JSON sifatida tahlil qilishda xatolik: {}", e.getMessage());
            return null;
        }
    }

    private String stripMarkdownFences(String raw) {
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }

    /**
     * Tizimda nosozlik yoki internet uzilishi bo'lganda beriladigan aqlli zaxira javob.
     */
    private AiChatResponse buildFallbackResponse(String userMessage, List<Product> availableProducts, boolean isRu) {
        String msg = userMessage != null ? userMessage.trim().toLowerCase(Locale.ROOT) : "";

        // Agar mijoz shunchaki salomlashsa yoki ahvol so'rasa (tort so'ramasa)
        boolean isCasualGreeting = !msg.isBlank()
                && !containsAny(msg, "tort", "shirin", "shokolad", "meva", "bento", "narx", "qancha", "bormi", "kerak", "tug'ilgan", "to'y", "krem", "piroj", "rulet", "bayram", "торт", "слад", "шоколад", "фрукт", "бенто", "цена", "сколько")
                && containsAny(msg, "salom", "assalom", "qale", "qalay", "yaxshi", "nima gap", "jigar", "rahmat", "privet", "привет", "здравств", "как дела", "спасибо");

        if (isCasualGreeting) {
            String greetingReply = isRu
                    ? "Здравствуйте! Всё отлично, спасибо! Я с радостью помогу вам подобрать вкусный торт или сладости в «Mo‘jiza 777». Какой вкус или повод вас интересует?"
                    : "Assalomu alaykum! Hammasi zo‘r, rahmat! Sizga «Mo‘jiza 777» do‘konimizdan qanday ta’m yoki marosim uchun shirinlik tanlab berishimni xohlaysiz?";
            return new AiChatResponse(greetingReply, Collections.emptyList());
        }

        String reply = isRu
                ? "Здравствуйте! В кондитерской «Mo‘jiza 777» каждый день готовятся свежие торты из натуральных ингредиентов. Вот наши самые популярные варианты:"
                : "Assalomu alaykum! 'Mo‘jiza 777' qandolatchilik do'konimizga xush kelibsiz! Do'konimizda har kuni eng sara tabiiy mahsulotlardan yangi tort va pishiriqlar tayyorlanadi. Quyida eng mashhur shirinliklarimizni sizga taqdim etamiz:";

        List<Product> topCakes = availableProducts.stream()
                .filter(p -> Boolean.TRUE.equals(p.getIsPopular()) || Boolean.TRUE.equals(p.getIsNew()))
                .limit(3)
                .toList();

        if (topCakes.isEmpty()) {
            topCakes = availableProducts.stream().limit(3).toList();
        }

        List<AiCakeRecommendation> recommendations = topCakes.stream()
                .map(p -> new AiCakeRecommendation(
                        p.getId(),
                        isRu && p.getNameRu() != null && !p.getNameRu().isBlank() ? p.getNameRu() : p.getNameUz(),
                        p.getSlug(),
                        p.getPrice(),
                        p.getOldPrice(),
                        p.getImageUrl(),
                        p.getWeightLabel(),
                        isRu && p.getDescriptionRu() != null && !p.getDescriptionRu().isBlank() ? p.getDescriptionRu() : p.getDescriptionUz(),
                        isRu ? "Самый популярный десерт" : "Eng ko'p xarid qilinadigan shirinlik"
                ))
                .toList();

        return new AiChatResponse(reply, recommendations);
    }

    private boolean containsAny(String haystack, String... needles) {
        for (String needle : needles) {
            if (haystack.contains(needle)) return true;
        }
        return false;
    }
}
