package uz.akmal.mujiza.catalog.dto;

import java.util.List;

/**
 * Excel orqali mahsulotlar yuklash (import) natijasi.
 *
 * @param createdCount muvaffaqiyatli qo'shilgan mahsulotlar soni
 * @param skippedCount xatolik yoki bo'sh qator sabab o'tkazib yuborilgan qatorlar soni
 * @param errors       qator raqami bilan xato tavsiflari
 */
public record ProductImportResponse(
        int createdCount,
        int skippedCount,
        List<String> errors
) {
}
