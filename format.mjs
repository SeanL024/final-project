export function formatCumulativeGpa(gpa) {
  if (!Number.isFinite(gpa)) return '—';

  const scaled = gpa * 1000;
  const nearest = Math.round(scaled);
  // Undo binary floating-point noise immediately below an exact thousandth.
  const tolerance = Number.EPSILON * Math.abs(scaled);
  const thousandths = Math.abs(nearest - scaled) <= tolerance
    ? nearest
    : Math.trunc(scaled);
  return (thousandths / 1000).toFixed(3);
}
