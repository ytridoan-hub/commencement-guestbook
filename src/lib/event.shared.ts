import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);

/** The fields the owner edits in "Thông tin lễ & Ảnh". */
export const eventTextSchema = z.object({
  graduateName: text(120),
  dateDisplay: text(80),
  location: text(200),
  address: text(300),
  message: text(4000),
  hostPhone: text(30),
  supportName: text(80),
  supportPhone: text(30),
  support2Name: text(80),
  support2Phone: text(30),
});
export type EventText = z.infer<typeof eventTextSchema>;

export const saveEventSchema = z.object({ key: z.string().min(1).max(200), event: eventTextSchema });

export const PHOTO_KINDS = { photo: "photoDataUrl", envelope: "photoEnvDataUrl" } as const;
export type PhotoKind = keyof typeof PHOTO_KINDS;

export const saveEventPhotoSchema = z.object({
  key: z.string().min(1).max(200),
  kind: z.enum(["photo", "envelope"]),
  /** Empty string puts the default picture back. */
  dataUrl: z
    .string()
    .max(2_800_000)
    .regex(/^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+)?$/),
});

export const openInvitationSchema = z.object({
  code: z.string().trim().min(1).max(64),
  /** "admin" skips the guest lookup: used when the owner's saved session is restored. */
  mode: z.enum(["any", "admin"]).default("any"),
  /** Key material the browser derived from the code, for the invitations of the original card. */
  proof: z
    .string()
    .regex(/^([0-9a-f]{80})?$/)
    .default(""),
});

/** The invitation code a typed value stands for, or null when it cannot be one. */
export function toGuestCode(raw: string): string | null {
  const code = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  return code.length >= 1 && code.length <= 20 ? code : null;
}

export type EventDoc = Record<string, unknown>;

const VISIBLE_KEYS = [...Object.keys(eventTextSchema.shape), ...Object.values(PHOTO_KINDS)];

/** What a guest holding a valid code (or the owner) may see: every stored field, as strings. */
export function eventForGuest(doc: EventDoc): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of VISIBLE_KEYS) {
    const v = doc[k];
    if (typeof v === "string") out[k] = v;
  }
  return out;
}

/** What anyone opening the page may see before entering a code: only the picture on the first screen. */
export function eventForGate(doc: EventDoc): { photoEnvDataUrl: string } {
  const v = doc[PHOTO_KINDS.envelope];
  return { photoEnvDataUrl: typeof v === "string" ? v : "" };
}
