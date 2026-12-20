import { createServerFn } from "@tanstack/react-start";

import {
  eventForGate,
  eventForGuest,
  openInvitationSchema,
  saveEventPhotoSchema,
  saveEventSchema,
  toGuestCode,
} from "./event.shared";

// Public: the one call behind the code box. A guest code returns that guest's invitation, the
// management password returns the owner's data, anything else returns nothing about either.
export const openInvitation = createServerFn({ method: "POST" })
  .inputValidator((d) => openInvitationSchema.parse(d))
  .handler(async ({ data }) => {
    const [{ findGuest, hasSharedGuestList, fetchGuests }, { verifyAdminKey }, { fetchEventDoc }] =
      await Promise.all([import("./guests.server"), import("./admin.server"), import("./event.server")]);
    const guestCode = data.mode === "any" ? toGuestCode(data.code) : null;
    const [guest, hasList, isAdmin, doc] = await Promise.all([
      guestCode ? findGuest(guestCode) : null,
      hasSharedGuestList(),
      verifyAdminKey(data.code),
      fetchEventDoc(),
    ]);
    if (guest) return { kind: "guest" as const, guest, hasList: true, event: eventForGuest(doc) };
    // Until a shared list is uploaded, the invitations of the original card still open.
    if (!hasList && data.proof && data.mode === "any") {
      const { findLegacyGuest } = await import("./legacy-guests.server");
      const legacy = await findLegacyGuest(data.proof);
      if (legacy) return { kind: "guest" as const, guest: legacy, hasList: false, event: eventForGuest(doc) };
    }
    if (isAdmin) {
      const { fetchRsvps } = await import("./rsvp.server");
      const [rows, guests] = await Promise.all([fetchRsvps(), fetchGuests()]);
      return { kind: "admin" as const, rows: rows ?? [], guests: guests ?? [], event: eventForGuest(doc) };
    }
    return { kind: "none" as const, hasList };
  });

// Public: the picture on the first screen, shown before any code is entered.
export const getGateEvent = createServerFn({ method: "GET" }).handler(async () => {
  const { fetchEventDoc } = await import("./event.server");
  return eventForGate(await fetchEventDoc());
});

// Owner only: saves the ceremony details and contact numbers for every guest.
export const saveEvent = createServerFn({ method: "POST" })
  .inputValidator((d) => saveEventSchema.parse(d))
  .handler(async ({ data }) => {
    const { verifyAdminKey } = await import("./admin.server");
    if (!(await verifyAdminKey(data.key))) return { ok: false };
    const { saveEventText } = await import("./event.server");
    return { ok: await saveEventText(data.event) };
  });

// Owner only: replaces (or resets) one of the two pictures for every guest.
export const saveEventPhoto = createServerFn({ method: "POST" })
  .inputValidator((d) => saveEventPhotoSchema.parse(d))
  .handler(async ({ data }) => {
    const { verifyAdminKey } = await import("./admin.server");
    if (!(await verifyAdminKey(data.key))) return { ok: false, url: "" };
    const { saveEventPhoto: store } = await import("./event.server");
    const url = await store(data.kind, data.dataUrl);
    return url === null ? { ok: false, url: "" } : { ok: true, url };
  });
