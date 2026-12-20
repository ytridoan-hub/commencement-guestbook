import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { PHOTO_KINDS, type EventDoc, type EventText, type PhotoKind } from "./event.shared";

const BUCKET = "invitation";
const URL_LIFETIME_SECONDS = 60 * 60 * 24 * 365 * 5;

export async function fetchEventDoc(): Promise<EventDoc> {
  const { data, error } = await supabaseAdmin.from("event_settings").select("data").maybeSingle();
  if (error) console.error("fetchEventDoc failed", error.message);
  const doc = data?.data;
  return doc && typeof doc === "object" && !Array.isArray(doc) ? (doc as EventDoc) : {};
}

async function storeEventDoc(doc: EventDoc): Promise<boolean> {
  const { error } = await supabaseAdmin
    .from("event_settings")
    .upsert({ id: true, data: doc as never, updated_at: new Date().toISOString() });
  if (error) console.error("storeEventDoc failed", error.message);
  return !error;
}

export async function saveEventText(event: EventText): Promise<boolean> {
  return storeEventDoc({ ...(await fetchEventDoc()), ...event });
}

/** Stores the picture and returns the address guests load it from ("" = default picture), or null on failure. */
export async function saveEventPhoto(kind: PhotoKind, dataUrl: string): Promise<string | null> {
  const doc = await fetchEventDoc();
  const pathKey = `${kind}Path`;
  const oldPath = typeof doc[pathKey] === "string" ? (doc[pathKey] as string) : "";
  let url = "";
  let path = "";
  if (dataUrl) {
    const match = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(dataUrl);
    if (!match) return null;
    const [, type = "jpeg", body = ""] = match;
    const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
    path = `${kind}-${Date.now()}.${type === "jpeg" ? "jpg" : type}`;
    const bucket = supabaseAdmin.storage.from(BUCKET);
    const up = await bucket.upload(path, bytes, { contentType: `image/${type}`, cacheControl: "31536000" });
    if (up.error) {
      console.error("saveEventPhoto upload failed", up.error.message);
      return null;
    }
    const signed = await bucket.createSignedUrl(path, URL_LIFETIME_SECONDS);
    if (signed.error || !signed.data) {
      console.error("saveEventPhoto sign failed", signed.error?.message);
      return null;
    }
    url = signed.data.signedUrl;
  }
  if (!(await storeEventDoc({ ...doc, [PHOTO_KINDS[kind]]: url, [pathKey]: path }))) return null;
  if (oldPath) await supabaseAdmin.storage.from(BUCKET).remove([oldPath]);
  return url;
}
