package uz.akmal.mujiza.order.dto;

import uz.akmal.mujiza.order.enums.PaymentMethod;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Kassada urilgan bitta sotuv (chek) ma'lumotlari.
 */
public record PosSaleResponse(
        Long id,
        String orderNumber,
        PaymentMethod paymentMethod,
        String customerName,
        String customerPhone,
        String branchName,
        Long itemsTotal,
        Long discountAmount,
        Long totalAmount,
        String cashierUsername,
        String comment,
        List<OrderItemResponse> items,
        LocalDateTime createdAt
) {
}
