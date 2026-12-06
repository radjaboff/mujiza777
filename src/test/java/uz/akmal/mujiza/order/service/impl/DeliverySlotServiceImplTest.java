package uz.akmal.mujiza.order.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import uz.akmal.mujiza.order.repository.CustomerOrderRepository;
import uz.akmal.mujiza.order.repository.DeliverySlotRepository;
import uz.akmal.mujiza.shop.entity.ShopSettings;
import uz.akmal.mujiza.shop.repository.ShopSettingsRepository;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

/**
 * {@link DeliverySlotServiceImpl} tayyorlanish vaqti va ish soatlari hisobi testlari.
 */
@ExtendWith(MockitoExtension.class)
class DeliverySlotServiceImplTest {

    @Mock
    private DeliverySlotRepository slotRepository;

    @Mock
    private CustomerOrderRepository orderRepository;

    @Mock
    private ShopSettingsRepository shopSettingsRepository;

    @InjectMocks
    private DeliverySlotServiceImpl service;

    private static final LocalTime OPEN = LocalTime.of(9, 0);
    private static final LocalTime CLOSE = LocalTime.of(22, 0);

    @Test
    @DisplayName("Do'konda tayyor mahsulot (prepMinutes = 0) kutish vaqti va bufer qo'shmaydi")
    void readyProductHasZeroPrepWait() {
        LocalDateTime now = LocalDateTime.of(2026, 12, 3, 12, 0);

        LocalDateTime result = DeliverySlotServiceImpl.calculateEarliestReadyAt(now, 0, OPEN, CLOSE);

        assertThat(result).isEqualTo(now);
    }

    @Test
    @DisplayName("Tushlikda (12:00) 6 soatlik tort 18:30 da tayyor bo'ladi (17:00 oynasiga ulgurmaydi)")
    void middayOrderBlocksEarlierSameDaySlot() {
        LocalDateTime now = LocalDateTime.of(2026, 12, 3, 12, 0);

        // 360 daqiqa tayyorlash + 30 daqiqa qadoqlash/yetkazish buferi
        LocalDateTime result = DeliverySlotServiceImpl.calculateEarliestReadyAt(now, 360, OPEN, CLOSE);

        assertThat(result).isEqualTo(LocalDateTime.of(2026, 12, 3, 18, 30));
    }

    @Test
    @DisplayName("Kechki 20:00 da tushgan 6 soatlik zakaz tunni o'tkazib ertasi 13:30 da tayyor bo'ladi")
    void eveningOrderRollsOverToNextWorkingMorning() {
        LocalDateTime now = LocalDateTime.of(2026, 12, 3, 20, 0);

        // 20:00->22:00 (120 daqiqa) + ertasi 09:00->13:00 (240 daqiqa) + 30 daqiqa bufer = 13:30
        LocalDateTime result = DeliverySlotServiceImpl.calculateEarliestReadyAt(now, 360, OPEN, CLOSE);

        assertThat(result).isEqualTo(LocalDateTime.of(2026, 12, 4, 13, 30));
    }

    @Test
    @DisplayName("Do'kon ochilishidan oldin (07:30) tushgan 2 soatlik zakaz 09:00 dan hisoblanadi")
    void preOpeningOrderStartsAtShopOpenTime() {
        LocalDateTime now = LocalDateTime.of(2026, 12, 3, 7, 30);

        LocalDateTime result = DeliverySlotServiceImpl.calculateEarliestReadyAt(now, 120, OPEN, CLOSE);

        assertThat(result).isEqualTo(LocalDateTime.of(2026, 12, 3, 11, 30));
    }

    @Test
    @DisplayName("ShopSettings bazadan o'qilganda ish soati uning qiymatini ishlatadi")
    void usesShopSettingsHoursWhenPresent() {
        ShopSettings settings = new ShopSettings();
        settings.setOpenTime(LocalTime.of(10, 0));
        settings.setCloseTime(LocalTime.of(20, 0));
        when(shopSettingsRepository.findById(ShopSettings.SINGLE_ID)).thenReturn(Optional.of(settings));

        LocalDateTime result = service.calculateEarliestReadyAt(LocalDateTime.of(2026, 12, 3, 19, 0), 120);

        // 19:00->20:00 (60 daq) + ertasi 10:00->11:00 (60 daq) + 30 daq bufer = 11:30
        assertThat(result).isEqualTo(LocalDateTime.of(2026, 12, 4, 11, 30));
    }
}
