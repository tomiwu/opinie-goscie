export function publicUrl(baseUrl: string, path: string): string {
  if (baseUrl.endsWith("/")) return `${baseUrl}${path}`;
  return `${baseUrl}/${path}`;
}
