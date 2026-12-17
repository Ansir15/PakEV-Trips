import { describe, expect, it } from "vitest";
import { MockAuthAdapter } from "@/server/adapters/auth";

describe("MockAuthAdapter password authentication", () => {
  it("registers a new user, rejects wrong password, and signs in with correct password", async () => {
    const auth = new MockAuthAdapter();
    const uniqueEmail = `driver-${Date.now()}@pakev.test`;

    const created = await auth.signUpWithPassword(uniqueEmail, "StrongPass123", "Ali Raza");
    expect(created.ok).toBe(true);
    expect(created.needsEmailConfirmation).toBe(false);
    expect(created.user?.email).toBe(uniqueEmail);
    expect(created.user?.name).toBe("Ali Raza");

    await expect(auth.signUpWithPassword(uniqueEmail, "AnotherPass123")).rejects.toThrow(
      /already exists/i,
    );

    await expect(auth.signInWithPassword(uniqueEmail, "WrongPassword")).rejects.toThrow(
      /Wrong email or password/i,
    );

    const loggedIn = await auth.signInWithPassword(uniqueEmail, "StrongPass123");
    expect(loggedIn.ok).toBe(true);
    expect(loggedIn.user?.id).toBe(created.user?.id);
  });
});
