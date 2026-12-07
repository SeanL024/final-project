import { DEFAULT_GPA, LETTERS, STATUSES, nonnegative } from './grades.mjs';
import { createCourse, createQuarter } from './model.mjs';

export const STORAGE_KEY = 'gradetrack.v1';

export function blankRecords() {
  return { version: 1, quarters: [], gpaScale: { ...DEFAULT_GPA } };
}

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string';
const name = value => text(value) && Boolean(value.trim());
const draftNumber = value => value === '' || nonnegative(value);
const letter = value => value === '' || LETTERS.includes(value);
const scale = (value, valid) => object(value) && LETTERS.every(grade => valid(value[grade]));

export function parseRecords(json) {
  const records = JSON.parse(json);
  const ids = new Set();
  const validId = id => {
    if (!name(id) || ids.has(id)) return false;
    ids.add(id);
    return true;
  };
  const validCategory = category => object(category) && text(category.name)
    && draftNumber(category.earned) && draftNumber(category.maximum) && draftNumber(category.weight);
  const validCourse = course => object(course) && validId(course.id) && name(course.name)
    && nonnegative(course.units) && Object.hasOwn(STATUSES, course.status)
    && letter(course.manualGrade) && letter(course.projectedGrade)
    && (!Object.hasOwn(course, 'plannedGrade') || letter(course.plannedGrade)) && text(course.notes)
    && nonnegative(course.extraCredit) && scale(course.thresholds, draftNumber)
    && Array.isArray(course.categories) && course.categories.every(validCategory);
  const validQuarter = quarter => object(quarter) && validId(quarter.id) && name(quarter.name)
    && Array.isArray(quarter.courses) && quarter.courses.every(validCourse);
  if (!object(records) || records.version !== 1 || !scale(records.gpaScale, nonnegative)
    || !Array.isArray(records.quarters) || !records.quarters.every(validQuarter)) {
    throw new Error('Choose a valid GradeTrack version 1 backup.');
  }
  for (const quarter of records.quarters) {
    for (const course of quarter.courses) course.plannedGrade ??= '';
  }
  return records;
}

export function demoRecords() {
  const records = blankRecords();
  const autumn = createQuarter('Fall 2025');
  const winter = createQuarter('Winter 2026');
  const spring = createQuarter('Spring 2026');
  const category = (name, earned, maximum, weight) => ({ name, earned, maximum, weight });

  autumn.courses.push(
    { ...createCourse('Intro to Data Analysis'), categories: [
      category('Quizzes', 100, 100, 30), category('Sections', 70, 70, 30),
      category('Midterm', 26, 31, 20), category('Final', 86.25, 100, 20),
    ] },
    { ...createCourse('Academic Writing'), units: 3, manualGrade: 'A-' },
    { ...createCourse('Linear Algebra'), manualGrade: 'B+' },
  );
  winter.courses.push(
    { ...createCourse('Probability'), status: 'in-progress', projectedGrade: 'A-', categories: [
      category('Problem sets', 92, 100, 40), category('Midterm', 43, 50, 25), category('Final', '', 100, 35),
    ], notes: 'The final is worth 35% of the course grade.' },
    { ...createCourse('Data Ethics'), status: 'in-progress', units: 3, projectedGrade: 'A' },
  );
  spring.courses.push({ ...createCourse('Applied Visualization'), status: 'planned', plannedGrade: 'A-' });
  records.quarters.push(autumn, winter, spring);
  return records;
}
