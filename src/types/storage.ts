export interface StorageBackendStatus {
  enabled: boolean;
  healthy: boolean;
  error?: string;
  status?: string;
  points_count?: number;
}

export interface StorageHealth {
  mode: string;
  local: {
    enabled: boolean;
    healthy: boolean;
    vectors: number;
  };
  postgres: StorageBackendStatus;
  redis: StorageBackendStatus;
  opensearch: StorageBackendStatus;
  qdrant: StorageBackendStatus;
}

export interface StorageSearchResult {
  query: string;
  items: Record<string, any>[];
  total: number;
}
