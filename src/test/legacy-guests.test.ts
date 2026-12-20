import { describe, expect, it } from "vitest";

import { findLegacyGuest } from "../lib/legacy-guests.server";

async function proofFor(code: string): Promise<string> {
  const km = await crypto.subtle.importKey("raw", new TextEncoder().encode(code), "PBKDF2", false, ["deriveBits"]);
  const salt = Uint8Array.from(atob("q8cf2In3xiHdtYYhloysiA=="), (c) => c.charCodeAt(0));
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 200000 }, km, 320);
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
}

describe("findLegacyGuest", () => {
  it("opens an original invitation for the key derived from its code", async () => {
    const guest = await findLegacyGuest(await proofFor("TUYETNHI"));
    expect(guest?.name).toBe("Tuyết Nhi");
  });

  it("returns nothing for a code that is not on the original card", async () => {
    expect(await findLegacyGuest(await proofFor("ZZKHONGCO"))).toBeNull();
  });

  it("returns nothing when only the public record id is known", async () => {
    const real = await proofFor("TUYETNHI");
    expect(await findLegacyGuest(real.slice(0, 16) + "0".repeat(64))).toBeNull();
  });
});
