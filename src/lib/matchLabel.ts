// Compatibility and profile completeness are separate signals.
export function matchLabel(score: number | null) {
  if (score == null) return 'Your match';
  if (score >= 85) return 'Strong match';
  if (score >= 65) return 'Good match';
  if (score >= 45) return 'Some overlap';
  return 'Lower match';
}
