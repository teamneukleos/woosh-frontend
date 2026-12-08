import { afterEach, describe, expect, it, vi } from "vitest";
import { proxyCronJob } from "./nest-cron";

afterEach(() => vi.restoreAllMocks());

describe("proxyCronJob", () => {
  it("rejects a request without a Bearer token before calling Nest", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const response = await proxyCronJob(
      new Request("http://localhost/api/internal/work-reminders", { method: "POST" }),
      "/internal/work-reminders",
    );
    expect(response.status).toBe(401);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
