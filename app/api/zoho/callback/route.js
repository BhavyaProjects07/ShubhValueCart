import { NextResponse } from "next/server";

export async function GET(request) {
  const { searchParams } = new URL(request.url);

  const code = searchParams.get("code");
  const returnedState = searchParams.get("state");
  const zohoError = searchParams.get("error");

  const savedState = request.cookies.get("zoho_oauth_state")?.value;

  const redirectBase = new URL("/store/inventory", request.url);

  const failRedirect = (message) => {
    redirectBase.searchParams.set("zoho_error", message);
    const response = NextResponse.redirect(redirectBase);
    response.cookies.delete("zoho_oauth_state");
    response.headers.set("Cache-Control", "no-store");
    return response;
  };

  if (zohoError) {
    return failRedirect(`Zoho authorization rejected: ${zohoError}`);
  }

  if (!code || !returnedState || !savedState || returnedState !== savedState) {
    return failRedirect("Invalid OAuth callback: missing code or CSRF state mismatch.");
  }

  const clientId = process.env.ZOHO_CLIENT_ID;
  const clientSecret = process.env.ZOHO_CLIENT_SECRET;
  const redirectUri = process.env.ZOHO_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    return failRedirect("Missing Zoho OAuth credentials in server environment.");
  }

  try {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      code,
    });

    const tokenResponse = await fetch("https://accounts.zoho.in/oauth/v2/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body,
      cache: "no-store",
    });

    const tokens = await tokenResponse.json();

    if (!tokenResponse.ok || tokens.error) {
      return failRedirect(tokens.error || "Zoho token exchange failed.");
    }

    // Success: Securely handled. Never return refresh token to client browser.
    // If a new refresh_token was received, log confirmation without printing the secret.
    if (tokens.refresh_token) {
      console.log("Zoho OAuth: Successfully acquired valid Refresh Token.");
    }

    redirectBase.searchParams.set("zoho_connected", "true");
    const response = NextResponse.redirect(redirectBase);
    response.cookies.delete("zoho_oauth_state");
    response.headers.set("Cache-Control", "no-store");

    return response;
  } catch (err) {
    console.error("Zoho callback error:", err);
    return failRedirect("Unexpected server error while completing Zoho authentication.");
  }
}
