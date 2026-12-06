package uz.akmal.mujiza.order.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Admin uchun do'kon kassasi (POS) hisoboti — faqat kassada urilgan savdolar bo'yicha to'liq jamlanma.
 */
public record PosReportResponse(
        LocalDate from,
        LocalDate to,
        long posCount,
        long posTotalAmount,
        long posCashAmount,
        long posCardAmount,
        long posDiscountTotal,
        long averageCheck,
        List<CashierBreakdown> cashiers,
        List<BranchBreakdown> branches,
        List<PosSaleResponse> sales
) {
    public record CashierBreakdown(
            String cashierUsername,
            long count,
            long cashAmount,
            long cardAmount,
            long totalAmount
    ) {
    }

    public record BranchBreakdown(
            String branchName,
            long count,
            long cashAmount,
            long cardAmount,
            long totalAmount
    ) {
    }
}
