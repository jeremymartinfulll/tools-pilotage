/**
 * Tool: Remove Company
 * Supprime les companies de la base de données OpenSearch
 * Usage:
 *   yarn removeCompany                    (défaut: plateform=fulll, softDelete)
 *   yarn removeCompany hard               (plateform=fulll, hardDelete)
 *   yarn removeCompany inexweb            (plateform=inexweb, softDelete)
 *   yarn removeCompany hard inexweb       (plateform=inexweb, hardDelete)
 */

import { getIndex, opensearchClient, parseArguments, connectOpenSearch, logger } from "../../shared";
import {
  addSoftDelete,
  addHardDelete,
} from "../../shared/opensearch/repository/company";
import { removeCompanyInUserAccess } from "../../shared/opensearch/repository/userAccess";

import companyList from "./companyList.json";

async function main(): Promise<void> {
  try {
    const { platform, hasFlag } = parseArguments();
    const hardDelete = hasFlag('hard');

    logger.log(`🔍 Mode: ${hardDelete ? "Hard Delete" : "Soft Delete"}`);
    logger.log(`🔍 Plateforme: ${platform}\n`);

    await connectOpenSearch();
    const indexCompany = getIndex(platform, "company");
    const indexUserAccess = getIndex(platform, "userAccess");
    const client = (opensearchClient as any).client;

    logger.log(`📝 Processing ${companyList.length} companies...\n`);

    for (let i = 0; i < companyList.length; i++) {
      const portalId = companyList[i];
      logger.log(
        `[${i + 1}/${companyList.length}] Processing portalId: ${portalId}`,
      );

      if (!hardDelete) {
        await addSoftDelete(portalId, client, indexCompany);
      } else {
        await addHardDelete(portalId, client, indexCompany);
      }

      await removeCompanyInUserAccess(parseInt(portalId, 10), client, indexUserAccess);

      logger.success(`Completed: ${portalId}\n`);
    }

    await opensearchClient.disconnect();
  } catch (error) {
    logger.error("Erreur. Usage: yarn remove-company [hard] [fulll|inexweb]", error);
    process.exit(1);
  }
}

main().catch((error) => {
  logger.error("Erreur non gérée:", error);
  process.exit(1);
});
