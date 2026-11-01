/**
 * Secure Server-Side Zoho OAuth 2.0 Token Manager
 * Handles in-memory caching, proactive refresh, and concurrency locks (mutex).
 * NEVER exposes client_secret or refresh_token to logs or responses.
 */

let cachedAccessToken = null;
let tokenExpiresAt = 0; // Timestamp in milliseconds
let refreshPromise = null; // Mutex lock for concurrent requests

const ZOHO_OAUTH_TOKEN_URL = "https://accounts.zoho.in/oauth/v2/token";
const DEFAULT_API_URL = "https://www.zohoapis.in/inventory/v1";

/**
 * Returns safe Zoho configuration flags and endpoints (no secrets).
 */
export function getZohoConfig() {
  const clientId = process.env.ZOHO_CLIENT_ID;
  const clientSecret = process.env.ZOHO_CLIENT_SECRET;
  const refreshToken = process.env.ZOHO_REFRESH_TOKEN;
  const organizationId = process.env.ZOHO_ORGANIZATION_ID;
  const apiUrl = process.env.ZOHO_API_URL || DEFAULT_API_URL;

  const isConfigured = Boolean(
    clientId && clientSecret && refreshToken && organizationId
  );

  return {
    isConfigured,
    organizationId,
    apiUrl,
    authDomain: "https://accounts.zoho.in",
    hasClientId: Boolean(clientId),
    hasClientSecret: Boolean(clientSecret),
    hasRefreshToken: Boolean(refreshToken),
  };
}

/**
 * Generates or retrieves a valid access token.
 * Caches tokens in-memory and proactively refreshes 5 minutes before expiration.
 */
export async function getAccessToken() {
  const now = Date.now();
  const bufferMs = 5 * 60 * 1000; // 5 minute refresh window

  // 1. Return valid cached token if still active
  if (cachedAccessToken && tokenExpiresAt > now + bufferMs) {
    return cachedAccessToken;
  }

  // 2. If another request is currently refreshing the token, await that same promise (mutex)
  if (refreshPromise) {
    return await refreshPromise;
  }

  // 3. Initiate refresh
  refreshPromise = (async () => {
    try {
      const clientId = process.env.ZOHO_CLIENT_ID;
      const clientSecret = process.env.ZOHO_CLIENT_SECRET;
      const refreshToken = process.env.ZOHO_REFRESH_TOKEN;

      if (!clientId || !clientSecret || !refreshToken) {
        throw new Error(
          "Zoho OAuth credentials missing in environment variables (ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN)."
        );
      }

      const params = new URLSearchParams({
        grant_type: "refresh_token",
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
      });

      const response = await fetch(ZOHO_OAUTH_TOKEN_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        const errorMsg = data.error || `HTTP ${response.status} failed to refresh token`;
        console.error("Zoho token refresh failed:", errorMsg);
        throw new Error(`Zoho token refresh failed: ${errorMsg}`);
      }

      if (!data.access_token) {
        throw new Error("Zoho did not return an access_token in refresh response.");
      }

      const expiresInSeconds = Number(data.expires_in) || 3600;
      cachedAccessToken = data.access_token;
      tokenExpiresAt = Date.now() + expiresInSeconds * 1000;

      return cachedAccessToken;
    } finally {
      refreshPromise = null;
    }
  })();

  return await refreshPromise;
}

/**
 * Force clear cached access token (used if an API returns 401 Unauthorized)
 */
export function invalidateTokenCache() {
  cachedAccessToken = null;
  tokenExpiresAt = 0;
}

