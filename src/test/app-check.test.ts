import { beforeEach, describe, expect, it, vi } from "vitest";

const sdk = vi.hoisted(() => {
  const app = { name: "[DEFAULT]" };
  const check = { app };
  const calls: string[] = [];
  return {
    app, check, calls,
    initialize: vi.fn(() => { calls.push("app-check"); return check; }),
    token: vi.fn(async () => ({ token: "test-only-token" })),
    auth: vi.fn(() => { calls.push("auth"); return { app }; }),
    db: vi.fn(() => { calls.push("firestore"); return { app }; }),
    ai: vi.fn(() => { calls.push("ai"); return { app }; }),
    model: vi.fn(() => ({})),
  };
});
vi.mock("firebase/app", () => ({ getApps: () => [sdk.app], getApp: () => sdk.app, initializeApp: () => sdk.app }));
vi.mock("firebase/app-check", () => ({
  initializeAppCheck: sdk.initialize,
  ReCaptchaEnterpriseProvider: class { constructor(public siteKey: string) {} },
  getToken: sdk.token,
}));
vi.mock("firebase/auth", () => ({ getAuth: sdk.auth }));
vi.mock("firebase/firestore", () => ({ getFirestore: sdk.db }));
vi.mock("firebase/ai", () => ({
  getAI: sdk.ai, getGenerativeModel: sdk.model,
  GoogleAIBackend: class {},
  InferenceMode: { PREFER_ON_DEVICE: "prefer", ONLY_IN_CLOUD: "cloud" },
}));

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  sdk.calls.length = 0;
  sdk.initialize.mockImplementation(() => { sdk.calls.push("app-check"); return sdk.check; });
  sdk.token.mockResolvedValue({ token: "test-only-token" });
  sdk.auth.mockImplementation(() => { sdk.calls.push("auth"); return { app: sdk.app }; });
  sdk.db.mockImplementation(() => { sdk.calls.push("firestore"); return { app: sdk.app }; });
  sdk.ai.mockImplementation(() => { sdk.calls.push("ai"); return { app: sdk.app }; });
  vi.stubEnv("VITE_RECAPTCHA_ENTERPRISE_SITE_KEY", "enterprise-public-site-key");
});

describe("Enterprise App Check", () => {
  it("does not initialize at module import", async () => {
    await import("@/lib/firebase");
    expect(sdk.initialize).not.toHaveBeenCalled();
  });
  it("initializes exactly once on the shared app, using the named public key with automatic refresh", async () => {
    const firebase = await import("@/lib/firebase");
    expect(firebase.getFirebaseApp()).toBe(sdk.app);
    firebase.getFirebaseApp();
    firebase.getFirebaseAuth();
    firebase.getFirebaseDb();
    expect(sdk.initialize).toHaveBeenCalledTimes(1);
    expect(sdk.initialize).toHaveBeenCalledWith(sdk.app, {
      provider: expect.objectContaining({ siteKey: "enterprise-public-site-key" }),
      isTokenAutoRefreshEnabled: true,
    });
    expect(sdk.calls).toEqual(["app-check", "auth", "firestore"]);
  });
  it("initializes before both hybrid and cloud AI Logic", async () => {
    const ai = await import("@/lib/ai");
    ai.getHybridModel();
    ai.getCloudModel();
    expect(sdk.calls).toEqual(["app-check", "ai", "ai"]);
    expect(sdk.ai).toHaveBeenCalledWith(sdk.app, expect.any(Object));
    expect(sdk.initialize).toHaveBeenCalledTimes(1);
  });
  it("blocks service access when the required site key is missing", async () => {
    vi.stubEnv("VITE_RECAPTCHA_ENTERPRISE_SITE_KEY", "");
    const firebase = await import("@/lib/firebase");
    expect(() => firebase.getFirebaseAuth()).toThrow("VITE_RECAPTCHA_ENTERPRISE_SITE_KEY");
    expect(() => firebase.getFirebaseDb()).toThrow("VITE_RECAPTCHA_ENTERPRISE_SITE_KEY");
    expect(sdk.auth).not.toHaveBeenCalled();
    expect(sdk.db).not.toHaveBeenCalled();
  });
  it("blocks AI access on initialization failure and allows a later successful retry", async () => {
    sdk.initialize.mockImplementationOnce(() => { throw new Error("provider failed"); });
    const ai = await import("@/lib/ai");
    expect(() => ai.getHybridModel()).toThrow("App Check initialization failed");
    expect(sdk.ai).not.toHaveBeenCalled();
    ai.getHybridModel();
    expect(sdk.ai).toHaveBeenCalledTimes(1);
  });
  it("forces real SDK token retrieval and returns no token value", async () => {
    const firebase = await import("@/lib/firebase");
    await expect(firebase.verifyFirebaseAppCheck()).resolves.toEqual({ verified: true });
    expect(sdk.token).toHaveBeenCalledWith(sdk.check, true);
  });
  it("reports token rejection rather than pretending verification succeeded", async () => {
    sdk.token.mockRejectedValueOnce(new Error("403 rejected"));
    const firebase = await import("@/lib/firebase");
    await expect(firebase.verifyFirebaseAppCheck()).rejects.toThrow("App Check token verification failed");
  });
  it("rejects an empty SDK token", async () => {
    sdk.token.mockResolvedValueOnce({ token: "" });
    const firebase = await import("@/lib/firebase");
    await expect(firebase.verifyFirebaseAppCheck()).rejects.toThrow("App Check token verification failed");
  });
  it("does not initialize Firebase services during SSR", async () => {
    vi.stubGlobal("window", undefined);
    const firebase = await import("@/lib/firebase");
    expect(() => firebase.getFirebaseApp()).toThrow("in the browser");
    expect(sdk.initialize).not.toHaveBeenCalled();
  });
});