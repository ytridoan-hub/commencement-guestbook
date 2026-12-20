import { describe, expect, it } from "vitest";

import { HOSTED_BACKEND_URL, hostedBackendFor } from "../lib/hosted-backend";

describe("hostedBackendFor", () => {
  it("answers locally where the database key exists (Lovable)", () => {
    expect(hostedBackendFor({ SUPABASE_SERVICE_ROLE_KEY: "k" })).toBeUndefined();
  });

  it("sends calls to the Lovable-hosted app where the key is missing (Vercel)", () => {
    expect(hostedBackendFor({})).toBe(HOSTED_BACKEND_URL);
  });

  it("sends calls to the Lovable-hosted app on Vercel even when a database key is set there", () => {
    expect(hostedBackendFor({ VERCEL: "1", SUPABASE_SERVICE_ROLE_KEY: "k" })).toBe(HOSTED_BACKEND_URL);
  });

  it("honours an explicit address", () => {
    expect(hostedBackendFor({ HOSTED_BACKEND_URL: "https://example.com/" })).toBe("https://example.com");
  });
});
