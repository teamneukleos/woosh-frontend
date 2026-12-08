import { NextResponse } from "next/server";
import { ApiError, nestRequest } from "@/lib/nest";

/** Forward a scheduler POST to Nest. Auth is `Bearer $WOOSH_CRON_SECRET` on Nest. */
export async function proxyCronJob(request: Request, path: string) {
  const authorization = request.headers.get("authorization");
  // Fail closed without calling Nest: Nest still checks the secret itself.
  if (!authorization?.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const result = await nestRequest(path, {
      method: "POST",
      headers: { Authorization: authorization },
    });
    return NextResponse.json(result);
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 502;
    const message =
      error instanceof Error ? error.message : "Cron job failed";
    return NextResponse.json({ error: message }, { status: status || 502 });
  }
}
