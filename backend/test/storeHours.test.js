import assert from 'node:assert/strict';
import test from 'node:test';
import { isOpen } from '../services/orderPricing.js';

test('pedidos estendem até a madrugada seguinte somente no fim de semana de 4 a 6 de dezembro', () => {
  const check = (dateTime, expected) => {
    assert.equal(isOpen(Date.parse(`${dateTime}-03:00`)), expected, dateTime);
  };

  check('2026-12-03T15:00', false);
  check('2026-12-03T19:00', true);
  check('2026-12-04T00:00', false);
  for (const [day, nextDay] of [['04', '05'], ['05', '06'], ['06', '07']]) {
    check(`2026-12-${day}T14:59:59`, false);
    check(`2026-12-${day}T15:00`, true);
    check(`2026-12-${nextDay}T00:59:59`, true);
    check(`2026-12-${nextDay}T01:00`, false);
  }
  check('2026-12-07T15:00', false);
  check('2026-12-07T19:00', true);
});
