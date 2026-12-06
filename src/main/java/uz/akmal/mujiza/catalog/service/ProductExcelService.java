package uz.akmal.mujiza.catalog.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import uz.akmal.mujiza.audit.service.AuditService;
import uz.akmal.mujiza.catalog.dto.ProductImportResponse;
import uz.akmal.mujiza.catalog.entity.Category;
import uz.akmal.mujiza.catalog.entity.Product;
import uz.akmal.mujiza.catalog.enums.UnitType;
import uz.akmal.mujiza.catalog.repository.CategoryRepository;
import uz.akmal.mujiza.catalog.repository.ProductRepository;
import uz.akmal.mujiza.common.SlugUtil;
import uz.akmal.mujiza.common.exception.BusinessException;
import uz.akmal.mujiza.config.CacheConfig;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.util.*;

/**
 * Excel (.xlsx) fayldan mahsulotlarni ommaviy yuklash va namuna shablon yaratish xizmati.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ProductExcelService {

    private static final int MAX_ROWS = 1000;
    private static final long MAX_FILE_BYTES = 5L * 1024 * 1024;
    private static final String DEFAULT_SLUG = "mahsulot";
    private static final int MAX_SLUG_BASE_LENGTH = 200;

    private static final String[] TEMPLATE_HEADERS = {
            "Nomi (UZ)*",
            "Nomi (RU)",
            "Toifa (slug yoki nom)*",
            "Narx (so'm)*",
            "Birlik (PIECE/KG)",
            "Faqat kassa (ha/yoq)",
            "Tayyorlanish daqiqa"
    };

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final AuditService auditService;

    /**
     * Namuna .xlsx shablon yaratadi (ustunlar va 2 ta misol qator bilan).
     */
    @Transactional(readOnly = true)
    public byte[] generateImportTemplate() {
        List<Category> categories = categoryRepository.findAllByIsDeletedFalseOrderBySortOrderAsc();
        String sampleCategory = categories.isEmpty() ? "tortlar" : categories.get(0).getSlug();

        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Mahsulotlar");

            Font bold = workbook.createFont();
            bold.setBold(true);
            CellStyle headerStyle = workbook.createCellStyle();
            headerStyle.setFont(bold);
            headerStyle.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);

            Row header = sheet.createRow(0);
            int[] widths = {28, 28, 24, 16, 18, 22, 20};
            for (int i = 0; i < TEMPLATE_HEADERS.length; i++) {
                Cell cell = header.createCell(i);
                cell.setCellValue(TEMPLATE_HEADERS[i]);
                cell.setCellStyle(headerStyle);
                sheet.setColumnWidth(i, widths[i] * 256);
            }

            Row row1 = sheet.createRow(1);
            row1.createCell(0).setCellValue("Napoleon torti (klassik)");
            row1.createCell(1).setCellValue("Торт Наполеон");
            row1.createCell(2).setCellValue(sampleCategory);
            row1.createCell(3).setCellValue(180000);
            row1.createCell(4).setCellValue("PIECE");
            row1.createCell(5).setCellValue("yoq");
            row1.createCell(6).setCellValue(0);

            Row row2 = sheet.createRow(2);
            row2.createCell(0).setCellValue("Choy (qora, stakan)");
            row2.createCell(1).setCellValue("Чай черный");
            row2.createCell(2).setCellValue(sampleCategory);
            row2.createCell(3).setCellValue(5000);
            row2.createCell(4).setCellValue("PIECE");
            row2.createCell(5).setCellValue("ha");
            row2.createCell(6).setCellValue(0);

            workbook.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Namuna Excel faylini yaratib bo'lmadi", e);
        }
    }

    /**
     * Yuklangan .xlsx fayldan mahsulotlarni o'qib, bazaga qo'shadi.
     */
    @Transactional
    @CacheEvict(cacheNames = {CacheConfig.PRODUCT_DETAIL, CacheConfig.PUBLIC_PRODUCTS}, allEntries = true)
    public ProductImportResponse importFromExcel(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Excel fayl tanlanmagan");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw new BusinessException("Fayl hajmi 5 MB dan oshmasligi kerak");
        }
        String filename = file.getOriginalFilename() == null ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        if (!filename.endsWith(".xlsx")) {
            throw new BusinessException("Faqat .xlsx formatidagi Excel fayllar qabul qilinadi");
        }

        List<Category> categories = categoryRepository.findAllByIsDeletedFalseOrderBySortOrderAsc();
        if (categories.isEmpty()) {
            throw new BusinessException("Avval kamida bitta toifa (kategoriya) yarating");
        }
        Map<String, Category> categoryIndex = buildCategoryIndex(categories);
        Set<String> usedSlugs = new HashSet<>();

        int createdCount = 0;
        int skippedCount = 0;
        List<String> errors = new ArrayList<>();
        List<Product> toSave = new ArrayList<>();

        DataFormatter formatter = new DataFormatter();
        try (InputStream in = file.getInputStream(); Workbook workbook = WorkbookFactory.create(in)) {
            if (workbook.getNumberOfSheets() == 0) {
                throw new BusinessException("Excel faylda varaq (sheet) topilmadi");
            }
            Sheet sheet = workbook.getSheetAt(0);
            int lastRow = Math.min(sheet.getLastRowNum(), MAX_ROWS);

            for (int r = 0; r <= lastRow; r++) {
                Row row = sheet.getRow(r);
                if (row == null || isRowBlank(row, formatter)) {
                    continue;
                }

                String nameUz = cellText(row, 0, formatter);
                if (r == 0 && looksLikeHeader(nameUz)) {
                    continue;
                }

                int rowNum = r + 1;
                if (nameUz.isBlank()) {
                    skippedCount++;
                    errors.add(rowNum + "-qator: O'zbekcha nomi bo'sh");
                    continue;
                }
                if (nameUz.length() > 200) {
                    nameUz = nameUz.substring(0, 200);
                }

                String nameRu = cellText(row, 1, formatter);
                if (nameRu.isBlank()) {
                    nameRu = nameUz;
                } else if (nameRu.length() > 200) {
                    nameRu = nameRu.substring(0, 200);
                }

                String categoryKey = cellText(row, 2, formatter).toLowerCase(Locale.ROOT);
                Category category = categoryIndex.get(categoryKey);
                if (category == null) {
                    skippedCount++;
                    errors.add(rowNum + "-qator: Toifa topilmadi («" + cellText(row, 2, formatter) + "»)");
                    continue;
                }

                Long price = parsePositivePrice(row, 3, formatter);
                if (price == null || price <= 0 || price > 1_000_000_000L) {
                    skippedCount++;
                    errors.add(rowNum + "-qator: Narx noto'g'ri yoki 0");
                    continue;
                }

                UnitType unitType = parseUnitType(cellText(row, 4, formatter));
                boolean posOnly = parseBooleanFlag(cellText(row, 5, formatter));
                int prepMinutes = parseNonNegativeInt(row, 6, formatter);

                Product product = new Product();
                product.setCategory(category);
                product.setNameUz(nameUz);
                product.setNameRu(nameRu);
                product.setSlug(nextUniqueSlug(nameUz, usedSlugs));
                product.setPrice(price);
                product.setUnitType(unitType);
                BigDecimal defaultQty = unitType == UnitType.KG ? new BigDecimal("0.5") : BigDecimal.ONE;
                product.setMinQuantity(defaultQty);
                product.setQuantityStep(defaultQty);
                product.setPrepTimeMinutes(prepMinutes);
                product.setIsAvailable(true);
                product.setPosOnly(posOnly);
                product.setIsPopular(false);
                product.setIsNew(false);

                toSave.add(product);
                createdCount++;
            }
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Excel import xatosi", e);
            throw new BusinessException("Excel faylni o'qib bo'lmadi: formatni tekshiring");
        }

        if (!toSave.isEmpty()) {
            productRepository.saveAll(toSave);
            auditService.log("PRODUCT_IMPORT", "PRODUCT", null,
                    "Excel import: qo'shildi=" + createdCount + ", o'tkazildi=" + skippedCount);
            log.info("Excel import yakunlandi: created={}, skipped={}", createdCount, skippedCount);
        }

        return new ProductImportResponse(createdCount, skippedCount, errors.size() > 25 ? errors.subList(0, 25) : errors);
    }

    private Map<String, Category> buildCategoryIndex(List<Category> categories) {
        Map<String, Category> map = new HashMap<>();
        for (Category c : categories) {
            if (c.getSlug() != null) {
                map.putIfAbsent(c.getSlug().trim().toLowerCase(Locale.ROOT), c);
            }
            if (c.getNameUz() != null) {
                map.putIfAbsent(c.getNameUz().trim().toLowerCase(Locale.ROOT), c);
            }
            if (c.getNameRu() != null) {
                map.putIfAbsent(c.getNameRu().trim().toLowerCase(Locale.ROOT), c);
            }
        }
        return map;
    }

    private String nextUniqueSlug(String nameUz, Set<String> usedSlugs) {
        String base = SlugUtil.toSlug(nameUz);
        if (base.isEmpty()) {
            base = DEFAULT_SLUG;
        }
        if (base.length() > MAX_SLUG_BASE_LENGTH) {
            base = base.substring(0, MAX_SLUG_BASE_LENGTH).replaceAll("-+$", "");
        }
        String candidate = base;
        int counter = 2;
        while (usedSlugs.contains(candidate) || productRepository.existsBySlugAndIsDeletedFalse(candidate)) {
            candidate = base + "-" + counter;
            counter++;
        }
        usedSlugs.add(candidate);
        return candidate;
    }

    private boolean isRowBlank(Row row, DataFormatter formatter) {
        for (int c = 0; c <= 6; c++) {
            if (!cellText(row, c, formatter).isBlank()) {
                return false;
            }
        }
        return true;
    }

    private boolean looksLikeHeader(String firstCell) {
        String low = firstCell.toLowerCase(Locale.ROOT);
        return low.contains("nomi") || low.contains("name") || low.contains("mahsulot") || low.contains("назван");
    }

    private String cellText(Row row, int col, DataFormatter formatter) {
        Cell cell = row.getCell(col);
        if (cell == null) {
            return "";
        }
        return formatter.formatCellValue(cell).trim();
    }

    private Long parsePositivePrice(Row row, int col, DataFormatter formatter) {
        Cell cell = row.getCell(col);
        if (cell == null) {
            return null;
        }
        if (cell.getCellType() == CellType.NUMERIC) {
            return Math.round(cell.getNumericCellValue());
        }
        String raw = formatter.formatCellValue(cell).replaceAll("[\\s,_']", "");
        if (raw.isEmpty()) {
            return null;
        }
        try {
            return Math.round(Double.parseDouble(raw));
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private int parseNonNegativeInt(Row row, int col, DataFormatter formatter) {
        Cell cell = row.getCell(col);
        if (cell == null) {
            return 0;
        }
        if (cell.getCellType() == CellType.NUMERIC) {
            return Math.max(0, (int) Math.round(cell.getNumericCellValue()));
        }
        String raw = formatter.formatCellValue(cell).replaceAll("\\s+", "");
        if (raw.isEmpty()) {
            return 0;
        }
        try {
            return Math.max(0, Integer.parseInt(raw));
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private UnitType parseUnitType(String raw) {
        String low = raw.toLowerCase(Locale.ROOT);
        if (low.equals("kg") || low.contains("kilo") || low.contains("кг")) {
            return UnitType.KG;
        }
        return UnitType.PIECE;
    }

    private boolean parseBooleanFlag(String raw) {
        String low = raw.toLowerCase(Locale.ROOT);
        return low.equals("ha") || low.equals("yes") || low.equals("true")
                || low.equals("1") || low.equals("да") || low.contains("kassa");
    }
}
