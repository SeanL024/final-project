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
  if (!nonnegative(percent)) return '';
  return LETTERS.find(letter => percent >= thresholds[letter]) ?? '';
}

export function courseLetter(course) {
  return letterForPercent(calculateCourse(course.categories, course.extraCredit).final);
}

export function calculateGpa(courses, scale = DEFAULT_GPA) {
  let units = 0;
  let points = 0;
  for (const course of courses) {
    const letter = courseLetter(course);
    if (!Object.hasOwn(scale, letter) || !nonnegative(scale[letter]) || !nonnegative(course.units)) continue;
    units += course.units;
    points += course.units * scale[letter];
  }
  return { units, gpa: units > 0 ? points / units : null };
}
