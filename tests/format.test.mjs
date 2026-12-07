import assert from 'node:assert/strict';
import test from 'node:test';
import { formatCumulativeGpa } from '../format.mjs';
import { calculateGpa } from '../grades.mjs';

test('cumulative GPA truncates to three decimal places without rounding', () => {
  assert.equal(formatCumulativeGpa(3.95789), '3.957');
  assert.equal(formatCumulativeGpa(3.89999), '3.899');
  assert.equal(formatCumulativeGpa(3.699999999), '3.699');
  assert.equal(formatCumulativeGpa(0.0009), '0.000');
});

test('cumulative GPA preserves exact thousandths and pads trailing zeros', () => {
  assert.equal(formatCumulativeGpa(4), '4.000');
  assert.equal(formatCumulativeGpa(3.7), '3.700');
  assert.equal(formatCumulativeGpa(3.957), '3.957');
  assert.equal(formatCumulativeGpa(1.001), '1.001');
  assert.equal(formatCumulativeGpa(0), '0.000');
  assert.equal(formatCumulativeGpa(null), '—');
});

test('cumulative GPA tolerates floating-point noise at exact boundaries', () => {
  assert.equal(formatCumulativeGpa(3.6999999999999997), '3.700');
  const courses = Array.from({ length: 60 }, () => ({
    units: 4, status: 'completed', manualGrade: 'A-',
  }));
  const { gpa } = calculateGpa(courses);
  assert.equal(formatCumulativeGpa(gpa), '3.700');
});
