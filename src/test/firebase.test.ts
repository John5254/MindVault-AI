import { describe, expect, it, vi } from "vitest";
vi.mock("firebase/app-check", () => ({
  initializeAppCheck: vi.fn((app) => ({ app })),
  ReCaptchaEnterpriseProvider: class { constructor(public siteKey: string) {} },
  getToken: vi.fn(),
}));
import { firebaseConfig, getFirebaseApp, getFirebaseAuth, getFirebaseDb, isFirebaseConfigured } from "@/lib/firebase";
describe("firebase", () => {
  it("reads config from env", () => {
    expect(isFirebaseConfigured()).toBe(true);
    expect(firebaseConfig.projectId).toBe("mindvault-ai-e18b3");
  });
  it("initializes app, auth and firestore once", () => {
    const app = getFirebaseApp();
    expect(getFirebaseApp()).toBe(app);
    expect(getFirebaseAuth().app).toBe(app);
    expect(getFirebaseDb().app).toBe(app);
  });
});
