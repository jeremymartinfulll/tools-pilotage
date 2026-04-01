/**
 * Tool: Fail History
 * Analyzes fail-history index and groups errors by message
 * 
 * Usage:
 *   yarn failHistory              (liste tous les erreurs groupées par message)
 *   yarn failHistory domainKey    (portals avec UNIQUEMENT des erreurs domainKey)
 */

import * as fs from "fs";
import * as path from "path";
import { getIndex, opensearchClient, parseArguments, connectOpenSearch, logger } from "../../shared";
import {
  getPortalsWithOnlyDomainKeyErrors,
  getAllErrorStats,
} from "../../shared/opensearch/repository/failHistory";

async function main(): Promise<void> {
  try {
    const { platform, getPositional } = parseArguments();
    const command = getPositional(0) || "all";

    logger.log(`🔍 Platform: ${platform}`);
    if (command === "domainkey") {
      logger.log(`📝 Mode: Domain Key errors only\n`);
    } else {
      logger.log(`📝 Mode: All errors stats\n`);
    }

    await connectOpenSearch();
    const indexFailHistory = getIndex(platform, "failHistory");
    const client = (opensearchClient as any).client;

    let result: any;
    let filename: string;

    if (command === "domainkey") {
      // Mode: portals avec UNIQUEMENT des erreurs domainKey
      result = await getPortalsWithOnlyDomainKeyErrors(client, indexFailHistory);
      filename = `fail-history-domainkey-${platform}`;
    } else {
      // Mode: toutes les erreurs groupées par message d'erreur
      const errorStats = await getAllErrorStats(client, indexFailHistory);

      result = {
        totalErrorTypes: Object.keys(errorStats).length,
        errors: errorStats,
      };
      filename = `fail-history-all-errors-${platform}`;
    }

    // Créer le répertoire s'il n'existe pas
    const outputDir = __dirname;
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, -5);
    const filepath = path.join(outputDir, `${filename}_${timestamp}.json`);

    // Sauvegarder en JSON
    fs.writeFileSync(filepath, JSON.stringify(result, null, 2));

    logger.success(`Results saved to: ${filepath}`);

    if (command === "domainkey") {
      logger.log(
        `📊 Found: ${(result as any).totalPortalsWithOnlyDomainKeyErrors} portal(s) with only domain key errors`,
      );
    } else {
      logger.log(`📊 Found: ${(result as any).totalErrorTypes} different error type(s)`);
    }

    await opensearchClient.disconnect();
  } catch (error) {
    logger.error("Error. Usage: yarn failHistory [all|domainKey] [fulll|inexweb]", error);
    process.exit(1);
  }
}

main().catch((error) => {
  logger.error("Unhandled error:", error);
  process.exit(1);
});
