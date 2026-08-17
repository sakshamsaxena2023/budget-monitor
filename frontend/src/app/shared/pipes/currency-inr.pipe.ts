import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'currencyInr',
  standalone: true,
})
export class CurrencyInrPipe implements PipeTransform {
  transform(value: number | null | undefined, format: 'standard' | 'short' = 'standard'): string {
    if (value === null || value === undefined || isNaN(value)) {
      return '₹0';
    }

    const num = Number(value);

    if (format === 'short') {
      const abs = Math.abs(num);
      if (abs >= 10000000) {
        return `₹${(num / 10000000).toFixed(2)} Cr`;
      } else if (abs >= 100000) {
        return `₹${(num / 100000).toFixed(2)} L`;
      } else if (abs >= 1000) {
        return `₹${(num / 1000).toFixed(1)} K`;
      }
      return `₹${num.toFixed(0)}`;
    }

    // Standard Indian number formatting
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(num);
  }
}
