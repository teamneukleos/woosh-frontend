import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, nestRequest } from "./nest";

describe("nestRequest errors", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("keeps the backend's code and details on refusals", async () => {
    const body = {
      statusCode: 400,
      code: "INSUFFICIENT_FUNDS",
      message: "Your available balance is ₦100,000, …",
      details: { shortfall: 12000 },
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify(body), { status: 400 })),
    );

    const error = await nestRequest("/applications/a/accept", { method: "POST" }).catch(
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: "INSUFFICIENT_FUNDS",
      details: { shortfall: 12000 },
      message: "Your available balance is ₦100,000, …",
    });
  });

  it("leaves code and details empty for ordinary errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ message: "Nope" }), { status: 403 })),
    );
    const error = (await nestRequest("/x").catch((caught: unknown) => caught)) as ApiError;
    expect(error.message).toBe("Nope");
    expect(error.code).toBeUndefined();
    expect(error.details).toBeUndefined();
  });
});
