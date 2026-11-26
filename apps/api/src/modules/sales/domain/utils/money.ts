export function roundToTwoDecimals(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function hasAtMostTwoDecimals(value: number): boolean {
  return (
    Number.isFinite(value) &&
    Math.abs(Math.round(value * 100) - value * 100) < 1e-6
  );
}
