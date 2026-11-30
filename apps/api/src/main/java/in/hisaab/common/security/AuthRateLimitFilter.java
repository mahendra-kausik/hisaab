package in.hisaab.common.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.util.EnumMap;
import java.util.Map;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Slows down password guessing and signup spam: each client IP gets a "token bucket" per route.
 * Every attempt takes a token; tokens trickle back over time; with none left the request is
 * answered 429 before any password hashing happens.
 *
 * <p>This is a plain filter object that {@code SecurityConfig} adds to the chain. It is
 * deliberately not a Spring bean, because Boot would then also register it a second time with the
 * servlet container.
 */
// These are coarse flood guards, deliberately generous: behind Vercel's proxy many real users may
// share one egress IP. Guessing one account's password is capped separately, per email, in
// AuthService.login.
public class AuthRateLimitFilter extends OncePerRequestFilter {

  private enum Limit {
    LOGIN("/api/v1/auth/login", 60, Duration.ofMinutes(1)),
    SIGNUP("/api/v1/auth/signup", 20, Duration.ofMinutes(10));

    final String path;
    final int attempts;
    final Duration per;

    Limit(String path, int attempts, Duration per) {
      this.path = path;
      this.attempts = attempts;
      this.per = per;
    }
  }

  private final Map<Limit, BucketCache> caches = new EnumMap<>(Limit.class);

  public AuthRateLimitFilter() {
    for (Limit limit : Limit.values()) {
      caches.put(limit, new BucketCache(limit.attempts, limit.per));
    }
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    Limit limit = limitFor(request);
    if (limit == null) {
      chain.doFilter(request, response);
      return;
    }
    // getRemoteAddr() is the real client IP: with forward-headers-strategy=native Tomcat
    // swaps in X-Forwarded-For, but only from a trusted proxy.
    var probe = caches.get(limit).tryConsume(request.getRemoteAddr());
    if (probe.isConsumed()) {
      chain.doFilter(request, response);
      return;
    }
    long retryAfterSeconds =
        Math.max(1, (probe.getNanosToWaitForRefill() + 999_999_999) / 1_000_000_000);
    response.setHeader("Retry-After", String.valueOf(retryAfterSeconds));
    SecurityErrors.write(response, 429, "rate_limited", "Too many attempts. Try again later.");
  }

  private static Limit limitFor(HttpServletRequest request) {
    if (!"POST".equals(request.getMethod())) {
      return null;
    }
    for (Limit limit : Limit.values()) {
      if (limit.path.equals(request.getRequestURI())) {
        return limit;
      }
    }
    return null;
  }
}
