package uz.akmal.mujiza.order.service;

import uz.akmal.mujiza.catalog.dto.ProductResponse;
import uz.akmal.mujiza.order.dto.PosReportResponse;
import uz.akmal.mujiza.order.dto.PosSaleCreateRequest;
import uz.akmal.mujiza.order.dto.PosSaleResponse;
import uz.akmal.mujiza.order.dto.PosSummaryResponse;

import java.time.LocalDate;
import java.util.List;

/**
 * Do'kon kassasi (POS) bilan ishlash biznes qoidalari.
 */
public interface PosService {

    /**
     * Kassa oynasi uchun barcha o'chirilmagan mahsulotlarni (saytdagi + faqat kassa uchun) qaytaradi.
     */
    List<ProductResponse> getAllProductsForPos();

    /**
     * Kassada yangi tezkor sotuv yaratadi (darhol COMPLETED holatida).
     */
    PosSaleResponse createSale(PosSaleCreateRequest request, String cashierUsername);

    /**
     * Berilgan kun (standart bugun) uchun kassa tushumi, naqd/karta taqsimoti va cheklar ro'yxatini qaytaradi.
     */
    PosSummaryResponse getSummary(LocalDate date);

    /**
     * Admin paneldagi alohida "Kassa hisoboti" uchun berilgan sana oralig'idagi faqat POS sotuvlar hisobotini qaytaradi.
     */
    PosReportResponse getReport(LocalDate from, LocalDate to);
}
