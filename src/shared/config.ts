/**
 * Configuration des variables d'environnement
 */

import 'dotenv/config';

export const config = {
  opensearch: {
    url: process.env.OPENSEARCH_URL || 'http://localhost:9200',
    username: process.env.OPENSEARCH_USER,
    password: process.env.OPENSEARCH_PASSWORD,
    ssl: process.env.OPENSEARCH_SSL === 'true',
  },
};

export default config;
