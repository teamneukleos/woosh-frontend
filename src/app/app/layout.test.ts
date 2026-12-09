import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  sidebarCookie: undefined as string | undefined,
  signOut: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url });
  }),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: (name: string) =>
      name === "woosh-sidebar" && mocks.sidebarCookie
        ? { name, value: mocks.sidebarCookie }
        : undefined,
  })),
}));
vi.mock("@/lib/auth", () => ({
  auth: vi.fn(async () => ({ user: { id: "user_1", name: "Ada", email: "a@b.test" } })),
  signOut: mocks.signOut,
}));
vi.mock("@/lib/workspace", () => ({
  getWorkspaceContext: vi.fn(async () => ({
    kind: "creator",
    brands: [],
    activeBrandId: null,
    activeBrand: null,
    membership: null,
    user: { isPlatformAdmin: false },
  })),
}));
vi.mock("@/lib/seo", () => ({ noIndex: { index: false } }));
vi.mock("@/domains/identity/notifications", () => ({
  countUnreadNotifications: vi.fn(async () => 0),
}));
vi.mock("@/domains/messaging/threads", () => ({
  countUnreadMessages: vi.fn(async () => 0),
}));
vi.mock("@/components/layout/app-shell", () => ({ AppShell: () => null }));
vi.mock("@/components/surface", () => ({ Surface: () => null }));

import AppLayout from "./layout";

type Element = { props: { children?: unknown; signOutAction?: () => Promise<void> } };

async function signOutAction() {
  const surface = (await AppLayout({ children: null })) as unknown as Element;
  const shell = surface.props.children as Element;
  return shell.props.signOutAction!;
}

describe("app sign out", () => {
  beforeEach(() => {
    mocks.signOut.mockReset();
    mocks.redirect.mockClear();
  });

  // AUTH_URL is http://localhost:3000 locally and must not decide where staging lands.
  for (const authUrl of ["http://localhost:3000", "https://woosh-frontend-beige.vercel.app"]) {
    it(`clears the session and redirects to the current origin's root (AUTH_URL=${authUrl})`, async () => {
      vi.stubEnv("AUTH_URL", authUrl);
      const action = await signOutAction();

      await expect(action()).rejects.toMatchObject({ url: "/" });

      expect(mocks.signOut).toHaveBeenCalledWith({ redirect: false });
      expect(mocks.redirect).toHaveBeenCalledTimes(1);
      expect(mocks.redirect).toHaveBeenCalledWith("/");
      vi.unstubAllEnvs();
    });
  }
});

describe("desktop sidebar preference", () => {
  type ShellProps = { initialSidebarCollapsed?: boolean };
  async function shellProps() {
    const surface = (await AppLayout({ children: null })) as unknown as {
      props: { children: { props: ShellProps } };
    };
    return surface.props.children.props;
  }

  it.each([
    [undefined, false],
    ["expanded", false],
    ["collapsed", true],
    ["anything-else", false],
  ])("cookie %s renders the sidebar collapsed=%s on first paint", async (value, expected) => {
    mocks.sidebarCookie = value;
    expect((await shellProps()).initialSidebarCollapsed).toBe(expected);
    mocks.sidebarCookie = undefined;
  });
});
