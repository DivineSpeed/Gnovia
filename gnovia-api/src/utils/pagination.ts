import { Model, FilterQuery, SortOrder } from 'mongoose';

// --- Cursor encoding/decoding ---

interface CursorPayload {
  id: string;
  sortValue?: unknown;
}

export function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

export function decodeCursor(cursor: string): CursorPayload {
  try {
    return JSON.parse(Buffer.from(cursor, 'base64url').toString('utf-8'));
  } catch {
    throw new Error('Invalid cursor format');
  }
}

// --- Pagination types ---

export interface PaginationArgs {
  first?: number | null;
  after?: string | null;
  last?: number | null;
  before?: string | null;
}

export interface Edge<T> {
  cursor: string;
  node: T;
}

export interface PageInfo {
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  startCursor: string | null;
  endCursor: string | null;
  totalCount: number;
}

export interface Connection<T> {
  edges: Edge<T>[];
  pageInfo: PageInfo;
}

// --- Connection builder ---

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

interface BuildConnectionOptions<T> {
  model: Model<T>;
  filter?: FilterQuery<T>;
  sort?: Record<string, SortOrder>;
  pagination: PaginationArgs;
}

export async function buildConnection<T extends { _id: any }>(
  options: BuildConnectionOptions<T>,
): Promise<Connection<T>> {
  const { model, filter = {}, sort = { _id: 1 }, pagination } = options;
  const { first, after, last, before } = pagination;

  // Determine limit (cap at MAX_PAGE_SIZE)
  const requestedLimit = first ?? last ?? DEFAULT_PAGE_SIZE;
  const limit = Math.min(Math.max(requestedLimit, 1), MAX_PAGE_SIZE);

  // Build cursor-based query conditions
  const query: FilterQuery<T> = { ...filter };

  if (after) {
    const { id } = decodeCursor(after);
    (query as any)._id = { ...(query as any)._id, $gt: id };
  }

  if (before) {
    const { id } = decodeCursor(before);
    (query as any)._id = { ...(query as any)._id, $lt: id };
  }

  // For backward pagination, reverse the sort
  let effectiveSort = { ...sort };
  if (last && !first) {
    effectiveSort = Object.fromEntries(
      Object.entries(sort).map(([key, val]) => [
        key,
        val === 1 || val === 'asc' ? -1 : 1,
      ]),
    ) as Record<string, SortOrder>;
  }

  // Count total matching the original filter (without cursor)
  const totalCount = await model.countDocuments(filter);

  // Fetch one extra to determine if there are more pages
  let results = await model
    .find(query)
    .sort(effectiveSort)
    .limit(limit + 1)
    .lean<T[]>();

  const hasMore = results.length > limit;
  if (hasMore) {
    results = results.slice(0, limit);
  }

  // Reverse results back for backward pagination
  if (last && !first) {
    results.reverse();
  }

  // Build edges
  const edges: Edge<T>[] = results.map((doc) => ({
    cursor: encodeCursor({ id: (doc as any)._id.toString() }),
    node: doc,
  }));

  return {
    edges,
    pageInfo: {
      hasNextPage: first ? hasMore : !!before,
      hasPreviousPage: last ? hasMore : !!after,
      startCursor: edges.length > 0 ? edges[0].cursor : null,
      endCursor: edges.length > 0 ? edges[edges.length - 1].cursor : null,
      totalCount,
    },
  };
}
