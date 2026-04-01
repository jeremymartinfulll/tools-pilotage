/**
 * Tool: Restore Company
 * Supprime l'attribut is_deleted des companies de la base de données OpenSearch
 * Usage:
 *   yarn restoreCompany                   (défaut: plateform=fulll)
 *   yarn restoreCompany inexweb           (plateform=inexweb)
 */

import { getIndex, opensearchClient, parseArguments, connectOpenSearch, logger } from "../../shared";
import { removeDeleteFlag } from "../../shared/opensearch/repository/company";

import companyList from "./companyList.json";

async function main(): Promise<void> {
  try {
    const { platform } = parseArguments();

    logger.log(`🔍 Plateforme: ${platform}\n`);

    await connectOpenSearch();
    const indexCompany = getIndex(platform, "company");
    const client = (opensearchClient as any).client;

    logger.log(`📝 Processing ${companyList.length} companies...\n`);

    for (let i = 0; i < companyList.length; i++) {
      const portalId = companyList[i];
      logger.log(
        `[${i + 1}/${companyList.length}] Processing portalId: ${portalId}`,
      );

      await removeDeleteFlag(portalId, client, indexCompany);

      logger.success(`Completed: ${portalId}\n`);
    }

    await opensearchClient.disconnect();
    logger.success('All companies restored successfully!');
  } catch (error) {
    logger.error("Erreur. Usage: yarn restore-company [fulll|inexweb]", error);
    process.exit(1);
  }
}

main().catch((error) => {
  logger.error("Erreur non gérée:", error);
  process.exit(1);
});
