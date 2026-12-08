import { describe, it, expect } from 'vitest';
import {
  receiveWAC,
  issueWAC,
} from '@/lib/inventory/weighted-average-engine';
import { D, ZERO } from '@/lib/inventory/quantity';

describe('Weighted average costing', () => {
  it('TEST 1 — 100@10k + 50@12k, issue 120', () => {
    let st = { qty: ZERO, value: ZERO };
    st = receiveWAC(st, 100, 10000);
    st = receiveWAC(st, 50, 12000);
    expect(st.qty.toString()).toBe('150');
    expect(st.value.toString()).toBe('1600000');

    const r = issueWAC(st, 120);
    // 120 × 10,666.6666667 ≈ 1,280,000 (within rounding tolerance)
    expect(Number(r.issueCost.toFixed(2))).toBeCloseTo(1280000, 0);
    expect(r.remaining.qty.toString()).toBe('30');
    expect(Number(r.remaining.value.toFixed(2))).toBeCloseTo(320000, 0);
  });

  it('TEST 3 — issue all remaining resolves to zero', () => {
    let st = { qty: D(50), value: D(600000) };
    const r = issueWAC(st, 50);
    expect(r.remaining.qty.toString()).toBe('0');
    expect(Number(r.remaining.value.toFixed(2))).toBeCloseTo(0, 0);
  });
});
