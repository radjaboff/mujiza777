package uz.akmal.mujiza.security;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import uz.akmal.mujiza.admin.entity.AdminUser;
import uz.akmal.mujiza.admin.enums.AdminRole;
import uz.akmal.mujiza.admin.repository.AdminUserRepository;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * URL va metod darajasidagi (@PreAuthorize) rol himoyasini tekshiradi.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MethodSecurityRoleTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AdminUserRepository adminUserRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    private String adminToken;
    private String staffToken;
    private String cashierToken;
    private String monitorToken;
    private AdminUser adminUser;
    private AdminUser staffUser;
    private AdminUser cashierUser;
    private AdminUser monitorUser;

    @BeforeEach
    void setUp() {
        adminUser = new AdminUser();
        adminUser.setUsername("sec_admin_test");
        adminUser.setPasswordHash(passwordEncoder.encode("Secret123!"));
        adminUser.setFullName("Test Admin");
        adminUser.setRole(AdminRole.ADMIN);
        adminUser.setIsActive(true);
        adminUser = adminUserRepository.save(adminUser);

        staffUser = new AdminUser();
        staffUser.setUsername("sec_staff_test");
        staffUser.setPasswordHash(passwordEncoder.encode("Secret123!"));
        staffUser.setFullName("Test Staff");
        staffUser.setRole(AdminRole.STAFF);
        staffUser.setIsActive(true);
        staffUser = adminUserRepository.save(staffUser);

        cashierUser = new AdminUser();
        cashierUser.setUsername("sec_cashier_test");
        cashierUser.setPasswordHash(passwordEncoder.encode("Secret123!"));
        cashierUser.setFullName("Test Cashier");
        cashierUser.setRole(AdminRole.CASHIER);
        cashierUser.setIsActive(true);
        cashierUser = adminUserRepository.save(cashierUser);

        monitorUser = new AdminUser();
        monitorUser.setUsername("sec_monitor_test");
        monitorUser.setPasswordHash(passwordEncoder.encode("Secret123!"));
        monitorUser.setFullName("Test Monitor");
        monitorUser.setRole(AdminRole.MONITOR);
        monitorUser.setIsActive(true);
        monitorUser = adminUserRepository.save(monitorUser);

        adminToken = jwtService.generateToken(adminUser);
        staffToken = jwtService.generateToken(staffUser);
        cashierToken = jwtService.generateToken(cashierUser);
        monitorToken = jwtService.generateToken(monitorUser);
    }

    @AfterEach
    void tearDown() {
        if (monitorUser != null && monitorUser.getId() != null) {
            adminUserRepository.deleteById(monitorUser.getId());
        }
        if (cashierUser != null && cashierUser.getId() != null) {
            adminUserRepository.deleteById(cashierUser.getId());
        }
        if (staffUser != null && staffUser.getId() != null) {
            adminUserRepository.deleteById(staffUser.getId());
        }
        if (adminUser != null && adminUser.getId() != null) {
            adminUserRepository.deleteById(adminUser.getId());
        }
    }

    @Test
    @DisplayName("Anonymous foydalanuvchi admin endpointlariga kira olmaydi (401)")
    void anonymousUserGets401OnAdminEndpoints() throws Exception {
        mockMvc.perform(get("/api/admin/products"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(delete("/api/admin/products/1"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/admin/staff"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("STAFF mahsulot va buyurtmalarni ko'ra oladi, lekin o'chirish va ADMIN bo'limlarida 403 oladi")
    void staffCanReadProductsButGets403OnAdminOnlyActions() throws Exception {
        mockMvc.perform(get("/api/admin/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/admin/products/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/admin/categories/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/admin/promotions/1")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/orders/export")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/staff")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + staffToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("ADMIN barcha himoyalangan bo'limlarga kira oladi (200)")
    void adminCanAccessAdminOnlyEndpoints() throws Exception {
        mockMvc.perform(get("/api/admin/staff")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("CASHIER faqat kassa mahsulotlari va toifalarini ko'radi, buyurtma/hisobot/xodimlarda 403 oladi")
    void cashierOnlyAccessesPosAndGets403Elsewhere() throws Exception {
        mockMvc.perform(get("/api/admin/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + cashierToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/pos/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + cashierToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + cashierToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/pos/report")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + cashierToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/orders")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + cashierToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/staff")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + cashierToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("MONITOR faqat o'z profilini tekshiradi, kassa va admin endpointlarida 403 oladi")
    void monitorOnlyAccessesAuthMeAndGets403OnPosAndAdmin() throws Exception {
        mockMvc.perform(get("/api/admin/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + monitorToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/pos/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + monitorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/orders")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + monitorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/staff")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + monitorToken))
                .andExpect(status().isForbidden());
    }
}
