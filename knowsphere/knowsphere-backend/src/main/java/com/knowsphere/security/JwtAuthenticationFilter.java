package com.knowsphere.security;

import com.knowsphere.config.KnowSphereProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Set<String> MUTATING_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");

    private final JwtService jwtService;
    private final CustomUserDetailsService userDetailsService;
    private final List<String> allowedOrigins;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            CustomUserDetailsService userDetailsService,
            KnowSphereProperties properties
    ) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.allowedOrigins = properties.cors().allowedOriginList();
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if (SecurityContextHolder.getContext().getAuthentication() == null) {
            TokenExtraction extracted = resolveToken(request);
            if (extracted != null && passesCsrfChecksIfCookieAuth(request, extracted.fromCookie())) {
                Optional<UUID> userIdOpt = jwtService.extractUserId(extracted.token());
                if (userIdOpt.isPresent()) {
                    try {
                        UserPrincipal principal = userDetailsService.loadUserById(userIdOpt.get());
                        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                                principal,
                                null,
                                principal.getAuthorities()
                        );
                        auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(auth);
                    } catch (UsernameNotFoundException ignored) {
                        SecurityContextHolder.clearContext();
                    }
                }
            }
        }

        filterChain.doFilter(request, response);
    }

    private TokenExtraction resolveToken(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            String cookieName = jwtService.getCookieName();
            for (Cookie cookie : cookies) {
                if (cookieName.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                    return new TokenExtraction(cookie.getValue(), true);
                }
            }
        }

        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String bearer = authHeader.substring(7).trim();
            if (!bearer.isBlank()) {
                return new TokenExtraction(bearer, false);
            }
        }

        return null;
    }

    /**
     * Defense-in-depth CSRF protection for cookie-authenticated state-changing requests:
     * requires either an allowed Origin header or the custom X-Requested-With header.
     */
    private boolean passesCsrfChecksIfCookieAuth(HttpServletRequest request, boolean fromCookie) {
        if (!fromCookie || !MUTATING_METHODS.contains(request.getMethod())) {
            return true;
        }
        String requestedWith = request.getHeader("X-Requested-With");
        if ("XMLHttpRequest".equalsIgnoreCase(requestedWith)) {
            return true;
        }
        String origin = request.getHeader("Origin");
        return origin != null && allowedOrigins.contains(origin);
    }

    private record TokenExtraction(String token, boolean fromCookie) {
    }
}
