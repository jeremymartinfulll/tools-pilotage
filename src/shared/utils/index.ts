/**
 * Utilitaires partagés pour tous les outils
 */

import { config } from '../config';
import { opensearchClient } from '../opensearch/client';

export interface ParsedArguments {
  /** Plateforme cible : "fulll" (défaut) ou "inexweb" */
  platform: 'fulll' | 'inexweb';
  /** Arguments bruts (en minuscules) */
  rawArgs: string[];
  /** Vérifie la présence d'un flag, ex: hasFlag('hard') */
  hasFlag: (flag: string) => boolean;
  /** Récupère l'argument positionnel à l'index donné */
  getPositional: (index: number) => string | undefined;
}

/**
 * Parse les arguments de la ligne de commande (process.argv).
 * Extrait automatiquement la plateforme (fulll/inexweb).
 *
 * @example
 * const { platform, hasFlag } = parseArguments();
 * const isHard = hasFlag('hard');   // yarn remove-company hard
 */
export function parseArguments(): ParsedArguments {
  const rawArgs = process.argv.slice(2).map(arg => arg.toLowerCase());
  const platform: 'fulll' | 'inexweb' = rawArgs.includes('inexweb') ? 'inexweb' : 'fulll';

  return {
    platform,
    rawArgs,
    hasFlag: (flag: string) => rawArgs.includes(flag.toLowerCase()),
    getPositional: (index: number) => rawArgs[index],
  };
}

/**
 * Connecte le client OpenSearch en utilisant la configuration depuis les variables d'environnement.
 * Raccourci pour éviter de dupliquer le bloc de config dans chaque outil.
 *
 * @example
 * await connectOpenSearch();
 * const client = (opensearchClient as any).client;
 */
export async function connectOpenSearch(): Promise<void> {
  await opensearchClient.connect({
    node: config.opensearch.url,
    username: config.opensearch.username,
    password: config.opensearch.password,
    ssl: config.opensearch.ssl ? { rejectUnauthorized: false } : undefined,
  });
}
