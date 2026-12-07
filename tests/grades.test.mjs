import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateCourse, calculateGpa, courseLetter, DEFAULT_THRESHOLDS, letterForPercent } from '../grades.mjs';

const category = (earned, maximum, weight) => ({ earned, maximum, weight });
const course = overrides => ({
  units: 4, status: 'completed', categories: [], extraCredit: 0, ...overrides,
});

test('weighted grades use each category’s own points and weight', () => {
  const result = calculateCourse([
    category(100, 100, 30), category(70, 70, 30), category(26, 31, 20), category(86.25, 100, 20),
  ]);
  assert.equal(result.rows[0].percent, 100);
  assert.equal(result.rows[3].contribution, 17.25);
  assert.ok(Math.abs(result.final - 94.0241935483871) < 1e-10);
});

test('unit-weighted GPA ignores blank letters but counts F units', () => {
  const results = calculateGpa([
    course({ manualGrade: 'A' }), course({ units: 1, manualGrade: 'F' }), course({ units: 10 }),
  ]);
  assert.deepEqual(results, { units: 5, gpa: 3.2 });
  assert.deepEqual(calculateGpa([course({ manualGrade: 'F' })]), { units: 4, gpa: 0 });
  assert.deepEqual(calculateGpa([course({})]), { units: 0, gpa: null });
});

test('A+ is capped at 4.0 on the default scale', () => {
  assert.equal(calculateGpa([course({ manualGrade: 'A+' })]).gpa, 4);
});

test('blank earned points are pending and numeric zero is graded', () => {
  const incomplete = calculateCourse([category(40, 50, 50), category('', 100, 50)]);
  assert.deepEqual(
    [incomplete.final, incomplete.current, incomplete.earned, incomplete.maximum],
    [null, 80, 40, 90],
  );
  assert.equal(calculateCourse([category(40, 50, 50), category(0, 100, 50)]).final, 40);
  const pending = calculateCourse([category('', 100, 100)]);
  assert.equal(pending.current, null);
  assert.equal(pending.earned, null);
  assert.equal(pending.maximum, 100);
});

test('extra credit adds percentage points to final grades and achievable ceilings', () => {
  assert.equal(calculateCourse([category(90, 100, 100)], 3).final, 93);
  const pending = calculateCourse([category(40, 50, 50), category('', 100, 50)], 3);
  assert.equal(pending.maximum, 93);
  assert.equal(pending.current, 80);
});

test('custom thresholds map unrounded percentages and reject invalid policies', () => {
  const thresholds = { ...DEFAULT_THRESHOLDS, A: 91 };
  assert.equal(letterForPercent(90.99, thresholds), 'A-');
  assert.equal(letterForPercent(91, thresholds), 'A');
  assert.equal(letterForPercent(91, { ...thresholds, A: 98 }), '');
});

test('official letter overrides the calculator', () => {
  const record = course({ categories: [category(100, 100, 100)], manualGrade: 'B+' });
  assert.equal(courseLetter(record), 'B+');
});

test('projections exclude planned courses and incomplete current grades', () => {
  const completed = course({ manualGrade: 'A' });
  const planned = course({ status: 'planned', manualGrade: 'A', projectedGrade: 'A' });
  const pending = course({ status: 'in-progress', categories: [category('', 100, 100)] });
  const explicit = course({ ...pending, projectedGrade: 'F' });
  const calculated = course({ status: 'in-progress', categories: [category(95, 100, 100)] });
  assert.deepEqual(calculateGpa([completed, planned, pending, explicit, calculated]), { units: 4, gpa: 4 });
  assert.deepEqual(calculateGpa([completed, planned, pending, explicit, calculated], undefined, 'projected'),
    { units: 12, gpa: 32 / 12 });
});

test('zero or invalid maximum points and invalid weight totals suppress overall results', () => {
  for (const maximum of [0, '', -1, Infinity]) {
    const result = calculateCourse([category(5, maximum, 100)]);
    assert.equal(result.rows[0].percent, null);
    assert.equal(result.final, null);
    assert.equal(result.maximum, null);
  }
  const result = calculateCourse([category(5, 10, 80)]);
  assert.equal(result.validWeights, false);
  assert.equal(result.final, null);
});

test('planned GPA includes hypothetical grades and units only in the planned scenario', () => {
  const completed = course({ units: 4, manualGrade: 'A' });
  const projecting = course({ units: 3, status: 'in-progress', projectedGrade: 'B' });
  const planned = course({ units: 2, status: 'planned', plannedGrade: 'C' });
  const blank = course({
    units: 8, status: 'planned', manualGrade: 'A', projectedGrade: 'A',
    categories: [category(100, 100, 100)],
  });
  const courses = [completed, projecting, planned, blank];

  assert.deepEqual(calculateGpa(courses, undefined, 'planned'), { units: 9, gpa: 29 / 9 });
  planned.plannedGrade = 'F';
  planned.units = 5;
  assert.deepEqual(calculateGpa(courses, undefined, 'planned'), { units: 12, gpa: 25 / 12 });
  assert.deepEqual(calculateGpa(courses, undefined, 'projected'), { units: 7, gpa: 25 / 7 });
  assert.deepEqual(calculateGpa(courses), { units: 4, gpa: 4 });
  planned.plannedGrade = '';
  assert.deepEqual(calculateGpa(courses, undefined, 'planned'), { units: 7, gpa: 25 / 7 });
});
