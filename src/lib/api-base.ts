const DEFAULT_API_ORIGIN = "http://127.0.0.1:8000";

export function getApiBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_API_URL?.trim() || DEFAULT_API_ORIGIN;

  const normalized = configured.replace(/\/+$/, "");

  return normalized.endsWith("/api/v1")
    ? normalized
    : `${normalized}/api/v1`;
}
