package in.hisaab.common.money;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class MoneyTest {

  @Test
  void groupsTheIndianWay() {
    assertThat(Money.format(0)).isEqualTo("₹0.00");
    assertThat(Money.format(5)).isEqualTo("₹0.05");
    assertThat(Money.format(50_000)).isEqualTo("₹500.00");
    assertThat(Money.format(123_456)).isEqualTo("₹1,234.56");
    assertThat(Money.format(1_234_500)).isEqualTo("₹12,345.00");
    assertThat(Money.format(10_000_000)).isEqualTo("₹1,00,000.00");
    assertThat(Money.format(1_234_567_890)).isEqualTo("₹1,23,45,678.90");
    assertThat(Money.format(-10_000_000)).isEqualTo("-₹1,00,000.00");
  }
}
