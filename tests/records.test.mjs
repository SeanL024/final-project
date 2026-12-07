import assert from 'node:assert/strict';
import test from 'node:test';
import { blankRecords, demoRecords, parseRecords } from '../records.mjs';
import { createQuarter, moveQuarter } from '../model.mjs';

test('demo and empty records round-trip through backups', () => {
  for (const records of [demoRecords(), blankRecords()]) {
    assert.deepEqual(parseRecords(JSON.stringify(records)), records);
  }
});

test('backup validation accepts unfinished configuration drafts', () => {
  const records = demoRecords();
  const course = records.quarters[0].courses[0];
  course.categories.push({ name: '', earned: '', maximum: '', weight: '' });
  course.thresholds.A = '';
  assert.deepEqual(parseRecords(JSON.stringify(records)), records);
});

test('backup validation rejects malformed, unsupported, and conflicting records', () => {
  for (const input of ['{', 'null', '{}', JSON.stringify({ ...blankRecords(), version: 2 })]) {
    assert.throws(() => parseRecords(input));
  }
  const records = demoRecords();
  records.quarters[0].courses[0].units = -1;
  assert.throws(() => parseRecords(JSON.stringify(records)));
  records.quarters[0].courses[0].units = 4;
  records.quarters[1].id = records.quarters[0].id;
  assert.throws(() => parseRecords(JSON.stringify(records)));
});

test('quarter reordering respects workbook boundaries', () => {
  const fall = createQuarter('Fall');
  const spring = createQuarter('Spring');
  const quarters = [fall, spring];
  moveQuarter(quarters, 0, -1);
  assert.deepEqual(quarters, [fall, spring]);
  moveQuarter(quarters, 0, 1);
  assert.deepEqual(quarters, [spring, fall]);
});

test('version 1 backups without planned grades restore an empty hypothetical grade', () => {
  const records = demoRecords();
  const course = records.quarters[2].courses[0];
  delete course.plannedGrade;
  const restored = parseRecords(JSON.stringify(records));
  assert.deepEqual(restored.quarters[2].courses[0], { ...course, plannedGrade: '' });

  course.plannedGrade = 'Z';
  assert.throws(() => parseRecords(JSON.stringify(records)));
});
