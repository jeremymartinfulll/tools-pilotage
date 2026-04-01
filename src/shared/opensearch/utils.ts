/**
 * Utilitaires OpenSearch
 */

export interface OpenSearchHit<T = Record<string, any>> {
  _index: string;
  _id: string;
  _score: number;
  _source: T;
}

export interface ExtractedHits<T = Record<string, any>> {
  hits: OpenSearchHit<T>[];
  total: number;
  maxScore: number | null;
}

/**
 * Extrait les hits d'une réponse OpenSearch brute
 * Gère la structure: response.body.hits.hits
 */
export function extractHits<T = Record<string, any>>(
  response: any
): ExtractedHits<T> {
  try {
    const hitsData = response?.body?.hits;

    if (!hitsData) {
      return {
        hits: [],
        total: 0,
        maxScore: null,
      };
    }

    return {
      hits: hitsData.hits || [],
      total: hitsData.total?.value || hitsData.total || 0,
      maxScore: hitsData.max_score || null,
    };
  } catch (error) {
    console.error('Erreur lors de l\'extraction des hits:', error);
    return {
      hits: [],
      total: 0,
      maxScore: null,
    };
  }
}

/**
 * Extrait uniquement les documents source
 * Utile pour obtenir juste les données sans metadata OpenSearch
 */
export function extractDocuments<T = Record<string, any>>(
  response: any
): T[] {
  const { hits } = extractHits<T>(response);
  return hits.map((hit) => hit._source);
}
