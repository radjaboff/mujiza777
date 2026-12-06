package uz.akmal.mujiza.order.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import uz.akmal.mujiza.catalog.dto.ProductResponse;
import uz.akmal.mujiza.order.dto.PosReportResponse;
import uz.akmal.mujiza.order.dto.PosSaleCreateRequest;
import uz.akmal.mujiza.order.dto.PosSaleResponse;
import uz.akmal.mujiza.order.dto.PosSummaryResponse;
import uz.akmal.mujiza.order.service.PosService;

import java.time.LocalDate;
import java.util.List;

/**
 * Do'kon kassasi (POS) endpoint'lari. ADMIN va CASHIER (kassir) rollari ishlatadi.
 */
@RestController
@RequestMapping("/api/admin/pos")
@PreAuthorize("hasAnyRole('ADMIN', 'CASHIER')")
@Tag(name = "Do'kon kassasi (POS)")
@RequiredArgsConstructor
public class AdminPosController {

    private final PosService posService;

    /**
     * Kassa vitrinasi uchun barcha o'chirilmagan mahsulotlar (saytdagi + faqat kassa uchun).
     */
    @GetMapping("/products")
    @Operation(summary = "Kassa uchun mahsulotlar ro'yxati")
    public List<ProductResponse> getProducts() {
        return posService.getAllProductsForPos();
    }

    /**
     * Kunlik kassa tushumi (naqd / karta) va oxirgi cheklar (faqat ADMIN).
     */
    @GetMapping("/summary")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Kunlik kassa hisoboti")
    public PosSummaryResponse getSummary(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return posService.getSummary(date);
    }

    /**
     * Alohida "Kassa hisoboti" paneli uchun to'liq POS hisobot (faqat ADMIN).
     */
    @GetMapping("/report")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Kassa hisoboti va cheklar jurnali (faqat ADMIN)")
    public PosReportResponse getReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return posService.getReport(from, to);
    }

    /**
     * Yangi tezkor sotuvni qayd etadi.
     */
    @PostMapping("/sales")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Kassada sotuv urish")
    public PosSaleResponse createSale(@Valid @RequestBody PosSaleCreateRequest request,
                                      Authentication authentication) {
        return posService.createSale(request, authentication.getName());
    }
}
