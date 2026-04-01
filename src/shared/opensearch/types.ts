/**
 * Types partagés pour OpenSearch
 */

export interface OpenSearchConfig {
  node: string;
  username?: string;
  password?: string;
  ssl?: {
    rejectUnauthorized?: boolean;
  };
}

export interface SearchOptions {
  index: string;
  size?: number;
  from?: number;
  query?: Record<string, any>;
}

export interface SearchResult<T = Record<string, any>> {
  hits: {
    total: { value: number };
    hits: Array<{
      _index: string;
      _id: string;
      _score: number;
      _source: T;
    }>;
  };
}
