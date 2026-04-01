/**
 * Exports OpenSearch
 */

export { opensearchClient } from "./client";
export { extractHits, extractDocuments } from "./utils";
export type { OpenSearchConfig, SearchOptions, SearchResult } from "./types";
export type { OpenSearchHit, ExtractedHits } from "./utils";

export const indices = {
  obligation: "obligations",
  company: "companies",
  companiesCache: "companies-cache",
  quality: "qualities",
  accessLog: "access-log",
  incomeTax: "income-tax",
  comments: "comments",
  tasks: "tasks",
  social: "social",
  userAccess: "user-access",
  jdcAccounts: "jdc-accounts",
  credCompanies: "cred-companies",
  failHistory: "fail-history",
};

export function getIndex(plateform: string = "fulll", index: string): string {
  if (Object.keys(indices).includes(index as any)) {
    return `${plateform}-${indices[index as keyof typeof indices]}`;
  } else {
    throw new Error(`Index ${index} is not defined in indices`);
  }
}
