package in.hisaab.auth;

import static in.hisaab.TestFixtures.from;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import in.hisaab.PostgresTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * Requests send an empty JSON body, so they fail validation (400) in microseconds without hashing a
 * password; the rate limiter runs before validation and still counts each one. Every test uses its
 * own IP address because the counters are shared by the whole test run.
 */
class AuthRateLimitTest extends PostgresTestBase {

  @Autowired private MockMvc mockMvc;

  @Test
  void the61stLoginFromOneIpWithinAMinuteGets429() throws Exception {
    for (int i = 0; i < 60; i++) {
      attempt("/api/v1/auth/login", "192.0.2.10").andExpect(status().isBadRequest());
    }

    attempt("/api/v1/auth/login", "192.0.2.10")
        .andExpect(status().isTooManyRequests())
        .andExpect(header().exists("Retry-After"))
        .andExpect(jsonPath("$.error.code").value("rate_limited"));
  }

  @Test
  void anotherIpIsNotAffected() throws Exception {
    for (int i = 0; i < 61; i++) {
      attempt("/api/v1/auth/login", "192.0.2.20");
    }

    attempt("/api/v1/auth/login", "192.0.2.21").andExpect(status().isBadRequest());
  }

  @Test
  void the21stSignupFromOneIpGets429() throws Exception {
    for (int i = 0; i < 20; i++) {
      attempt("/api/v1/auth/signup", "192.0.2.30").andExpect(status().isBadRequest());
    }

    attempt("/api/v1/auth/signup", "192.0.2.30").andExpect(status().isTooManyRequests());
  }

  @Test
  void loginAndSignupHaveSeparateBuckets() throws Exception {
    for (int i = 0; i < 20; i++) {
      attempt("/api/v1/auth/signup", "192.0.2.40");
    }

    attempt("/api/v1/auth/login", "192.0.2.40").andExpect(status().isBadRequest());
  }

  // The per-email limit holds even when every attempt comes from a different IP (as it does
  // behind Vercel's proxy), and it does not touch other emails.
  @Test
  void theSixthLoginForOneEmailGets429FromAnyIp() throws Exception {
    for (int i = 0; i < 5; i++) {
      loginAs("guess@example.com", "192.0.2.6" + i).andExpect(status().isUnauthorized());
    }

    loginAs("guess@example.com", "192.0.2.69")
        .andExpect(status().isTooManyRequests())
        .andExpect(jsonPath("$.error.code").value("rate_limited"));
    loginAs("other@example.com", "192.0.2.69").andExpect(status().isUnauthorized());
  }

  @Test
  void otherEndpointsAreNeverThrottled() throws Exception {
    for (int i = 0; i < 30; i++) {
      mockMvc.perform(get("/api/v1/health").with(from("192.0.2.50"))).andExpect(status().isOk());
    }
  }

  private ResultActions loginAs(String email, String ip) throws Exception {
    return mockMvc.perform(
        post("/api/v1/auth/login")
            .with(from(ip))
            .contentType(MediaType.APPLICATION_JSON)
            .content("{\"email\": \"%s\", \"password\": \"wrong-password\"}".formatted(email)));
  }

  private ResultActions attempt(String path, String ip) throws Exception {
    return mockMvc.perform(
        post(path).with(from(ip)).contentType(MediaType.APPLICATION_JSON).content("{}"));
  }
}
