import assert from 'node:assert/strict';
import test from 'node:test';
import { getOrderHoursLabel, isOpen } from '../services/orderPricing.js';

test('checkout aceita pedidos todos os dias das 19h à meia-noite em São Paulo', () => {
  for (const day of ['2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07']) {
    for (const [time, expected] of [
      ['00:00:00', false],
      ['18:59:59', false],
      ['19:00:00', true],
      ['23:59:59', true],
    ]) {
      const dateTime = `${day}T${time}-03:00`;
      assert.equal(isOpen(Date.parse(dateTime)), expected, dateTime);
    }
  }
  assert.equal(getOrderHoursLabel(), '19h às 00h');
});
