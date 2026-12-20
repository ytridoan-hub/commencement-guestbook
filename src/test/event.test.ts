import { describe, expect, it } from "vitest";

import { eventForGate, eventForGuest, toGuestCode } from "../lib/event.shared";

const doc = {
  hostPhone: "0932809758",
  supportName: "Tuyết Nhi",
  supportPhone: "0931798125",
  photoDataUrl: "https://x/photo.jpg",
  photoEnvDataUrl: "https://x/env.jpg",
  photoPath: "photo-1.jpg",
};

describe("event visibility", () => {
  it("shows contact numbers only to someone who entered a valid code", () => {
    expect(eventForGuest(doc)["hostPhone"]).toBe("0932809758");
    expect(eventForGuest(doc)["supportName"]).toBe("Tuyết Nhi");
  });

  it("shows nothing but the first-screen picture before a code is entered", () => {
    expect(eventForGate(doc)).toEqual({ photoEnvDataUrl: "https://x/env.jpg" });
  });

  it("never sends internal storage paths to the browser", () => {
    expect(eventForGuest(doc)).not.toHaveProperty("photoPath");
  });
});

describe("toGuestCode", () => {
  it("reads a code the way guests type it", () => {
    expect(toGuestCode(" c.haiduong ")).toBe("CHAIDUONG");
  });

  it("rejects values too long to be an invitation code", () => {
    expect(toGuestCode("a".repeat(21))).toBeNull();
    expect(toGuestCode("...")).toBeNull();
  });
});
