import { NextResponse } from "next/server";
import { publicApi } from "@/lib/api";
import { publicOrigin } from "@/lib/public-origin";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(new URL("/login?verify=invalid", publicOrigin(req)));
  }
  try {
    await publicApi("/auth/verify-email", {
      method: "POST",
      body: { token },
    });
    return NextResponse.redirect(new URL("/login?verify=ok", publicOrigin(req)));
  } catch {
    return NextResponse.redirect(new URL("/login?verify=invalid", publicOrigin(req)));
  }
}
