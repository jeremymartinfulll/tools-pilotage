import { Client } from "@opensearch-project/opensearch";
import { opensearchClient } from "../../client";
import { logger } from "../../../logger";

interface UpdateResult {
  updated: number;
  failed: number;
  details: Array<{ userId: string; success: boolean; error?: string }>;
}

/**
 * Trouve tous les users qui ont un portalId dans l'un des champs companies_xxx
 * et supprime ce portalId de ces champs
 * Les users peuvent avoir plusieurs champs companies_1234, companies_7845, etc.
 */
export async function removeCompanyInUserAccess(
  portalId: number,
  client: Client | null,
  index: string,
): Promise<UpdateResult> {
  logger.log(
    `🔍 Searching and removing company ${portalId} from index ${index}`,
  );

  if (!opensearchClient.isReady()) {
    throw new Error("OpenSearch client is not connected");
  }

  try {
    const result: UpdateResult = {
      updated: 0,
      failed: 0,
      details: [],
    };

    // Utiliser scrollDocuments pour récupérer tous les users
    const allUsers = await (opensearchClient as any).scrollDocuments(index);

    // Parcourir les users et chercher ceux qui contiennent l'id
    for (const user of allUsers) {
      const userData = user._source;
      let needsUpdate = false;
      const updatedData = { ...userData };

      // Chercher et supprimer le portalId des champs dynamiques companies_xxx
      for (const [key, value] of Object.entries(updatedData)) {
        if (key.startsWith("companies_") && Array.isArray(value)) {
          const originalLength = value.length;
          // Filtrer pour supprimer le portalId
          updatedData[key] = (value as number[]).filter(id => id !== portalId);
          
          // Si la longueur a changé, le portalId était présent
          if (updatedData[key].length < originalLength) {
            needsUpdate = true;
          }
        }
      }

      // Si des changements ont été faits, mettre à jour le document
      if (needsUpdate) {
        try {
          await client?.index({
            index,
            id: user._id,
            body: updatedData,
          });
          result.updated++;
          result.details.push({ userId: user._id, success: true });
          logger.success(`Updated: ${user._id}`);
        } catch (error: any) {
          result.failed++;
          result.details.push({
            userId: user._id,
            success: false,
            error: error.message,
          });
          logger.error(`Failed: ${user._id} - ${error.message}`);
        }
      }
    }

    logger.success(
      `Complete: ${result.updated} user(s) updated, ${result.failed} failed`,
    );

    return result;
  } catch (error) {
    logger.error(`Error removing company from users: ${error}`);
    throw error;
  }
}
