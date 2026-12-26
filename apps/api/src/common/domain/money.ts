export class Money {
  private constructor(private readonly cents: number) {}

  static zero(): Money {
    return new Money(0);
  }

  static fromDecimal(value: string | number): Money {
    const text = typeof value === 'number' ? value.toFixed(2) : value;
    const negative = text.startsWith('-');
    const [integer, fraction = ''] = text.replace('-', '').split('.');
    const cents = Number(integer) * 100 + Number(`${fraction}00`.slice(0, 2));

    return new Money(negative ? -cents : cents);
  }

  add(other: Money): Money {
    return new Money(this.cents + other.cents);
  }

  subtract(other: Money): Money {
    return new Money(this.cents - other.cents);
  }

  multiply(quantity: number): Money {
    return new Money(this.cents * quantity);
  }

  divide(divisor: number): Money {
    if (divisor === 0) return new Money(0);
    return new Money(Math.round(this.cents / divisor));
  }

  format(): string {
    const sign = this.cents < 0 ? '-' : '';
    const absolute = Math.abs(this.cents);
    const integer = Math.floor(absolute / 100);
    const fraction = String(absolute % 100).padStart(2, '0');

    return `${sign}${integer}.${fraction}`;
  }
}
