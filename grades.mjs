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
