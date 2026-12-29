/**
 * Nettoie une saisie numérique sous forme de chaîne :
 * - autorise uniquement les chiffres
 * - laisse la chaîne vide si l'utilisateur efface tout (pas de 0 automatique)
 * - supprime les zéros non significatifs en début (ex. "080" -> "80")
 */
export function sanitizeNumericString(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/^0+(?=\d)/, '');
}

/**
 * Convertit une chaîne numérique en entier >= 0 (retourne le fallback si vide).
 */
export function parseNumericString(raw: string, fallback = 0): number {
  const cleaned = sanitizeNumericString(raw);
  if (!cleaned) return fallback;
  const parsed = parseInt(cleaned, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}
