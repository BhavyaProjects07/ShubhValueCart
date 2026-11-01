import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getSession } from "@/lib/auth";
import authAdmin from "@/middlewares/authAdmin";
import authSeller from "@/middlewares/authSeller";

export async function GET(request) {
  // Protect route: only authenticated admin or seller
  const session = await getSession();
  const userId = session?.userId;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isAdmin = await authAdmin(userId);
  const isSeller = await authSeller(userId);

  if (!isAdmin && !isSeller) {
    return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
  }

  const clientId = process.env.ZOHO_CLIENT_ID;
  const redirectUri = process.env.ZOHO_REDIRECT_URI;
  const scopes = process.env.ZOHO_SCOPES;

  if (!clientId || !redirectUri || !scopes) {
    return NextResponse.json(
      { error: "Missing Zoho OAuth environment variables." },
      { status: 500 }
    );
  }

  const state = randomUUID();

  const params = new URLSearchParams({
    scope: scopes,
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    access_type: "offline",
    prompt: "consent",
    state,
  });

  const response = NextResponse.redirect(
    `https://accounts.zoho.in/oauth/v2/auth?${params.toString()}`
  );

  response.cookies.set("zoho_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return response;
}
