package uz.akmal.mujiza.order.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Kunlik kassa (smena) jamlanmasi va oxirgi sotuv cheklari.
 */
public record PosSummaryResponse(
        LocalDate date,
        long posCount,
        long posTotalAmount,
        long posCashAmount,
        long posCardAmount,
        long onlineCompletedAmount,
        long combinedTotalAmount,
        List<PosSaleResponse> recentSales
) {
}
