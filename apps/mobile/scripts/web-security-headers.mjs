/**
 * Browser security headers for the Expo web static server (sidq-web).
 * Keep CSP compatible with Expo Router static export + Better Auth cookie calls.
 */

/**
 * @param {{ apiOrigin?: string }} [options]
 * @returns {Record<string, string>}
 */
export function buildWebSecurityHeaders(options = {}) {
  const apiOrigin = normalizeOrigin(options.apiOrigin);
  const connectSrc = ["'self'", apiOrigin].filter(Boolean).join(' ');

  // Expo web bundles often need inline/eval for the RN web runtime.
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${connectSrc}`,
  ].join('; ');

  return {
    'Content-Security-Policy': csp,
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    // Voice web SpeechRecognition needs the mic on this origin; block the rest.
    'Permissions-Policy':
      'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)',
    'X-Content-Type-Options': 'nosniff',
  };
}

/**
 * @param {string | undefined} value
 * @returns {string}
 */
function normalizeOrigin(value) {
  if (!value || typeof value !== 'string') {
    return '';
  }
  try {
    return new URL(value).origin;
  } catch {
    return '';
  }
}
