# tools-pilotage

Boîte à outils utilitaires pour le projet **Pilotage**. Collection de scripts TypeScript exécutables via Yarn.

> Documentation complète : [docs/PROJECT.md](docs/PROJECT.md)

---

## Prérequis

- Node.js ≥ 22
- Yarn 4+

## Installation

```bash
yarn install
cp .env.example .env  # puis renseigner les variables
```

## Outils disponibles

| Commande | Description | Arguments |
|---|---|---|
| `yarn OSHealthCheck` | Healthcheck du cluster OpenSearch | — |
| `yarn removeCompany` | Supprime des companies (soft delete par défaut) | `[hard]` `[inexweb]` |
| `yarn restoreCompany` | Retire le flag `is_deleted` des companies | `[inexweb]` |
| `yarn failHistory` | Analyse les erreurs du fail-history | `[domainKey]` `[inexweb]` |
| `yarn csvExport` | Exporte les données companies en CSV | `[inexweb]` |

## Configuration

| Variable | Défaut | Description |
|---|---|---|
| `OPENSEARCH_URL` | `http://localhost:9200` | URL du cluster OpenSearch |
| `OPENSEARCH_USER` | — | Identifiant (optionnel) |
| `OPENSEARCH_PASSWORD` | — | Mot de passe (optionnel) |
| `OPENSEARCH_SSL` | `false` | Activer le SSL (`true`/`false`) |

## Ajouter un outil

```bash
mkdir src/tools/my-tool
```

```typescript
// src/tools/my-tool/index.ts
import { parseArguments, connectOpenSearch, logger, opensearchClient } from '../../shared';

async function main(): Promise<void> {
  const { platform, hasFlag } = parseArguments();
  await connectOpenSearch();
  // ...
  await opensearchClient.disconnect();
}

main().catch((error) => {
  logger.error('Unhandled error:', error);
  process.exit(1);
});
```

Puis ajouter le script dans `package.json` :

```json
"my-tool": "ts-node src/tools/my-tool/index.ts"
```

