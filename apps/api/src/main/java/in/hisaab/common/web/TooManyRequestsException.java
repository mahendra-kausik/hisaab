package in.hisaab.common.web;

import org.springframework.http.HttpStatus;

/** The caller has tried too often in a short time (429). */
public class TooManyRequestsException extends DomainException {

  private static final long serialVersionUID = 1L;

  public TooManyRequestsException(String code, String message) {
    super(HttpStatus.TOO_MANY_REQUESTS, code, message, null);
  }
}
