# Tools Pilotage - Documentation

## 📋 Vue d'ensemble

**Tools Pilotage** est une boîte à outils utilitaires conçue pour supporter le projet **Pilotage**. Elle fournit une collection de scripts TypeScript exécutables via une CLI simple et efficace basée sur Yarn.

### Objectif
Centraliser et rendre accessible tous les scripts utilitaires nécessaires au développement et à la maintenance de Pilotage, avec une interface CLI cohérente et facile à utiliser.

---

## 🏗️ Architecture

### Structure des dossiers

```
tools-pilotage/
├── src/
│   ├── tools/                    # Outils individuels
│   │   ├── OSHealthCheck/        # Healthcheck du cluster OpenSearch
│   │   │   └── index.ts
│   │   ├── CSVCompanyError/      # Export CSV des companies en erreur
│   │   │   ├── index.ts
│   │   │   └── companyList.json
│   │   ├── failHistory/          # Analyse des erreurs fail-history
│   │   │   └── index.ts
│   │   ├── removeCompany/        # Suppression de companies (soft/hard)
│   │   │   ├── index.ts
│   │   │   └── companyList.json
│   │   └── restoreCompany/       # Restauration de companies supprimées
│   │       ├── index.ts
│   │       └── companyList.json
│   │
│   └── shared/                   # Code commun à tous les outils
│       ├── index.ts              # Exports centralisés (point d'entrée unique)
│       ├── config.ts             # Variables d'environnement
│       ├── logger/               # Logging centralisé
│       │   └── index.ts
│       ├── utils/                # Fonctions utilitaires (parseArguments, connectOpenSearch)
│       │   └── index.ts
│       └── opensearch/           # Client & repositories OpenSearch
│           ├── client.ts
│           ├── types.ts
│           ├── utils.ts
│           ├── index.ts
│           └── repository/
│               ├── company/
│               ├── failHistory/
│               └── userAccess/
│
├── docs/                         # Documentation
│   └── PROJECT.md                # Ce fichier
│
├── package.json
├── tsconfig.json
├── .env.example                  # Exemple de variables d'environnement
└── README.md                     # README principal
```

### Principes

- **Un outil = Un dossier** : Chaque outil utilitaire a son propre dossier sous `src/tools/`
- **Code partagé centralisé** : Toute logique commune va dans `src/shared/`
- **Indépendance** : Chaque outil peut fonctionner indépendamment
- **Cohérence** : Interface CLI uniforme pour tous les outils

---

## 🚀 Usage - CLI

### Exécuter un outil

```bash
yarn tool-name [arguments]
```

**Exemples :**
```bash
yarn OSHealthCheck
yarn removeCompany hard inexweb
yarn restoreCompany
yarn failHistory domainKey
yarn csvExport inexweb
```

### Ajouter un nouvel outil

1. **Créer le dossier** :
   ```bash
   mkdir src/tools/my-tool
   ```

2. **Créer le fichier principal** `src/tools/my-tool/index.ts` :
   ```typescript
   import { parseArguments, connectOpenSearch, logger, opensearchClient } from '../../shared';

   async function main(): Promise<void> {
     const { platform, hasFlag } = parseArguments();
     logger.log(`Platform: ${platform}`);

     await connectOpenSearch();
     // Logique du tool...
     await opensearchClient.disconnect();
   }

   main().catch((error) => {
     logger.error('Unhandled error:', error);
     process.exit(1);
   });
   ```

3. **Ajouter un script dans `package.json`** :
   ```json
   {
     "scripts": {
       "my-tool": "ts-node src/tools/my-tool/index.ts"
     }
   }
   ```

4. **Utiliser** :
   ```bash
   yarn my-tool
   ```

---

## 📦 Fonctionnalités partagées

Tout le code commun est accessible via un import unique depuis `../../shared`.

### Logger — `shared/logger`

Système de logging centralisé avec préfixes automatiques.

```typescript
import { logger } from '../../shared';

logger.log('Message générique');       // console.log passthrough
logger.info('Démarrage...');           // ℹ️  Démarrage...
logger.success('Terminé !');           // ✅ Terminé !
logger.warn('Attention...');           // ⚠️  Attention...
logger.error('Erreur critique');       // ❌ Erreur critique
```

### Utils — `shared/utils`

#### `parseArguments()`

Parse les arguments `process.argv` et extrait automatiquement la plateforme.

```typescript
import { parseArguments } from '../../shared';

const { platform, hasFlag, getPositional } = parseArguments();
// yarn my-tool hard inexweb
// platform        => 'inexweb'
// hasFlag('hard') => true
// getPositional(0) => 'hard'
```

| Propriété | Type | Description |
|---|---|---|
| `platform` | `'fulll' \| 'inexweb'` | Plateforme extraite des args (défaut : `fulll`) |
| `hasFlag(flag)` | `(string) => boolean` | Vérifie la présence d'un flag |
| `getPositional(i)` | `(number) => string \| undefined` | Récupère le ième argument |
| `rawArgs` | `string[]` | Arguments bruts en minuscules |

#### `connectOpenSearch()`

Connecte le client OpenSearch depuis les variables d'environnement. Remplace le bloc de config répétitif.

```typescript
import { connectOpenSearch, opensearchClient } from '../../shared';

await connectOpenSearch();
const client = (opensearchClient as any).client;
// ...
await opensearchClient.disconnect();
```

### OpenSearch — `shared/opensearch`

- **`opensearchClient`** : singleton avec `connect()`, `disconnect()`, `search()`, `scrollDocuments()`, etc.
- **`getIndex(platform, key)`** : retourne le nom d'index préfixé (`fulll-companies`, etc.)
- **Repositories** : `company`, `failHistory`, `userAccess`

---

## 🔧 Configuration

### Variables d'environnement

Copier `.env.example` en `.env` et renseigner les valeurs.

| Variable | Défaut | Description |
|---|---|---|
| `OPENSEARCH_URL` | `http://localhost:9200` | URL du cluster OpenSearch |
| `OPENSEARCH_USER` | — | Identifiant (optionnel) |
| `OPENSEARCH_PASSWORD` | — | Mot de passe (optionnel) |
| `OPENSEARCH_SSL` | `false` | Activer le SSL (`true`/`false`) |

---

## 🛠️ Outils disponibles

| Commande | Description | Arguments |
|---|---|---|
| `yarn OSHealthCheck` | Healthcheck du cluster OpenSearch | — |
| `yarn removeCompany` | Supprime des companies (soft delete par défaut) | `[hard]` `[inexweb]` |
| `yarn restoreCompany` | Retire le flag `is_deleted` des companies | `[inexweb]` |
| `yarn failHistory` | Analyse les erreurs du fail-history | `[domainKey]` `[inexweb]` |
| `yarn csvExport` | Exporte les données companies en CSV | `[inexweb]` |

---

## 📝 Notes de développement

- **Langage** : TypeScript
- **Package manager** : Yarn
- **Tests** : À ajouter selon les besoins

---

## 🔄 Évolution

Pour ajouter un nouvel outil : voir la section [Ajouter un nouvel outil](#ajouter-un-nouvel-outil).
