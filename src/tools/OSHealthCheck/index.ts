/**
 * Tool: Healthcheck OpenSearch
 * Vérifie l'état du cluster OpenSearch et affiche les informations
 * Usage:
 *   yarn OSHealthCheck
 */

import { opensearchClient, connectOpenSearch, logger } from "../../shared";

async function main(): Promise<void> {
  try {
    logger.log("🔍 Healthcheck OpenSearch en cours...\n");

    await connectOpenSearch();

    // Informations du cluster
    logger.log("📊 Cluster Information:");
    const clusterInfo = await (opensearchClient as any).client.cluster.health();
    logger.log(`  Status: ${clusterInfo.body.status}`);
    logger.log(`  Nodes: ${clusterInfo.body.number_of_nodes}`);
    logger.log(`  Active shards: ${clusterInfo.body.active_shards}`);
    logger.log(`  Relocating shards: ${clusterInfo.body.relocating_shards}`);
    logger.log(
      `  Initializing shards: ${clusterInfo.body.initializing_shards}`,
    );
    logger.log(`  Unassigned shards: ${clusterInfo.body.unassigned_shards}\n`);

    // Info du serveur
    logger.log("ℹ️  Server Information:");
    const info = await (opensearchClient as any).client.info();
    logger.log(`  Version: ${info.body.version.number}`);

    // Indices
    logger.log("📑 Indices:");
    const indices = await (opensearchClient as any).client.indices.get({
      index: "*",
    });
    const indexNames = Object.keys(indices.body);

    if (indexNames.length === 0) {
      logger.log("  (aucun index)\n");
    } else {
      for (const indexName of indexNames) {
        const stats = (indices as any).body[indexName];
        logger.log(`  - ${indexName}`);
        if (stats.settings?.index) {
          const replicas = stats.settings.index.number_of_replicas ?? "N/A";
          const shards = stats.settings.index.number_of_shards ?? "N/A";
          logger.log(`    Shards: ${shards}, Replicas: ${replicas}`);
        }
      }
      logger.log();
    }

    logger.success("Healthcheck completed successfully!\n");

    await opensearchClient.disconnect();
  } catch (error) {
    logger.error("Healthcheck failed:", error);
    process.exit(1);
  }
}

main().catch((error) => {
  logger.error("Unexpected error:", error);
  process.exit(1);
});
