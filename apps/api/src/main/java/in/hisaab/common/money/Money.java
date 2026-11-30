package in.hisaab.common.money;

/** Formatting for money, which is always a {@code long} number of paise. */
public final class Money {

  private Money() {}

  /**
   * Paise as "₹1,00,000.00" (Indian grouping: the last three digits, then pairs). Done by hand on
   * the long because Java's NumberFormat can only group by one size, and a double would not be
   * exact.
   */
  public static String format(long paise) {
    long abs = Math.abs(paise);
    var rupees = Long.toString(abs / 100);
    var grouped = new StringBuilder();
    int head = rupees.length() - 3;
    for (int i = 0; i < head; i++) {
      if (i > 0 && (head - i) % 2 == 0) {
        grouped.append(',');
      }
      grouped.append(rupees.charAt(i));
    }
    if (head > 0) {
      grouped.append(',');
    }
    grouped.append(rupees.substring(Math.max(head, 0)));
    return "%s₹%s.%02d".formatted(paise < 0 ? "-" : "", grouped, abs % 100);
  }
}
