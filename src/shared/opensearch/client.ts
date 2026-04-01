/**
 * Client OpenSearch réutilisable
 */

import { Client } from '@opensearch-project/opensearch';
import type { OpenSearchConfig, SearchOptions, SearchResult } from './types';
import { logger } from '../logger';

class OpenSearchClient {
  private client: Client | null = null;
  private isConnected = false;

  /**
   * Initialise le client OpenSearch
   */
  async connect(config: OpenSearchConfig): Promise<void> {
    if (this.isConnected) {
      logger.warn('OpenSearch client already connected');
      return;
    }

    try {
      const clientConfig: any = {
        node: config.node,
      };

      if (config.username && config.password) {
        clientConfig.auth = {
          username: config.username,
          password: config.password,
        };
      }

      if (config.ssl) {
        clientConfig.ssl = config.ssl;
      }

      this.client = new Client(clientConfig);

      // Test la connexion
      await this.client.info();
      this.isConnected = true;
      logger.success('OpenSearch connected');
    } catch (error) {
      logger.error('Failed to connect to OpenSearch:', error);
      throw error;
    }
  }

  /**
   * Vérifie que le client est connecté
   */
  private ensureConnected(): void {
    if (!this.client || !this.isConnected) {
      throw new Error('OpenSearch client is not connected. Call connect() first.');
    }
  }

  /**
   * Effectue une recherche
   */
  async search<T = Record<string, any>>(options: SearchOptions): Promise<SearchResult<T>> {
    this.ensureConnected();

    const response = await this.client!.search({
      index: options.index,
      body: {
        size: options.size ?? 10,
        from: options.from ?? 0,
        query: options.query ?? { match_all: {} },
      },
    });

    return response as any as SearchResult<T>;
  }

  /**
   * Récupère un document par ID
   */
  async getDocument<T = Record<string, any>>(
    index: string,
    id: string
  ): Promise<T | null> {
    this.ensureConnected();

    try {
      const response = await this.client!.get({
        index,
        id,
      });

      return (response as any)._source as T;
    } catch (error: any) {
      if (error.statusCode === 404) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Insère/met à jour un document
   */
  async indexDocument(
    index: string,
    id: string,
    document: Record<string, any>
  ): Promise<string> {
    this.ensureConnected();

    const response = await this.client!.index({
      index,
      id,
      body: document,
    });

    return (response as any)._id;
  }

  /**
   * Supprime un document
   */
  async deleteDocument(index: string, id: string): Promise<boolean> {
    this.ensureConnected();

    const response = await this.client!.delete({
      index,
      id,
    });

    return (response as any).result === 'deleted';
  }

  /**
   * Crée un index
   */
  async createIndex(index: string, settings?: Record<string, any>): Promise<void> {
    this.ensureConnected();

    try {
      await this.client!.indices.create({
        index,
        body: settings,
      });
      logger.success(`Index "${index}" created`);
    } catch (error: any) {
      if (error.statusCode === 400 && error.body?.error?.type === 'resource_already_exists_exception') {
        logger.info(`Index "${index}" already exists`);
      } else {
        throw error;
      }
    }
  }

  /**
   * Supprime un index
   */
  async deleteIndex(index: string): Promise<void> {
    this.ensureConnected();

    try {
      await this.client!.indices.delete({ index });
      logger.success(`Index "${index}" deleted`);
    } catch (error: any) {
      if (error.statusCode === 404) {
        logger.info(`Index "${index}" doesn't exist`);
      } else {
        throw error;
      }
    }
  }

  /**
   * Récupère tous les documents avec scroll
   * Idéal pour traiter de grandes quantités de données
   */
  async scrollDocuments<T = Record<string, any>>(
    index: string,
    query?: Record<string, any>,
    scrollSize: number = 1000,
    scrollTimeout: string = '5m',
  ): Promise<Array<{ _id: string; _source: T }>> {
    this.ensureConnected();

    const documents: Array<{ _id: string; _source: T }> = [];

    try {
      // Premier search avec scroll
      let response: any = await this.client!.search({
        index,
        scroll: scrollTimeout,
        body: {
          size: scrollSize,
          query: query ?? { match_all: {} },
        },
      });

      // Accéder à scrollId - peut être à différents niveaux selon la version
      let scrollId = response._scroll_id || response.body?._scroll_id;
      let hits = response.body?.hits?.hits || response.hits?.hits || [];

      while (hits.length > 0) {
        // Ajouter les documents de cette page
        for (const hit of hits) {
          documents.push({
            _id: hit._id,
            _source: hit._source as T,
          });
        }

        if (!scrollId) {
          logger.warn('ScrollId lost, stopping scroll');
          break;
        }

        // Récupérer la page suivante
        response = await this.client!.scroll({
          scroll: scrollTimeout,
          scroll_id: scrollId,
        });

        scrollId = response._scroll_id || response.body?._scroll_id;
        hits = response.body?.hits?.hits || response.hits?.hits || [];
      }

      // Nettoyer le scroll
      if (scrollId) {
        try {
          await this.client!.clearScroll({ scroll_id: scrollId });
        } catch {
          // Ignore les erreurs de clear scroll
        }
      }

      return documents;
    } catch (error) {
      logger.error('Error scrolling documents:', error);
      throw error;
    }
  }

  /**
   * Ferme la connexion
   */
  async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.close();
      this.isConnected = false;
      logger.success('OpenSearch disconnected');
    }
  }

  /**
   * Vérifie si le client est connecté
   */
  isReady(): boolean {
    return this.isConnected;
  }
}

// Export un singleton
export const opensearchClient = new OpenSearchClient();
