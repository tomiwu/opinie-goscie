export function dashboardAuthorized(
  dashboardToken: string | undefined,
  headers: Record<string, string | undefined>,
  searchParams: URLSearchParams,
): boolean {
  if (dashboardToken === undefined) return true;
  if (searchParams.get("token") === dashboardToken) return true;
  return bearerMatches(headers["authorization"], dashboardToken);
}

function bearerMatches(header: string | undefined, token: string): boolean {
  if (header === undefined) return false;
  const prefix = "Bearer ";
  if (!header.startsWith(prefix)) return false;
  return header.slice(prefix.length).trim() === token;
}
