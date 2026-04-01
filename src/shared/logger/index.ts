/**
 * Logger centralisé
 * Fournit une interface de logging uniforme pour tous les outils.
 * Peut être étendu pour écrire dans un fichier, ajouter des timestamps, etc.
 */

export const logger = {
  /** Log générique / messages avec emojis personnalisés */
  log: (...args: unknown[]): void => console.log(...args),

  /** Message informatif — préfixe ℹ️ */
  info: (msg: string, ...args: unknown[]): void => console.log(`ℹ️  ${msg}`, ...args),

  /** Succès — préfixe ✅ */
  success: (msg: string, ...args: unknown[]): void => console.log(`✅ ${msg}`, ...args),

  /** Avertissement — préfixe ⚠️ */
  warn: (msg: string, ...args: unknown[]): void => console.warn(`⚠️  ${msg}`, ...args),

  /** Erreur — préfixe ❌ */
  error: (msg: string, ...args: unknown[]): void => console.error(`❌ ${msg}`, ...args),
};
