package uz.akmal.mujiza.order.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import uz.akmal.mujiza.order.enums.PaymentMethod;

import java.util.List;

/**
 * Do'kon kassasida (POS) tezkor sotuv yaratish so'rovi.
 */
public record PosSaleCreateRequest(
        Long branchId,

        @NotNull(message = "To'lov usuli tanlanishi kerak")
        PaymentMethod paymentMethod,

        @Size(max = 100, message = "Mijoz ismi 100 belgidan oshmasligi kerak")
        String customerName,

        @Size(max = 20, message = "Telefon raqami 20 belgidan oshmasligi kerak")
        String customerPhone,

        @PositiveOrZero(message = "Chegirma manfiy bo'lishi mumkin emas")
        Long discountAmount,

        @Size(max = 500, message = "Izoh 500 belgidan oshmasligi kerak")
        String comment,

        @NotEmpty(message = "Kamida bitta mahsulot qo'shing")
        @Size(max = 50, message = "Bir chekda 50 tadan ortiq qator bo'lmasligi kerak")
        @Valid
        List<PosSaleItemRequest> items
) {
}
