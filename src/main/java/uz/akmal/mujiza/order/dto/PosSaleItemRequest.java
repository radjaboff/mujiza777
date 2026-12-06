package uz.akmal.mujiza.order.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import uz.akmal.mujiza.catalog.enums.UnitType;

import java.math.BigDecimal;

/**
 * Kassada sotilayotgan bitta mahsulot qatori: katalog mahsuloti yoki erkin narxli (bazada yo'q) tovar.
 */
public record PosSaleItemRequest(
        Long productId,

        @Size(max = 200, message = "Mahsulot nomi 200 belgidan oshmasligi kerak")
        String customName,

        @Positive(message = "Narx noldan katta bo'lishi kerak")
        @Max(value = 1_000_000_000L, message = "Narx 1 milliard so'mdan oshmasligi kerak")
        Long unitPrice,

        UnitType unitType,

        @NotNull(message = "Miqdor kiritilishi kerak")
        @DecimalMin(value = "0.001", message = "Miqdor noldan katta bo'lishi kerak")
        @DecimalMax(value = "100", message = "Miqdor 100 dan oshmasligi kerak")
        BigDecimal quantity
) {
}
