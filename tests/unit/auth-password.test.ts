import { describe, expect, it } from "vitest";
import { MockAuthAdapter } from "@/server/adapters/auth";
import { MockGarageRepository } from "@/server/adapters/garage";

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

describe("MockGarageRepository per-user isolation", () => {
  it("keeps saved vehicles strictly isolated per signed-in user", async () => {
    const repo = new MockGarageRepository();
    const userA = { id: `user-a-${Date.now()}`, email: "a@pakev.test", name: "User A" };
    const userB = { id: `user-b-${Date.now()}`, email: "b@pakev.test", name: "User B" };

    const createdA = await repo.create(userA, {
      variantId: "byd-atto-3-extended",
      batteryHealthPercent: 98,
      nickname: "User A Atto 3",
    });

    const listA = await repo.listByUser(userA);
    const listB = await repo.listByUser(userB);

    expect(listA).toHaveLength(1);
    expect(listA[0]?.nickname).toBe("User A Atto 3");
    expect(listB).toHaveLength(0);

    // User B cannot modify or delete User A's vehicle
    expect(await repo.update(userB, createdA.id, { nickname: "Hacked" })).toBeNull();
    expect(await repo.remove(userB, createdA.id)).toBe(false);

    // User A still has their vehicle intact
    expect(await repo.listByUser(userA)).toHaveLength(1);
  });
});
