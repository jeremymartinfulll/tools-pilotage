import { Client } from "@opensearch-project/opensearch";
import { logger } from "../../../logger";

/**
 * Interface pour les résultats de l'agrégation des erreurs domainKey
 */
export interface DomainKeyErrorResult {
  portalIds: string[];
  totalPortalsWithOnlyDomainKeyErrors: number;
}

/**
 * Interface pour les stats d'erreurs groupées par erreur
 */
export interface ErrorStats {
  [errorMessage: string]: {
    total: number;
    portalIds: Array<{
      portalId: string;
      count: number;
    }>;
  };
}

/**
 * Récupère les portalIds où TOUTES les erreurs sont "Impossible de résoudre domainKey."
 */
export async function getPortalsWithOnlyDomainKeyErrors(
  client: Client | null,
  index: string = "fulll-fail-history",
): Promise<DomainKeyErrorResult> {
  if (!client) {
    throw new Error("OpenSearch client is not connected");
  }

  logger.log(
    `🔍 Searching for portals with only domain key errors in index ${index}`,
  );

  const portalStats: Record<string, { total: number; domainKeyErrors: number }> = {};
  let after: any = undefined;
  let hasMore = true;
  let totalBucketsProcessed = 0;

  // Récupérer tous les portalIds avec stats
  while (hasMore) {
    const body: any = {
      size: 0,
      aggs: {
        by_portal_id: {
          terms: {
            field: "portalId",
            size: 10000,
            ...(after && { after }),
          },
          aggs: {
            domain_key_errors: {
              filter: {
                match: {
                  error: "Impossible de résoudre domainKey.",
                },
              },
            },
          },
        },
      },
    };

    const response = await client.search({
      index,
      body,
    });

    const responseData = (response as any).body || response;
    const buckets = responseData.aggregations?.by_portal_id?.buckets || [];

    buckets.forEach((bucket: any) => {
      const portalId = bucket.key.toString();
      portalStats[portalId] = {
        total: bucket.doc_count,
        domainKeyErrors: bucket.domain_key_errors?.doc_count || 0,
      };
    });

    totalBucketsProcessed += buckets.length;
    logger.log(
      `  📦 Retrieved ${buckets.length} bucket(s), total: ${totalBucketsProcessed}`,
    );

    if (buckets.length < 10000) {
      hasMore = false;
    } else {
      after = buckets[buckets.length - 1].key;
    }
  }

  const portalIds = Object.entries(portalStats)
    .filter(([_, stats]) => stats.total === stats.domainKeyErrors && stats.total > 0)
    .map(([portalId]) => portalId);

  logger.success(
    `Found ${portalIds.length} portal(s) with only domain key errors`,
  );

  return {
    portalIds,
    totalPortalsWithOnlyDomainKeyErrors: portalIds.length,
  };
}

/**
 * Récupère TOUTES les erreurs du fail-history groupées par message d'erreur
 * Retourne pour chaque erreur la liste des portalIds avec leur count
 */
export async function getAllErrorStats(
  client: Client | null,
  index: string = "fulll-fail-history",
): Promise<ErrorStats> {
  if (!client) {
    throw new Error("OpenSearch client is not connected");
  }

  logger.log(`🔍 Analyzing all errors in index ${index}`);

  const errorStats: ErrorStats = {};
  let after: any = undefined;
  let hasMore = true;
  let totalBucketsProcessed = 0;

  // Récupérer tous les messages d'erreur avec leurs portalIds
  while (hasMore) {
    const body: any = {
      size: 0,
      aggs: {
        by_error: {
          terms: {
            field: "error.keyword",
            size: 10000,
            ...(after && { after }),
          },
          aggs: {
            portals: {
              terms: {
                field: "portalId",
                size: 100000,
              },
            },
          },
        },
      },
    };

    const response = await client.search({
      index,
      body,
    });

    const responseData = (response as any).body || response;
    const buckets = responseData.aggregations?.by_error?.buckets || [];

    buckets.forEach((bucket: any) => {
      const errorMessage = bucket.key;
      const portalBuckets = bucket.portals?.buckets || [];

      const filteredPortals = portalBuckets
        .filter((p: any) => p.key.toString() !== "undefined" && p.key.toString() !== "unknown")
        .map((p: any) => ({
          portalId: p.key.toString(),
          count: p.doc_count,
        }));

      const total = filteredPortals.reduce((sum: number, p: any) => sum + p.count, 0);

      errorStats[errorMessage] = {
        total,
        portalIds: filteredPortals,
      };
    });

    totalBucketsProcessed += buckets.length;
    logger.log(
      `  📦 Retrieved ${buckets.length} error type(s), total: ${totalBucketsProcessed}`,
    );

    if (buckets.length < 10000) {
      hasMore = false;
    } else {
      after = buckets[buckets.length - 1].key;
    }
  }

  logger.success(`Found ${totalBucketsProcessed} different error type(s)`);

  return errorStats;
}
