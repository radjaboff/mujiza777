package uz.akmal.mujiza.security;

import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseCookie;
import org.springframework.security.oauth2.jwt.Jwt;
import uz.akmal.mujiza.admin.entity.AdminUser;
import uz.akmal.mujiza.admin.enums.AdminRole;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private static final String SECRET = "test-secret-key-at-least-32-chars-long-1234";

    @Test
    void monitorGetsThirtyDayTokenAndCookieWhileCashierGetsStandardLifetime() {
        JwtService jwtService = new JwtService(SECRET, 12L, 30L);
        JwtCookieService cookieService = new JwtCookieService("MUJIZA_TOKEN", false, jwtService);

        AdminUser monitor = new AdminUser();
        monitor.setUsername("monitormujiza777");
        monitor.setRole(AdminRole.MONITOR);

        AdminUser cashier = new AdminUser();
        cashier.setUsername("kassir1");
        cashier.setRole(AdminRole.CASHIER);

        Jwt monitorJwt = jwtService.parse(jwtService.generateToken(monitor));
        Jwt cashierJwt = jwtService.parse(jwtService.generateToken(cashier));

        assertThat(Duration.between(monitorJwt.getIssuedAt(), monitorJwt.getExpiresAt()))
                .isEqualTo(Duration.ofDays(30));
        assertThat(Duration.between(cashierJwt.getIssuedAt(), cashierJwt.getExpiresAt()))
                .isEqualTo(Duration.ofHours(12));

        ResponseCookie monitorCookie = cookieService.create("tok", AdminRole.MONITOR);
        ResponseCookie cashierCookie = cookieService.create("tok", AdminRole.CASHIER);

        assertThat(monitorCookie.getMaxAge()).isEqualTo(Duration.ofDays(30));
        assertThat(cashierCookie.getMaxAge()).isEqualTo(Duration.ofHours(12));
    }
}
