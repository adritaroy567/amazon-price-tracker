export function extractASIN(url: string): string | null {
  const match = url.match(/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
  return match ? match[1] : null;
}
