/**
 * Origin allowlist matching for the CORS configuration.
 *
 * `ALLOWED_ORIGINS` may contain `*` wildcards (e.g. `https://*.example.com`).
 * Everything else in an entry is matched literally: dots and other regex
 * metacharacters are escaped, so `*.example.com` cannot be satisfied by
 * `https://evil-example.com`.
 */

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isAllowedOrigin(origin: string, allowedOrigins: string[]): boolean {
  return allowedOrigins.some((allowed) => {
    if (!allowed.includes('*')) {
      return allowed === origin;
    }
    const pattern = allowed.split('*').map(escapeRegex).join('.*');
    return new RegExp(`^${pattern}$`).test(origin);
  });
}

/** Dev-only: is this a localhost origin (any port, http or https)? */
export function isLocalDevOrigin(origin: string): boolean {
  try {
    const hostname = new URL(origin).hostname;
    return hostname === 'localhost' || hostname === '127.0.0.1';
  } catch {
    return false;
  }
}
