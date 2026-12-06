package uz.akmal.mujiza.order.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import uz.akmal.mujiza.audit.service.AuditService;
import uz.akmal.mujiza.catalog.dto.ProductResponse;
import uz.akmal.mujiza.catalog.entity.Product;
import uz.akmal.mujiza.catalog.enums.UnitType;
import uz.akmal.mujiza.catalog.mapper.ProductMapper;
import uz.akmal.mujiza.catalog.repository.ProductRepository;
import uz.akmal.mujiza.catalog.specification.ProductSpecifications;
import uz.akmal.mujiza.common.ShopTime;
import uz.akmal.mujiza.common.exception.BusinessException;
import uz.akmal.mujiza.common.exception.ResourceNotFoundException;
import uz.akmal.mujiza.order.dto.OrderItemResponse;
import uz.akmal.mujiza.order.dto.PosReportResponse;
import uz.akmal.mujiza.order.dto.PosSaleCreateRequest;
import uz.akmal.mujiza.order.dto.PosSaleItemRequest;
import uz.akmal.mujiza.order.dto.PosSaleResponse;
import uz.akmal.mujiza.order.dto.PosSummaryResponse;
import uz.akmal.mujiza.order.entity.CustomerOrder;
import uz.akmal.mujiza.order.entity.OrderItem;
import uz.akmal.mujiza.order.enums.OrderSource;
import uz.akmal.mujiza.order.enums.OrderStatus;
import uz.akmal.mujiza.order.enums.OrderType;
import uz.akmal.mujiza.order.enums.PaymentMethod;
import uz.akmal.mujiza.order.repository.CustomerOrderRepository;
import uz.akmal.mujiza.order.service.PosService;
import uz.akmal.mujiza.shop.entity.Branch;
import uz.akmal.mujiza.shop.repository.BranchRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Do'kon kassasi (POS) sotuvlari va kunlik kassa hisoboti ijrosi.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PosServiceImpl implements PosService {

    private static final String ORDER_NUMBER_PREFIX = "MJ-";
    private static final String DEFAULT_CUSTOMER_NAME = "Do'kon mijozi";
    private static final long MAX_ORDER_TOTAL = 500_000_000L;
    private static final int RECENT_SALES_LIMIT = 40;

    private final ProductRepository productRepository;
    private final ProductMapper productMapper;
    private final CustomerOrderRepository orderRepository;
    private final BranchRepository branchRepository;
    private final AuditService auditService;

    @Override
    @Transactional(readOnly = true)
    public List<ProductResponse> getAllProductsForPos() {
        Sort sort = Sort.by(Sort.Direction.ASC, "sortOrder").and(Sort.by(Sort.Direction.ASC, "id"));
        return productRepository.findAll(ProductSpecifications.forAdmin(null), sort).stream()
                .map(productMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public PosSaleResponse createSale(PosSaleCreateRequest request, String cashierUsername) {
        Branch branch = resolveBranch(request.branchId());

        CustomerOrder order = new CustomerOrder();
        order.setOrderNumber(ORDER_NUMBER_PREFIX + orderRepository.nextOrderNumber());
        order.setTrackingToken(UUID.randomUUID().toString());
        order.setOrderType(OrderType.PICKUP);
        order.setOrderSource(OrderSource.POS);
        order.setCashierUsername(cashierUsername);
        order.setBranch(branch);
        order.setPaymentMethod(request.paymentMethod());
        order.setCustomerName(hasText(request.customerName()) ? request.customerName().trim() : DEFAULT_CUSTOMER_NAME);
        order.setCustomerPhone(hasText(request.customerPhone()) ? request.customerPhone().trim() : "-");
        order.setComment(hasText(request.comment()) ? request.comment().trim() : null);

        Set<Long> productIds = request.items().stream()
                .map(PosSaleItemRequest::productId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Long, Product> productsById = productIds.isEmpty()
                ? Map.of()
                : productRepository.findAllById(productIds).stream()
                        .collect(Collectors.toMap(Product::getId, Function.identity()));

        long itemsTotal = 0L;
        for (PosSaleItemRequest item : request.items()) {
            BigDecimal qty = item.quantity().setScale(3, RoundingMode.HALF_UP);
            OrderItem line = new OrderItem();

            if (item.productId() != null) {
                Product product = productsById.get(item.productId());
                if (product == null || Boolean.TRUE.equals(product.getIsDeleted())) {
                    throw new ResourceNotFoundException("Mahsulot", item.productId());
                }
                if (product.getUnitType() == UnitType.PIECE
                        && qty.stripTrailingZeros().scale() > 0) {
                    throw new BusinessException("«" + product.getNameUz() + "» soni butun bo'lishi kerak");
                }
                long unitPrice = product.getEffectivePrice();
                long lineTotal = calculateLineTotal(unitPrice, qty);
                line.setProduct(product);
                line.setProductId(product.getId());
                line.setProductNameUz(product.getNameUz());
                line.setProductNameRu(product.getNameRu());
                line.setUnitType(product.getUnitType());
                line.setQuantity(qty);
                line.setUnitPrice(unitPrice);
                line.setLineTotal(lineTotal);
            } else {
                String customName = item.customName() == null ? "" : item.customName().trim();
                if (customName.isEmpty()) {
                    throw new BusinessException("Erkin narxli mahsulot nomi kiritilishi kerak");
                }
                if (item.unitPrice() == null || item.unitPrice() <= 0) {
                    throw new BusinessException("«" + customName + "» uchun musbat narx kiriting");
                }
                UnitType unit = item.unitType() != null ? item.unitType() : UnitType.PIECE;
                if (unit == UnitType.PIECE && qty.stripTrailingZeros().scale() > 0) {
                    throw new BusinessException("«" + customName + "» soni butun bo'lishi kerak");
                }
                long lineTotal = calculateLineTotal(item.unitPrice(), qty);
                line.setProduct(null);
                line.setProductNameUz(customName);
                line.setProductNameRu(customName);
                line.setUnitType(unit);
                line.setQuantity(qty);
                line.setUnitPrice(item.unitPrice());
                line.setLineTotal(lineTotal);
            }

            order.addItem(line);
            try {
                itemsTotal = Math.addExact(itemsTotal, line.getLineTotal());
            } catch (ArithmeticException e) {
                throw new BusinessException("Chek summasi ruxsat etilgan chegaradan oshib ketdi");
            }
            if (itemsTotal > MAX_ORDER_TOTAL) {
                throw new BusinessException("Chek summasi maksimal chegaradan (500,000,000 so'm) oshib ketdi");
            }
        }

        long discount = request.discountAmount() != null ? request.discountAmount() : 0L;
        if (discount > itemsTotal) {
            throw new BusinessException("Chegirma mahsulotlar summasidan katta bo'lishi mumkin emas");
        }

        order.setItemsTotal(itemsTotal);
        order.setDiscountAmount(discount);
        order.setDeliveryFee(0L);
        order.setTotalAmount(itemsTotal - discount);
        order.setStatus(OrderStatus.COMPLETED);
        order.setEstimatedReadyAt(ShopTime.now());
        order.addHistory(OrderStatus.COMPLETED, cashierUsername, "Do'kon kassasi (POS)");

        CustomerOrder saved = orderRepository.saveAndFlush(order);
        log.info("POS sotuv saqlandi: {}, kassir={}, tolov={}, jami={}",
                saved.getOrderNumber(), cashierUsername, saved.getPaymentMethod(), saved.getTotalAmount());
        auditService.logAs(cashierUsername, "POS_SALE", "ORDER", saved.getId(),
                saved.getOrderNumber() + ", " + saved.getPaymentMethod() + ", " + saved.getTotalAmount() + " so'm");

        return toSaleResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PosSummaryResponse getSummary(LocalDate date) {
        LocalDate target = date != null ? date : ShopTime.today();
        LocalDateTime fromAt = target.atStartOfDay();
        LocalDateTime toAt = target.plusDays(1).atStartOfDay();

        List<CustomerOrder> orders = orderRepository
                .findAllByCreatedAtGreaterThanEqualAndCreatedAtLessThanAndStatusNotOrderByCreatedAtDescIdDesc(
                        fromAt, toAt, OrderStatus.CANCELLED);

        long posCount = 0;
        long posTotal = 0;
        long posCash = 0;
        long posCard = 0;
        long onlineCompleted = 0;
        List<PosSaleResponse> recentSales = new ArrayList<>();

        for (CustomerOrder order : orders) {
            if (order.getOrderSource() == OrderSource.POS) {
                posCount++;
                posTotal += order.getTotalAmount();
                if (order.getPaymentMethod() == PaymentMethod.CASH) {
                    posCash += order.getTotalAmount();
                } else {
                    posCard += order.getTotalAmount();
                }
                if (recentSales.size() < RECENT_SALES_LIMIT) {
                    recentSales.add(toSaleResponse(order));
                }
            } else if (order.getStatus() == OrderStatus.COMPLETED) {
                onlineCompleted += order.getTotalAmount();
            }
        }

        return new PosSummaryResponse(
                target,
                posCount,
                posTotal,
                posCash,
                posCard,
                onlineCompleted,
                posTotal + onlineCompleted,
                recentSales
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PosReportResponse getReport(LocalDate from, LocalDate to) {
        LocalDate end = to != null ? to : ShopTime.today();
        LocalDate start = from != null ? from : end;
        if (start.isAfter(end)) {
            throw new BusinessException("Boshlanish sanasi tugash sanasidan keyin bo'lishi mumkin emas");
        }
        if (java.time.temporal.ChronoUnit.DAYS.between(start, end) > 366) {
            throw new BusinessException("Kassa hisoboti ko'pi bilan 1 yillik oraliq uchun chiqariladi");
        }

        LocalDateTime fromAt = start.atStartOfDay();
        LocalDateTime toAt = end.plusDays(1).atStartOfDay();
        List<CustomerOrder> posOrders = orderRepository
                .findAllByOrderSourceAndCreatedAtGreaterThanEqualAndCreatedAtLessThanAndStatusNotOrderByCreatedAtDescIdDesc(
                        OrderSource.POS, fromAt, toAt, OrderStatus.CANCELLED);

        long totalAmount = 0;
        long cashAmount = 0;
        long cardAmount = 0;
        long discountTotal = 0;

        Map<String, long[]> cashierStats = new LinkedHashMap<>();
        Map<String, long[]> branchStats = new LinkedHashMap<>();
        List<PosSaleResponse> sales = new ArrayList<>(posOrders.size());

        for (CustomerOrder order : posOrders) {
            long orderTotal = order.getTotalAmount();
            boolean isCash = order.getPaymentMethod() == PaymentMethod.CASH;

            totalAmount += orderTotal;
            if (isCash) {
                cashAmount += orderTotal;
            } else {
                cardAmount += orderTotal;
            }
            discountTotal += order.getDiscountAmount();

            String cashier = hasText(order.getCashierUsername()) ? order.getCashierUsername() : "Noma'lum";
            long[] cBucket = cashierStats.computeIfAbsent(cashier, k -> new long[4]);
            cBucket[0]++;
            if (isCash) cBucket[1] += orderTotal; else cBucket[2] += orderTotal;
            cBucket[3] += orderTotal;

            String branchName = order.getBranch() != null ? order.getBranch().getNameUz() : "Asosiy do'kon";
            long[] bBucket = branchStats.computeIfAbsent(branchName, k -> new long[4]);
            bBucket[0]++;
            if (isCash) bBucket[1] += orderTotal; else bBucket[2] += orderTotal;
            bBucket[3] += orderTotal;

            sales.add(toSaleResponse(order));
        }

        long count = posOrders.size();
        long avgCheck = count > 0 ? Math.round((double) totalAmount / count) : 0;

        List<PosReportResponse.CashierBreakdown> cashiers = cashierStats.entrySet().stream()
                .map(e -> new PosReportResponse.CashierBreakdown(
                        e.getKey(), e.getValue()[0], e.getValue()[1], e.getValue()[2], e.getValue()[3]))
                .sorted(Comparator.comparingLong(PosReportResponse.CashierBreakdown::totalAmount).reversed())
                .toList();

        List<PosReportResponse.BranchBreakdown> branches = branchStats.entrySet().stream()
                .map(e -> new PosReportResponse.BranchBreakdown(
                        e.getKey(), e.getValue()[0], e.getValue()[1], e.getValue()[2], e.getValue()[3]))
                .sorted(Comparator.comparingLong(PosReportResponse.BranchBreakdown::totalAmount).reversed())
                .toList();

        return new PosReportResponse(
                start,
                end,
                count,
                totalAmount,
                cashAmount,
                cardAmount,
                discountTotal,
                avgCheck,
                cashiers,
                branches,
                sales
        );
    }

    private Branch resolveBranch(Long branchId) {
        if (branchId != null) {
            return branchRepository.findByIdAndIsDeletedFalse(branchId)
                    .orElseThrow(() -> new ResourceNotFoundException("Filial", branchId));
        }
        List<Branch> active = branchRepository.findAllByIsDeletedFalseAndIsActiveTrueOrderBySortOrderAsc();
        return active.isEmpty() ? null : active.get(0);
    }

    private long calculateLineTotal(long unitPrice, BigDecimal quantity) {
        return BigDecimal.valueOf(unitPrice)
                .multiply(quantity)
                .setScale(0, RoundingMode.HALF_UP)
                .longValueExact();
    }

    private PosSaleResponse toSaleResponse(CustomerOrder order) {
        List<OrderItemResponse> itemDtos = order.getItems().stream()
                .map(i -> new OrderItemResponse(
                        i.getProductId(),
                        i.getProductNameUz(),
                        i.getQuantity(),
                        i.getUnitType(),
                        i.getUnitPrice(),
                        i.getLineTotal()))
                .toList();
        return new PosSaleResponse(
                order.getId(),
                order.getOrderNumber(),
                order.getPaymentMethod(),
                order.getCustomerName(),
                order.getCustomerPhone(),
                order.getBranch() != null ? order.getBranch().getNameUz() : null,
                order.getItemsTotal(),
                order.getDiscountAmount(),
                order.getTotalAmount(),
                order.getCashierUsername(),
                order.getComment(),
                itemDtos,
                order.getCreatedAt()
        );
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
