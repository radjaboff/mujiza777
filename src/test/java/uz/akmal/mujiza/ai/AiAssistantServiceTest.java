package uz.akmal.mujiza.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import uz.akmal.mujiza.ai.dto.AiChatRequest;
import uz.akmal.mujiza.ai.dto.AiChatResponse;
import uz.akmal.mujiza.ai.service.AiAssistantService;
import uz.akmal.mujiza.catalog.entity.Product;
import uz.akmal.mujiza.catalog.repository.ProductRepository;
import uz.akmal.mujiza.shop.repository.BranchRepository;
import uz.akmal.mujiza.shop.repository.ShopSettingsRepository;

import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AiAssistantServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private ShopSettingsRepository shopSettingsRepository;

    @Mock
    private BranchRepository branchRepository;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private AiAssistantService aiAssistantService;

    private Product sampleProduct;

    @BeforeEach
    void setUp() {
        aiAssistantService = new AiAssistantService(
                productRepository,
                shopSettingsRepository,
                branchRepository,
                false, // disabled to test graceful fallback
                "",
                "gemini-3.5-flash",
                "https://generativelanguage.googleapis.com/v1beta",
                15
        );

        sampleProduct = new Product();
        sampleProduct.setId(10L);
        sampleProduct.setNameUz("Shokoladli Fantaziya");
        sampleProduct.setSlug("shokoladli-fantaziya");
        sampleProduct.setPrice(180000L);
        sampleProduct.setDescriptionUz("Haqiqiy Belgiya shokoladli premium tort");
        sampleProduct.setImageUrl("/uploads/products/shoko.jpg");
    }

    @Test
    @DisplayName("Fallback returns polite response and available cakes when AI is disabled")
    void shouldReturnFallbackWhenAiDisabled() {
        when(productRepository.findByIsDeletedFalseAndIsAvailableTrue())
                .thenReturn(List.of(sampleProduct));

        AiChatRequest request = new AiChatRequest("Shokoladli tort bormi?", Collections.emptyList());

        AiChatResponse response = aiAssistantService.chat(request);

        assertThat(response).isNotNull();
        assertThat(response.replyText()).isNotEmpty();
        assertThat(response.recommendedCakes()).hasSize(1);
        assertThat(response.recommendedCakes().get(0).id()).isEqualTo(10L);
        assertThat(response.recommendedCakes().get(0).name()).isEqualTo("Shokoladli Fantaziya");
    }

    @Test
    @DisplayName("Blank message returns default prompt response")
    void shouldHandleBlankMessage() {
        when(productRepository.findByIsDeletedFalseAndIsAvailableTrue())
                .thenReturn(List.of(sampleProduct));

        AiChatRequest request = new AiChatRequest("   ", Collections.emptyList());

        AiChatResponse response = aiAssistantService.chat(request);

        assertThat(response).isNotNull();
        assertThat(response.replyText()).contains("Mo‘jiza 777");
        assertThat(response.recommendedCakes()).hasSize(1);
    }

    @Test
    @DisplayName("Casual greeting returns conversational reply without forcing cake cards")
    void shouldHandleCasualGreetingWithoutForcingCakes() {
        when(productRepository.findByIsDeletedFalseAndIsAvailableTrue())
                .thenReturn(List.of(sampleProduct));

        AiChatRequest request = new AiChatRequest("Jigar qalesan nima gaplar", Collections.emptyList());

        AiChatResponse response = aiAssistantService.chat(request);

        assertThat(response).isNotNull();
        assertThat(response.replyText()).contains("Mo‘jiza 777");
        assertThat(response.recommendedCakes()).isEmpty();
    }
}
