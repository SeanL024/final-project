export const isNumber = value => typeof value === 'number' && Number.isFinite(value);
export const nonnegative = value => isNumber(value) && value >= 0;

export function calculateCourse(categories, extraCredit = 0) {
  const rows = categories.map(({ earned, maximum, weight }) => {
    const valid = nonnegative(maximum) && maximum > 0 && nonnegative(weight)
      && (earned === '' || nonnegative(earned));
    const ratio = valid && earned !== '' ? earned / maximum : null;
    return {
      valid,
      percent: ratio === null ? null : ratio * 100,
      contribution: ratio === null ? null : ratio * weight,
    };
  });
  const weight = categories.reduce((sum, category) => sum + (nonnegative(category.weight) ? category.weight : 0), 0);
  const validWeights = Math.abs(weight - 100) < 1e-8;
  const result = { rows, weight, validWeights, final: null, current: null, earned: null, maximum: null };
  if (!validWeights || !rows.every(row => row.valid) || !nonnegative(extraCredit)) return result;
  const graded = rows.filter(row => row.contribution !== null);
  const earned = graded.reduce((sum, row) => sum + row.contribution, 0);
  const gradedWeight = categories.reduce((sum, category) => sum + (category.earned === '' ? 0 : category.weight), 0);
  if (graded.length === rows.length) {
    result.final = earned + extraCredit;
  } else {
    result.current = gradedWeight > 0 ? earned / gradedWeight * 100 : null;
    result.earned = graded.length ? earned : null;
    result.maximum = earned + weight - gradedWeight + extraCredit;
  }
  return result;
}

export const DEFAULT_GPA = Object.freeze({
  'A+': 4, A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7,
  'C+': 2.3, C: 2, 'C-': 1.7, D: 1, F: 0,
});
export const DEFAULT_THRESHOLDS = Object.freeze({
  'A+': 97, A: 93, 'A-': 90, 'B+': 87, B: 83, 'B-': 80,
  'C+': 77, C: 73, 'C-': 70, D: 60, F: 0,
});
export const LETTERS = Object.keys(DEFAULT_GPA);

export function letterForPercent(percent, thresholds = DEFAULT_THRESHOLDS) {
  if (!nonnegative(percent) || !validThresholds(thresholds)) return '';
  return LETTERS.find(letter => percent >= thresholds[letter]) ?? '';
}

export function courseLetter(course, mode = 'graded') {
  if (course.status === 'planned') {
    return mode === 'planned' && LETTERS.includes(course.plannedGrade) ? course.plannedGrade : '';
  }
  if (course.status === 'in-progress' && mode === 'graded') return '';
  const explicit = course.status === 'in-progress' ? course.projectedGrade : course.manualGrade;
  if (LETTERS.includes(explicit)) return explicit;
  return letterForPercent(calculateCourse(course.categories, course.extraCredit).final, course.thresholds);
}

export function calculateGpa(courses, scale = DEFAULT_GPA, mode = 'graded') {
  let units = 0;
  let points = 0;
  // Keep summation error from accumulating across a long academic record.
  let unitError = 0;
  let pointError = 0;
  for (const course of courses) {
    const letter = courseLetter(course, mode);
    if (!Object.hasOwn(scale, letter) || !nonnegative(scale[letter]) || !nonnegative(course.units)) continue;
    const adjustedUnits = course.units - unitError;
    const nextUnits = units + adjustedUnits;
    unitError = (nextUnits - units) - adjustedUnits;
    units = nextUnits;

    const adjustedPoints = course.units * scale[letter] - pointError;
    const nextPoints = points + adjustedPoints;
    pointError = (nextPoints - points) - adjustedPoints;
    points = nextPoints;
  }
  return { units, gpa: units > 0 ? points / units : null };
}

export const STATUSES = Object.freeze({
  completed: 'Completed', 'in-progress': 'In progress', planned: 'Planned',
});

export function validThresholds(thresholds) {
  return LETTERS.every((letter, index) => {
    const value = thresholds?.[letter];
    return nonnegative(value) && value <= 100
      && (index === 0 || value < thresholds[LETTERS[index - 1]]);
  }) && thresholds.F === 0;
}
