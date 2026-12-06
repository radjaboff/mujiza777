package uz.akmal.mujiza.catalog.service;

import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import uz.akmal.mujiza.audit.service.AuditService;
import uz.akmal.mujiza.catalog.dto.ProductImportResponse;
import uz.akmal.mujiza.catalog.entity.Category;
import uz.akmal.mujiza.catalog.entity.Product;
import uz.akmal.mujiza.catalog.enums.UnitType;
import uz.akmal.mujiza.catalog.repository.CategoryRepository;
import uz.akmal.mujiza.catalog.repository.ProductRepository;

import java.io.ByteArrayOutputStream;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductExcelServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private AuditService auditService;

    @InjectMocks
    private ProductExcelService service;

    @Test
    @DisplayName("Excel shabloni bo'sh emas va to'g'ri .xlsx yaratadi")
    void generatesValidTemplate() {
        Category cat = new Category();
        cat.setId(1L);
        cat.setSlug("tortlar");
        cat.setNameUz("Tortlar");
        when(categoryRepository.findAllByIsDeletedFalseOrderBySortOrderAsc()).thenReturn(List.of(cat));

        byte[] bytes = service.generateImportTemplate();
        assertThat(bytes).isNotEmpty();
    }

    @Test
    @DisplayName("Excel import sayt va faqat-kassa mahsulotlarini to'g'ri ajratib saqlaydi")
    void importsProductsWithPosOnlyAndSkippedErrors() throws Exception {
        Category cat = new Category();
        cat.setId(1L);
        cat.setSlug("shirinliklar");
        cat.setNameUz("Shirinliklar");
        when(categoryRepository.findAllByIsDeletedFalseOrderBySortOrderAsc()).thenReturn(List.of(cat));
        when(productRepository.existsBySlugAndIsDeletedFalse(anyString())).thenReturn(false);

        byte[] xlsxBytes;
        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = wb.createSheet("Mahsulotlar");
            Row header = sheet.createRow(0);
            header.createCell(0).setCellValue("Nomi (UZ)");
            header.createCell(2).setCellValue("Toifa");
            header.createCell(3).setCellValue("Narx");

            Row r1 = sheet.createRow(1);
            r1.createCell(0).setCellValue("Qora choy");
            r1.createCell(2).setCellValue("shirinliklar");
            r1.createCell(3).setCellValue(5000);
            r1.createCell(4).setCellValue("PIECE");
            r1.createCell(5).setCellValue("ha");

            Row r2 = sheet.createRow(2);
            r2.createCell(0).setCellValue("Somsa");
            r2.createCell(2).setCellValue("Shirinliklar");
            r2.createCell(3).setCellValue(45000);
            r2.createCell(4).setCellValue("KG");
            r2.createCell(5).setCellValue("yoq");
            r2.createCell(6).setCellValue(120);

            Row bad = sheet.createRow(3);
            bad.createCell(0).setCellValue("Xato tovar");
            bad.createCell(2).setCellValue("mavjud-emas-toifa");
            bad.createCell(3).setCellValue(10000);

            wb.write(out);
            xlsxBytes = out.toByteArray();
        }

        MockMultipartFile file = new MockMultipartFile(
                "file", "import.xlsx",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                xlsxBytes);

        ProductImportResponse response = service.importFromExcel(file);

        assertThat(response.createdCount()).isEqualTo(2);
        assertThat(response.skippedCount()).isEqualTo(1);
        assertThat(response.errors()).hasSize(1);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Product>> captor = ArgumentCaptor.forClass(List.class);
        verify(productRepository).saveAll(captor.capture());
        List<Product> saved = captor.getValue();
        assertThat(saved).hasSize(2);
        assertThat(saved.get(0).getPosOnly()).isTrue();
        assertThat(saved.get(0).getNameRu()).isEqualTo("Qora choy");
        assertThat(saved.get(1).getPosOnly()).isFalse();
        assertThat(saved.get(1).getUnitType()).isEqualTo(UnitType.KG);
        assertThat(saved.get(1).getPrepTimeMinutes()).isEqualTo(120);
    }
}
