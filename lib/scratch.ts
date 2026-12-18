import { getDb } from "./db";
import { clampText } from "./accounting/utils";
import { isSafeFileName } from "./uploads";

/**
 * «چک‌نویس» — quick day notes for managers.
 *
 * A reminder pad only. Nothing here touches income or expense
 * accounting: no invoice, payment, expense or card row is created
 * from a note. Managers copy the details into the real expense page
 * later, by hand.
 */
export interface ScratchNote {
  id: string;
  text: string;
  images: string[];
  audioUrl: string;
  audioName: string;
  createdBy: string;
  createdAt: string;
}

const MAX_IMAGES = 6;
const MAX_IMAGES_JSON = 2000;

function parseImages(raw: unknown): string[] {
  if (typeof raw !== "string" || !raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((name): name is string => typeof name === "string" && isSafeFileName(name))
      .slice(0, MAX_IMAGES);
  } catch {
    return [];
  }
}

/** Cleans file names coming in from the upload step. Safe names only. */
export function cleanScratchFiles(values: unknown[]): string[] {
  const out: string[] = [];
  for (const value of values) {
    if (typeof value !== "string") continue;
    const name = value.split("/").pop() ?? "";
    if (isSafeFileName(name) && !out.includes(name)) out.push(name);
  }
  return out.slice(0, MAX_IMAGES);
}

function toNote(row: {
  id: string;
  text: string;
  images_json: string;
  audio_name: string;
  audio_url: string;
  created_by: string;
  created_at: string;
}): ScratchNote {
  return {
    id: row.id,
    text: row.text ?? "",
    images: parseImages(row.images_json),
    audioName: row.audio_name ?? "",
    audioUrl: row.audio_url ?? "",
    createdBy: row.created_by ?? "",
    createdAt: row.created_at ?? "",
  };
}

/** Newest notes first (the day's pad, latest on top), scoped to one owner. */
export async function listScratchNotes(
  ownerKey: string,
  limit = 500,
): Promise<ScratchNote[]> {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT id, text, images_json, audio_name, audio_url, created_by, created_at
         FROM scratch_notes WHERE owner_key = ? ORDER BY created_at DESC LIMIT ?`,
    )
    .bind(ownerKey, limit)
    .all<{
      id: string;
      text: string;
      images_json: string;
      audio_name: string;
      audio_url: string;
      created_by: string;
      created_at: string;
    }>();
  return results.map(toNote);
}

export interface ScratchInput {
  text: string;
  images: string[];
  audioName: string;
}

/** Saves one note. Returns null when there is nothing to remember. */
export async function createScratchNote(
  input: ScratchInput,
  createdBy: string,
  ownerKey: string,
): Promise<ScratchNote | null> {
  const text = clampText(input.text, 2000);
  const images = cleanScratchFiles(input.images);
  const audioName = cleanScratchFiles([input.audioName])[0] ?? "";
  if (!text && images.length === 0 && !audioName) return null;

  const imagesJson = JSON.stringify(images).slice(0, MAX_IMAGES_JSON);
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const db = await getDb();
  await db
    .prepare(
      `INSERT INTO scratch_notes
         (id, text, images_json, audio_name, audio_url, created_by, owner_key, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      text,
      imagesJson,
      audioName,
      audioName ? `/scratch-audio/${audioName}` : "",
      clampText(createdBy, 120),
      clampText(ownerKey, 191),
      createdAt,
    )
    .run();

  return {
    id,
    text,
    images,
    audioName,
    audioUrl: audioName ? `/scratch-audio/${audioName}` : "",
    createdBy: clampText(createdBy, 120),
    createdAt,
  };
}

/** Deletes one note and returns its file names, so the caller can remove them from disk. */
export async function deleteScratchNote(
  id: string,
  ownerKey?: string,
): Promise<ScratchNote | null> {
  const db = await getDb();
  const selectSql = ownerKey
    ? `SELECT id, text, images_json, audio_name, audio_url, created_by, created_at
         FROM scratch_notes WHERE id = ? AND owner_key = ?`
    : `SELECT id, text, images_json, audio_name, audio_url, created_by, created_at
         FROM scratch_notes WHERE id = ?`;
  const row = ownerKey
    ? await db
        .prepare(selectSql)
        .bind(id, ownerKey)
        .first<{
          id: string;
          text: string;
          images_json: string;
          audio_name: string;
          audio_url: string;
          created_by: string;
          created_at: string;
        }>()
    : await db
        .prepare(selectSql)
        .bind(id)
        .first<{
          id: string;
          text: string;
          images_json: string;
          audio_name: string;
          audio_url: string;
          created_by: string;
          created_at: string;
        }>();
  if (!row) return null;
  const deleteSql = ownerKey
    ? "DELETE FROM scratch_notes WHERE id = ? AND owner_key = ?"
    : "DELETE FROM scratch_notes WHERE id = ?";
  const result = ownerKey
    ? await db.prepare(deleteSql).bind(id, ownerKey).run()
    : await db.prepare(deleteSql).bind(id).run();
  if (result.meta.changes === 0) return null;
  return toNote(row);
}

/** «تمیز کردن صفحه»: deletes every note of one owner and returns all file names to remove from disk. */
export async function clearScratchNotes(
  ownerKey?: string,
): Promise<{ notes: number; files: string[] }> {
  const db = await getDb();
  const selectSql = ownerKey
    ? "SELECT images_json, audio_name FROM scratch_notes WHERE owner_key = ?"
    : "SELECT images_json, audio_name FROM scratch_notes";
  const { results } = ownerKey
    ? await db.prepare(selectSql).bind(ownerKey).all<{ images_json: string; audio_name: string }>()
    : await db.prepare(selectSql).all<{ images_json: string; audio_name: string }>();
  const files = new Set<string>();
  for (const row of results) {
    for (const name of parseImages(row.images_json)) files.add(name);
    if (row.audio_name && isSafeFileName(row.audio_name)) files.add(row.audio_name);
  }
  const deleteSql = ownerKey
    ? "DELETE FROM scratch_notes WHERE owner_key = ?"
    : "DELETE FROM scratch_notes";
  const result = ownerKey
    ? await db.prepare(deleteSql).bind(ownerKey).run()
    : await db.prepare(deleteSql).run();
  return { notes: result.meta.changes, files: [...files] };
}
