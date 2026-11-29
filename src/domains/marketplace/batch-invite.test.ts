import { describe, expect, it, vi } from "vitest";
import {
  MAX_BATCH_INVITES,
  createSubmitGuard,
  invitedTargetKeys,
  parseInviteTarget,
  removeSelection,
  runInviteBatch,
  selectionAfterBatch,
  summariseBatch,
  toggleSelection,
  type SelectedCreator,
} from "./batch-invite";

const ada: SelectedCreator = { kind: "prospect", id: "p_ada", displayName: "Ada" };
const zack: SelectedCreator = { kind: "claimed", id: "c_zack", displayName: "Zack" };
const kemi: SelectedCreator = { kind: "prospect", id: "p_kemi", displayName: "Kemi" };
const none = new Set<string>();

describe("target format", () => {
  it("keeps the existing claimed:<id> / prospect:<id> identification", () => {
    expect(parseInviteTarget("claimed:c_zack")).toEqual({ kind: "claimed", id: "c_zack" });
    expect(parseInviteTarget("prospect:cmwnbp5zu001ql7iswh3824m9")).toEqual({
      kind: "prospect",
      id: "cmwnbp5zu001ql7iswh3824m9",
    });
    for (const bad of ["", "c_zack", "creator:x", "claimed:", "claimed:a b", "prospect:../x"]) {
      expect(parseInviteTarget(bad)).toBeNull();
    }
  });

  it("derives invited keys from claimed profiles and prospects", () => {
    expect(
      [...invitedTargetKeys([
        { creatorProfileId: "c1", prospectId: null },
        { creatorProfileId: "c2", prospectId: "p2" }, // prospect invite that was later claimed
        { creatorProfileId: null, prospectId: "p3" },
      ])].sort(),
    ).toEqual(["claimed:c1", "claimed:c2", "prospect:p2", "prospect:p3"]);
  });
});

describe("multi-selection", () => {
  it("selects several creators and removes them again", () => {
    let selected: SelectedCreator[] = [];
    for (const creator of [ada, zack, kemi]) {
      const next = toggleSelection(selected, creator, { invitedKeys: none });
      expect(next.outcome).toBe("added");
      selected = next.selected;
    }
    expect(selected.map((c) => c.displayName)).toEqual(["Ada", "Zack", "Kemi"]);

    // Clicking a selected result again deselects it; the chip × removes by key.
    selected = toggleSelection(selected, zack, { invitedKeys: none }).selected;
    expect(selected.map((c) => c.displayName)).toEqual(["Ada", "Kemi"]);
    selected = removeSelection(selected, "prospect:p_ada");
    expect(selected.map((c) => c.displayName)).toEqual(["Kemi"]);
  });

  it("never selects the same creator twice", () => {
    const once = toggleSelection([], ada, { invitedKeys: none }).selected;
    // Same creator reached from a different search result object.
    const twice = toggleSelection(once, { ...ada, displayName: "Ada again" }, { invitedKeys: none });
    expect(twice.outcome).toBe("removed");
    expect(twice.selected).toEqual([]);
  });

  it("refuses creators already invited to the brief", () => {
    const result = toggleSelection([], zack, { invitedKeys: new Set(["claimed:c_zack"]) });
    expect(result.outcome).toBe("already_invited");
    expect(result.selected).toEqual([]);
  });

  it("caps the selection", () => {
    const full = Array.from({ length: MAX_BATCH_INVITES }, (_, i) => ({
      kind: "prospect" as const,
      id: `p${i}`,
      displayName: `P${i}`,
    }));
    const result = toggleSelection(full, ada, { invitedKeys: none });
    expect(result.outcome).toBe("limit");
    expect(result.selected).toHaveLength(MAX_BATCH_INVITES);
  });
});

describe("duplicate submission prevention", () => {
  it("ignores a second submit while the first is still running", async () => {
    const guard = createSubmitGuard();
    let release!: () => void;
    const task = vi.fn(
      () => new Promise<string>((resolve) => (release = () => resolve("done"))),
    );

    const first = guard.run(task);
    expect(guard.running).toBe(true);
    await expect(guard.run(task)).resolves.toBeUndefined(); // double click
    expect(task).toHaveBeenCalledTimes(1);

    release();
    await expect(first).resolves.toBe("done");
    expect(guard.running).toBe(false);
    task.mockImplementation(() => Promise.resolve("again"));
    await expect(guard.run(task)).resolves.toBe("again"); // a later, separate submit is allowed
    expect(task).toHaveBeenCalledTimes(2);
  });

  it("releases the guard when the task throws", async () => {
    const guard = createSubmitGuard();
    await expect(guard.run(() => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
    expect(guard.running).toBe(false);
  });

  it("sends each creator once even if the batch repeats them", async () => {
    const send = vi.fn().mockResolvedValue({ delivery: { channel: "IN_APP", status: "sent" } });
    const results = await runInviteBatch({
      targets: ["claimed:c_zack", "claimed:c_zack", " claimed:c_zack "],
      alreadyInvited: none,
      send,
    });
    expect(send).toHaveBeenCalledTimes(1);
    expect(results).toEqual([{ key: "claimed:c_zack", outcome: "sent", message: "Invitation sent." }]);
  });

  it("never re-sends to an already-invited creator (would reset their invitation)", async () => {
    const send = vi.fn().mockResolvedValue({});
    const results = await runInviteBatch({
      targets: ["claimed:c_zack", "prospect:p_ada"],
      alreadyInvited: new Set(["claimed:c_zack"]),
      send,
    });
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith({ kind: "prospect", id: "p_ada" });
    expect(results[0]).toMatchObject({ key: "claimed:c_zack", outcome: "skipped" });
  });
});

describe("partial failures", () => {
  it("reports each creator's result and keeps going after a failure", async () => {
    const send = vi.fn(async (target: { kind: string; id: string }) => {
      if (target.id === "c_zack") throw new Error("Creator not found.");
      if (target.id === "p_ada") return { delivery: { channel: "ADMIN_OUTREACH" as const, status: "pending" as const } };
      return { delivery: { channel: "EMAIL" as const, status: "failed" as const } };
    });
    const results = await runInviteBatch({
      targets: ["prospect:p_ada", "claimed:c_zack", "prospect:p_kemi", "nonsense"],
      alreadyInvited: none,
      send,
    });

    expect(send).toHaveBeenCalledTimes(3);
    expect(results.map((r) => [r.key, r.outcome])).toEqual([
      ["nonsense", "failed"],
      ["prospect:p_ada", "outreach"],
      ["claimed:c_zack", "failed"],
      ["prospect:p_kemi", "email_failed"],
    ]);
    expect(results.find((r) => r.key === "claimed:c_zack")?.message).toBe("Creator not found.");

    const summary = summariseBatch(results);
    expect(summary.tone).not.toBe("success");
    expect(summary.title).toBe("2 invitations saved, 2 failed");
    expect(summary.description).toBe(
      "1 for Woosh outreach · 1 saved but email not sent · 2 failed",
    );
  });

  it("keeps only failed creators selected for a retry", () => {
    const after = selectionAfterBatch(
      [ada, zack, kemi],
      [
        { key: "prospect:p_ada", outcome: "sent", message: "" },
        { key: "claimed:c_zack", outcome: "failed", message: "" },
        { key: "prospect:p_kemi", outcome: "skipped", message: "" },
      ],
    );
    expect(after).toEqual([zack]);
  });

  it("only says success when every invitation was saved and delivered", async () => {
    const results = await runInviteBatch({
      targets: ["prospect:p_ada", "claimed:c_zack"],
      alreadyInvited: none,
      send: vi
        .fn()
        .mockResolvedValueOnce({ delivery: { channel: "EMAIL", status: "sent" } })
        .mockResolvedValueOnce({ delivery: { channel: "IN_APP", status: "sent" } }),
    });
    expect(summariseBatch(results)).toEqual({
      tone: "success",
      title: "2 invitations saved",
      description: "2 sent",
    });
  });

  it("reports an all-failed batch as an error", () => {
    expect(
      summariseBatch([{ key: "claimed:c_zack", outcome: "failed", message: "x" }]),
    ).toMatchObject({ tone: "error", title: "No invitations were sent" });
  });

  it("rejects a batch over the limit before sending anything", async () => {
    const send = vi.fn();
    await expect(
      runInviteBatch({
        targets: Array.from({ length: MAX_BATCH_INVITES + 1 }, (_, i) => `prospect:p${i}`),
        alreadyInvited: none,
        send,
      }),
    ).rejects.toThrow(`up to ${MAX_BATCH_INVITES}`);
    expect(send).not.toHaveBeenCalled();
  });
});
