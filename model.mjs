import { DEFAULT_THRESHOLDS } from './grades.mjs';

export function createQuarter(name) {
  return { id: crypto.randomUUID(), name, courses: [] };
}

export function createCourse(name) {
  return {
    id: crypto.randomUUID(), name, units: 4, categories: [], extraCredit: 0,
    status: 'completed', manualGrade: '', projectedGrade: '', plannedGrade: '', notes: '',
    thresholds: { ...DEFAULT_THRESHOLDS },
  };
}

export function moveQuarter(quarters, index, offset) {
  const target = index + offset;
  if (!quarters[index] || !quarters[target]) return;
  [quarters[index], quarters[target]] = [quarters[target], quarters[index]];
}
