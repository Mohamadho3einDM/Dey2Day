"use client";

import { useEffect, useRef, useState } from "react";
import { faNumber, formatFaDateTime } from "@/lib/format";
import type { ScratchNote } from "@/lib/scratch";

const MAX_IMAGES = 6;

interface PendingImage {
  name: string;
  url: string;
  preview: string;
}

interface PendingAudio {
  name: string;
  url: string;
  preview: string;
}

async function uploadFile(file: File): Promise<{ url: string; name: string }> {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch("/api/admin/scratch/file", { method: "POST", body: form });
  const data = (await response.json().catch(() => null)) as { error?: string; url?: string; name?: string } | null;
  if (!response.ok || !data?.name) {
    throw new Error(data?.error ?? "آپلود فایل انجام نشد.");
  }
  return { url: data.url ?? "", name: data.name };
}

function pickMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return "";
}

/**
 * «چک‌نویس» — fast reminder pad for the day's expenses.
 * Write a line, attach a photo, or record a voice note. Later, enter
 * the real expense with details in the expenses page. This pad never
 * touches accounting numbers.
 */
export function ScratchPad({ initial }: { initial: ScratchNote[] }) {
  const [notes, setNotes] = useState<ScratchNote[]>(initial);
  const [text, setText] = useState("");
  const [images, setImages] = useState<PendingImage[]>([]);
  const [audio, setAudio] = useState<PendingAudio | null>(null);
  const [busy, setBusy] = useState<"save" | "clear" | string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function onPickFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    const room = MAX_IMAGES - images.length;
    const picked = Array.from(files).slice(0, room);
    if (picked.length === 0) {
      setError(`حداکثر ${faNumber(MAX_IMAGES)} عکس برای هر یادداشت می‌توانید بگذارید.`);
      return;
    }
    setBusy("upload");
    try {
      for (const file of picked) {
        const uploaded = await uploadFile(file);
        setImages((rows) => [
          ...rows,
          { name: uploaded.name, url: uploaded.url, preview: uploaded.url },
        ]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "آپلود عکس انجام نشد.");
    } finally {
      setBusy(null);
    }
  }

  async function startRecording() {
    setError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("ضبط صدا در این مرورگر پشتیبانی نمی‌شود.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mime = pickMimeType();
      const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        if (timerRef.current) clearInterval(timerRef.current);
        setRecording(false);
        setRecordSeconds(0);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        chunksRef.current = [];
        if (blob.size === 0) return;
        const ext = recorder.mimeType.includes("ogg")
          ? "ogg"
          : recorder.mimeType.includes("mp4")
            ? "m4a"
            : "webm";
        const file = new File([blob], `voice.${ext}`, { type: blob.type || "audio/webm" });
        setBusy("upload");
        try {
          const uploaded = await uploadFile(file);
          setAudio({ name: uploaded.name, url: uploaded.url, preview: URL.createObjectURL(blob) });
        } catch (err) {
          setError(err instanceof Error ? err.message : "آپلود پیام صوتی انجام نشد.");
        } finally {
          setBusy(null);
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      setError("میکروفن در دسترس نیست. اجازهٔ میکروفن را در مرورگر بدهید.");
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  async function saveNote() {
    setError(null);
    setBusy("save");
    try {
      const response = await fetch("/api/admin/scratch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          text: text.trim(),
          images: images.map((img) => img.name),
          audioName: audio?.name ?? "",
        }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string; note?: ScratchNote } | null;
      if (!response.ok || !data?.note) {
        setError(data?.error ?? "یادداشت ذخیره نشد.");
        return;
      }
      setNotes((rows) => [data.note as ScratchNote, ...rows]);
      setText("");
      setImages([]);
      setAudio(null);
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(null);
    }
  }

  async function removeImage(name: string) {
    setImages((rows) => rows.filter((img) => img.name !== name));
  }

  async function deleteNote(id: string) {
    if (!window.confirm("این یادداشت حذف شود؟")) return;
    setBusy(id);
    setError(null);
    try {
      const response = await fetch("/api/admin/scratch", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, action: "delete" }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "حذف انجام نشد.");
        return;
      }
      setNotes((rows) => rows.filter((note) => note.id !== id));
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(null);
    }
  }

  async function clearPad() {
    if (notes.length === 0) return;
    if (
      !window.confirm(
        `همهٔ ${faNumber(notes.length)} یادداشتِ صفحه پاک شود؟ این کار برگشت ندارد.`,
      )
    ) {
      return;
    }
    setBusy("clear");
    setError(null);
    try {
      const response = await fetch("/api/admin/scratch", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "clear" }),
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(data?.error ?? "تمیز کردن صفحه انجام نشد.");
        return;
      }
      setNotes([]);
    } catch {
      setError("ارتباط با سرور برقرار نشد.");
    } finally {
      setBusy(null);
    }
  }

  const btnBase =
    "rounded-full px-4 py-2 text-[0.8rem] font-medium transition disabled:cursor-not-allowed disabled:opacity-50";
  const btnPlum = `${btnBase} bg-plum text-white hover:bg-plum-deep`;
  const btnGhost = `${btnBase} border border-plum/20 bg-white/80 text-ink-soft hover:text-plum`;
  const btnDanger = `${btnBase} border border-red-200 bg-white/80 text-red-700 hover:bg-red-50`;

  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-[0.65rem] tracking-[0.24em] text-plum/70">SCRATCH PAD</p>
      <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[1.6rem] leading-tight text-plum-deep">چک‌نویس</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink-soft">
            هزینه‌های امروز را سریع همین‌جا یادداشت کنید؛ متن، عکس یا پیام صوتی. سر فرصت، جزئیات
            هر مورد را در صفحهٔ «هزینه‌ها» وارد کنید. چک‌نویس فقط برای یادآوری است و هیچ اثری روی
            درآمد و هزینهٔ سایت ندارد.
          </p>
        </div>
        {notes.length > 0 && (
          <button type="button" onClick={() => void clearPad()} disabled={busy !== null} className={btnDanger}>
            {busy === "clear" ? "در حال پاک‌کردن…" : "تمیز کردن صفحه"}
          </button>
        )}
      </div>

      <section className="mt-6 rounded-3xl border border-plum/10 bg-white/80 p-5">
        <label htmlFor="scratch-text" className="text-[0.8rem] font-semibold text-plum-deep">
          یادداشت سریع
        </label>
        <textarea
          id="scratch-text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={3}
          maxLength={2000}
          placeholder="مثلاً: آرد و شکر از فروشگاه — حدود ۸۵۰ هزار تومان"
          className="mt-2 w-full resize-y rounded-2xl border border-plum/15 bg-white px-3.5 py-2.5 text-[0.88rem] leading-7 text-ink outline-none transition focus:border-plum/40 focus:ring-2 focus:ring-plum/15"
        />

        {images.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {images.map((img) => (
              <li key={img.name} className="group relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.preview}
                  alt="عکس یادداشت"
                  className="h-20 w-20 rounded-2xl object-cover ring-1 ring-plum/10"
                />
                <button
                  type="button"
                  aria-label="حذف عکس"
                  onClick={() => void removeImage(img.name)}
                  className="absolute -top-2 -start-2 grid h-6 w-6 place-items-center rounded-full bg-red-600 text-xs text-white shadow"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        {audio && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-plum/10 bg-cream/60 px-3.5 py-2.5">
            <span className="text-[0.76rem] font-medium text-plum-deep">پیام صوتی آماده است:</span>
            <audio controls src={audio.preview} className="h-9 max-w-full" />
            <button
              type="button"
              onClick={() => setAudio(null)}
              className={btnGhost}
            >
              حذف صدا
            </button>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => {
              void onPickFiles(event.target.files);
              event.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy !== null || recording}
            className={btnGhost}
          >
            افزودن عکس
          </button>
          {!recording ? (
            <button
              type="button"
              onClick={() => void startRecording()}
              disabled={busy !== null || audio !== null}
              className={btnGhost}
            >
              ضبط پیام صوتی
            </button>
          ) : (
            <button type="button" onClick={stopRecording} className={`${btnPlum} bg-red-600 hover:bg-red-700`}>
              توقف ضبط ({faNumber(recordSeconds)} ثانیه)
            </button>
          )}
          <span className="ms-auto" />
          <button
            type="button"
            onClick={() => void saveNote()}
            disabled={busy !== null || recording || (!text.trim() && images.length === 0 && !audio)}
            className={btnPlum}
          >
            {busy === "save" ? "در حال ذخیره…" : busy === "upload" ? "در حال آپلود…" : "ثبت یادداشت"}
          </button>
        </div>
        <p className="mt-2 text-[0.7rem] leading-5 text-ink-soft/80">
          عکس تا ۲ مگابایت، پیام صوتی تا ۱۰ مگابایت. تا {faNumber(MAX_IMAGES)} عکس برای هر یادداشت.
        </p>
      </section>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[0.78rem] leading-6 text-red-700"
        >
          {error}
        </p>
      )}

      <h2 className="mt-8 text-[1.05rem] font-semibold text-plum-deep">
        یادداشت‌های صفحه ({faNumber(notes.length)})
      </h2>

      {notes.length === 0 ? (
        <p className="mt-4 rounded-3xl border border-plum/10 bg-white/80 p-6 text-sm text-ink-soft">
          هنوز یادداشتی نیست. اولین هزینهٔ امروز را همین‌جا بنویسید.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {notes.map((note) => (
            <li key={note.id} className="rounded-3xl border border-plum/10 bg-white/80 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="text-[0.72rem] text-ink-soft">
                  {formatFaDateTime(note.createdAt)}
                  {note.createdBy && <> — {note.createdBy}</>}
                </p>
                <button
                  type="button"
                  disabled={busy === note.id}
                  onClick={() => void deleteNote(note.id)}
                  className="rounded-full border border-red-200 bg-white/80 px-3 py-1 text-[0.72rem] text-red-700 transition hover:bg-red-50 disabled:opacity-50"
                >
                  حذف
                </button>
              </div>

              {note.text && (
                <p className="mt-2 whitespace-pre-wrap text-[0.88rem] leading-7 text-ink">{note.text}</p>
              )}

              {note.images.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {note.images.map((name) => (
                    <a key={name} href={`/media/${name}`} target="_blank" rel="noreferrer">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/media/${name}`}
                        alt="عکس یادداشت"
                        className="h-24 w-24 rounded-2xl object-cover ring-1 ring-plum/10 transition hover:ring-plum/40"
                      />
                    </a>
                  ))}
                </div>
              )}

              {note.audioUrl && (
                <div className="mt-3">
                  <audio controls src={note.audioUrl} className="max-w-full" preload="none" />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
