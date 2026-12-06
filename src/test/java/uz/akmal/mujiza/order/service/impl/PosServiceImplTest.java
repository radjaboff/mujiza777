package uz.akmal.mujiza.order.service.impl;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import uz.akmal.mujiza.audit.service.AuditService;
import uz.akmal.mujiza.catalog.entity.Product;
import uz.akmal.mujiza.catalog.enums.UnitType;
import uz.akmal.mujiza.catalog.mapper.ProductMapper;
import uz.akmal.mujiza.catalog.repository.ProductRepository;
import uz.akmal.mujiza.order.dto.PosSaleCreateRequest;
import uz.akmal.mujiza.order.dto.PosSaleItemRequest;
import uz.akmal.mujiza.order.dto.PosSaleResponse;
import uz.akmal.mujiza.order.entity.CustomerOrder;
import uz.akmal.mujiza.order.enums.OrderSource;
import uz.akmal.mujiza.order.enums.OrderStatus;
import uz.akmal.mujiza.order.enums.PaymentMethod;
import uz.akmal.mujiza.order.repository.CustomerOrderRepository;
import uz.akmal.mujiza.shop.repository.BranchRepository;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PosServiceImplTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private ProductMapper productMapper;

    @Mock
    private CustomerOrderRepository orderRepository;

    @Mock
    private BranchRepository branchRepository;

    @Mock
    private AuditService auditService;

    @InjectMocks
    private PosServiceImpl posService;

    @Test
    @DisplayName("Kassada katalog mahsuloti va erkin narxli mahsulot aralash chekni COMPLETED qilib saqlaydi")
    void createsPosSaleWithCatalogAndCustomFreePriceItem() {
        Product napoleon = new Product();
        napoleon.setId(10L);
        napoleon.setNameUz("Napoleon torti");
        napoleon.setNameRu("Торт Наполеон");
        napoleon.setPrice(180_000L);
        napoleon.setUnitType(UnitType.PIECE);
        napoleon.setIsDeleted(false);
        napoleon.setPosOnly(true);

        when(orderRepository.nextOrderNumber()).thenReturn(2001L);
        when(branchRepository.findAllByIsDeletedFalseAndIsActiveTrueOrderBySortOrderAsc()).thenReturn(List.of());
        when(productRepository.findAllById(any())).thenReturn(List.of(napoleon));
        when(orderRepository.saveAndFlush(any(CustomerOrder.class))).thenAnswer(inv -> {
            CustomerOrder o = inv.getArgument(0);
            o.setId(99L);
            return o;
        });

        PosSaleCreateRequest request = new PosSaleCreateRequest(
                null,
                PaymentMethod.CASH,
                null,
                null,
                5_000L,
                "Shoshilinch",
                List.of(
                        new PosSaleItemRequest(10L, null, null, null, BigDecimal.ONE),
                        new PosSaleItemRequest(null, "Shamcha + Quti", 25_000L, UnitType.PIECE, new BigDecimal("2"))
                )
        );

        PosSaleResponse response = posService.createSale(request, "kassir1");

        ArgumentCaptor<CustomerOrder> captor = ArgumentCaptor.forClass(CustomerOrder.class);
        verify(orderRepository).saveAndFlush(captor.capture());
        CustomerOrder saved = captor.getValue();

        assertThat(saved.getOrderSource()).isEqualTo(OrderSource.POS);
        assertThat(saved.getStatus()).isEqualTo(OrderStatus.COMPLETED);
        assertThat(saved.getCashierUsername()).isEqualTo("kassir1");
        assertThat(saved.getItemsTotal()).isEqualTo(230_000L);
        assertThat(saved.getDiscountAmount()).isEqualTo(5_000L);
        assertThat(saved.getTotalAmount()).isEqualTo(225_000L);
        assertThat(response.items()).hasSize(2);
        assertThat(response.items().get(1).productId()).isNull();
        assertThat(response.items().get(1).name()).isEqualTo("Shamcha + Quti");
    }

    @Test
    @DisplayName("Kassa hisoboti faqat POS sotuvlarni naqd, karta va kassirlar kesimida jamlaydi")
    void buildsPosOnlyReportWithCashierAndBranchBreakdown() {
        CustomerOrder cashSale = new CustomerOrder();
        cashSale.setId(1L);
        cashSale.setOrderNumber("MJ-1001");
        cashSale.setOrderSource(OrderSource.POS);
        cashSale.setStatus(OrderStatus.COMPLETED);
        cashSale.setPaymentMethod(PaymentMethod.CASH);
        cashSale.setCustomerName("Do'kon mijozi");
        cashSale.setCustomerPhone("-");
        cashSale.setItemsTotal(100_000L);
        cashSale.setDiscountAmount(10_000L);
        cashSale.setTotalAmount(90_000L);
        cashSale.setCashierUsername("kassir1");

        CustomerOrder cardSale = new CustomerOrder();
        cardSale.setId(2L);
        cardSale.setOrderNumber("MJ-1002");
        cardSale.setOrderSource(OrderSource.POS);
        cardSale.setStatus(OrderStatus.COMPLETED);
        cardSale.setPaymentMethod(PaymentMethod.CARD);
        cardSale.setCustomerName("Do'kon mijozi");
        cardSale.setCustomerPhone("-");
        cardSale.setItemsTotal(200_000L);
        cardSale.setDiscountAmount(0L);
        cardSale.setTotalAmount(200_000L);
        cardSale.setCashierUsername("kassir2");

        java.time.LocalDate today = java.time.LocalDate.of(2026, 12, 3);
        when(orderRepository.findAllByOrderSourceAndCreatedAtGreaterThanEqualAndCreatedAtLessThanAndStatusNotOrderByCreatedAtDescIdDesc(
                org.mockito.ArgumentMatchers.eq(OrderSource.POS), any(), any(),
                org.mockito.ArgumentMatchers.eq(OrderStatus.CANCELLED)))
                .thenReturn(List.of(cardSale, cashSale));

        var report = posService.getReport(today, today);

        assertThat(report.posCount()).isEqualTo(2);
        assertThat(report.posTotalAmount()).isEqualTo(290_000L);
        assertThat(report.posCashAmount()).isEqualTo(90_000L);
        assertThat(report.posCardAmount()).isEqualTo(200_000L);
        assertThat(report.posDiscountTotal()).isEqualTo(10_000L);
        assertThat(report.averageCheck()).isEqualTo(145_000L);
        assertThat(report.cashiers()).hasSize(2);
        assertThat(report.sales()).hasSize(2);
    }
}
