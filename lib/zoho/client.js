import { getAccessToken, invalidateTokenCache } from "./auth";

const DEFAULT_API_BASE = "https://www.zohoapis.in/inventory/v1";

/**
 * Generic rate-limit aware and token-refresh aware Zoho API fetcher.
 * Automatically appends organization_id and authorization header.
 */
export async function zohoRequest(endpoint, options = {}) {
  const {
    method = "GET",
    params = {},
    body = null,
    retries = 1,
  } = options;

  const organizationId = process.env.ZOHO_ORGANIZATION_ID;
  const baseUrl = process.env.ZOHO_API_URL || DEFAULT_API_BASE;

  if (!organizationId) {
    throw new Error("ZOHO_ORGANIZATION_ID is not configured in environment variables.");
  }

  // 1. Build Query Parameters
  const queryParams = new URLSearchParams({
    organization_id: organizationId,
    ...params,
  });

  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${cleanEndpoint}?${queryParams.toString()}`;

  // 2. Fetch with Retries (for 401 token expiry or 429 rate limit)
  for (let attempt = 0; attempt <= retries; attempt++) {
    const accessToken = await getAccessToken();

    const headers = {
      Authorization: `Zoho-oauthtoken ${accessToken}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };

    const fetchConfig = {
      method,
      headers,
      cache: "no-store",
    };

    if (body && (method === "POST" || method === "PUT" || method === "PATCH")) {
      fetchConfig.body = typeof body === "string" ? body : JSON.stringify(body);
    }

    try {
      const response = await fetch(url, fetchConfig);

      // Handle 401 Unauthorized -> Invalidate token and retry once
      if (response.status === 401 && attempt < retries) {
        console.warn("Zoho API 401 Unauthorized: Invalidating cached token and retrying...");
        invalidateTokenCache();
        continue;
      }

      // Handle 429 Rate Limit -> Backoff and retry
      if (response.status === 429 && attempt < retries) {
        const backoffMs = 1500 * (attempt + 1);
        console.warn(`Zoho API Rate Limited (429). Retrying in ${backoffMs}ms...`);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));
        continue;
      }

      const data = await response.json().catch(() => ({}));

      // Zoho uses { code: 0, message: "success" } for success. Non-zero code is an error.
      if (!response.ok || (data.code !== undefined && data.code !== 0)) {
        const errorMsg = data.message || `Zoho API Error (HTTP ${response.status})`;
        const error = new Error(errorMsg);
        error.status = response.status;
        error.zohoCode = data.code;
        error.details = data;
        throw error;
      }

      return data;
    } catch (err) {
      if (attempt >= retries) {
        throw err;
      }
    }
  }
}

/**
 * Convenient HTTP wrappers
 */
export async function zohoGet(endpoint, params = {}) {
  return zohoRequest(endpoint, { method: "GET", params });
}

export async function zohoPost(endpoint, body = {}, params = {}) {
  return zohoRequest(endpoint, { method: "POST", body, params });
}

export async function zohoPut(endpoint, body = {}, params = {}) {
  return zohoRequest(endpoint, { method: "PUT", body, params });
}

