/**
 * Tool: CSV Company Export
 * Génère un fichier CSV avec les informations des companies
 * Colonnes: portalId, name, lastExercice, obligationsLastGeneration
 * Usage:
 *   yarn csvExport                   (défaut: plateform=fulll)
 *   yarn csvExport inexweb           (plateform=inexweb)
 */

import { existsSync, writeFileSync } from "fs";
import { join } from "path";
import { getIndex, opensearchClient, parseArguments, connectOpenSearch, logger } from "../../shared";
import { findByPortalId } from "../../shared/opensearch/repository/company";

import companyList from "./companyList.json";

interface CompanyRow {
  portalId: string;
  name: string;
  lastExercice: string;
  obligationsLastGeneration: string;
}

function escapeCsvValue(value: any): string {
  if (value === null || value === undefined) {
    return "";
  }

  const stringValue = String(value);

  // Si la valeur contient une virgule, des guillemets ou des retours à la ligne, la mettre entre guillemets
  if (stringValue.includes(",") || stringValue.includes('"') || stringValue.includes("\n")) {
    // Échapper les guillemets en les doublant
    return `"${stringValue.replace(/"/g, '""')}"`;
  }

  return stringValue;
}

function generateCsv(rows: CompanyRow[]): string {
  // En-tête
  const header = ["portalId", "name", "lastExercice", "obligationsLastGeneration"].map(escapeCsvValue).join(",");

  // Lignes
  const lines = rows.map((row) => {
    return [
      escapeCsvValue(row.portalId),
      escapeCsvValue(row.name),
      escapeCsvValue(row.lastExercice),
      escapeCsvValue(row.obligationsLastGeneration),
    ].join(",");
  });

  return [header, ...lines].join("\n");
}

async function main(): Promise<void> {
  try {
    const { platform } = parseArguments();

    logger.log(`🔍 Plateforme: ${platform}\n`);

    await connectOpenSearch();
    const indexCompany = getIndex(platform, "company");
    const client = (opensearchClient as any).client;

    logger.log(`📝 Processing ${companyList.length} companies...\n`);

    const rows: CompanyRow[] = [];

    for (let i = 0; i < companyList.length; i++) {
      const portalId = companyList[i];
      logger.log(
        `[${i + 1}/${companyList.length}] Processing portalId: ${portalId}`,
      );

      const company = await findByPortalId(portalId, client, indexCompany);

      if (company) {
        rows.push({
          portalId: company.portalId || "",
          name: company.name || "",
          lastExercice: company.lastExercice || "",
          obligationsLastGeneration: company.obligationsLastGeneration || "",
        });
        logger.success(`Found: ${company.name}\n`);
      } else {
        logger.warn(`Not found: ${portalId}\n`);
        rows.push({
          portalId,
          name: "NOT FOUND",
          lastExercice: "",
          obligationsLastGeneration: "",
        });
      }
    }

    // Générer le fichier CSV
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").split("T")[0];
    const filename = `companies-export_${timestamp}.csv`;
    const filepath = join(__dirname, filename);

    const csv = generateCsv(rows);
    writeFileSync(filepath, csv, "utf-8");

    logger.log(`\n📊 CSV generated: ${filepath}`);
    logger.log(`📈 Total companies: ${rows.length}`);

    await opensearchClient.disconnect();
  } catch (error) {
    logger.error("Erreur. Usage: yarn csv-export [fulll|inexweb]", error);
    process.exit(1);
  }
}

main().catch((error) => {
  logger.error("Erreur non gérée:", error);
  process.exit(1);
});
