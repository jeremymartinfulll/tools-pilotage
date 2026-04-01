import { Client } from "@opensearch-project/opensearch/.";
import { extractDocuments } from "../..";
import { logger } from "../../../logger";

export async function findOneBy(
  attribute: string,
  value: string,
  client: Client | null,
  index: string,
) {
  if (!client) {
    throw new Error("OpenSearch client is not connected");
  }

  logger.log(
    `🔍 Searching for company with ${attribute}=${value} in index ${index}`,
  );

  const response = await client.search({
    index,
    body: {
      query: {
        match: {
          [attribute]: value,
        },
      },
    },
  });

  return extractDocuments(response)[0] || null;
}

export async function addSoftDelete(
  portalId: string,
  client: Client | null,
  index: string,
) {
  if (!client) {
    throw new Error("OpenSearch client is not connected");
  }

  logger.log(
    `🔍 Adding soft delete for company with portalId=${portalId} in index ${index}`,
  );

  const response = await client.updateByQuery({
    index,
    body: {
      script: {
        source: "ctx._source.is_deleted = params.timestamp",
        lang: "painless",
        params: {
          timestamp: Date.now(),
        },
      },
      query: {
        match: {
          portalId,
        },
      },
    },
  });

  return response;
}

export async function addHardDelete(
  portalId: string,
  client: Client | null,
  index: string,
) {
  if (!client) {
    throw new Error("OpenSearch client is not connected");
  }

  client.deleteByQuery({
    index,
    body: {
      query: {
        match: {
          portalId,
        },
      },
    },
  });

  logger.log(
    `🔍 Hard deleting company with portalId=${portalId} in index ${index}`,
  );
}

export async function removeDeleteFlag(
  portalId: string,
  client: Client | null,
  index: string,
) {
  if (!client) {
    throw new Error("OpenSearch client is not connected");
  }

  logger.log(
    `🔍 Removing delete flag for company with portalId=${portalId} in index ${index}`,
  );

  const response = await client.updateByQuery({
    index,
    body: {
      script: {
        source: "ctx._source.remove('is_deleted')",
        lang: "painless",
      },
      query: {
        match: {
          portalId,
        },
      },
    },
  });

  return response;
}

export async function findByPortalId(
  portalId: string,
  client: Client | null,
  index: string,
) {
  if (!client) {
    throw new Error("OpenSearch client is not connected");
  }

  const response = await client.search({
    index,
    body: {
      query: {
        match: {
          portalId,
        },
      },
    },
  });

  return extractDocuments(response)[0] || null;
}
