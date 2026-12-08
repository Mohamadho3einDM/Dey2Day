"use client";

import { useEffect, useRef } from "react";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
}

const TOOLS = [
  { label: "B", title: "درشت", command: "bold", className: "font-bold" },
  { label: "I", title: "ایتالیک", command: "italic", className: "font-display italic" },
  { label: "H2", title: "تیتر دوم", command: "formatBlock", arg: "h2", className: "text-[0.7rem]" },
  { label: "H3", title: "تیتر سوم", command: "formatBlock", arg: "h3", className: "text-[0.7rem]" },
];

export function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const editor = editorRef.current;
    if (editor && editor.innerHTML !== value) editor.innerHTML = value;
    // Only sync once on mount; the editor owns its DOM afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emit = () => onChange(editorRef.current?.innerHTML ?? "");

  const run = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    emit();
  };

  const addLink = () => {
    const url = window.prompt("نشانی لینک را وارد کنید (https://…)");
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      window.alert("نشانی باید با http:// یا https:// شروع شود.");
      return;
    }
    run("createLink", url);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-plum/14 bg-white/90 transition focus-within:border-plum/45 focus-within:ring-4 focus-within:ring-lilac/15">
      <div className="flex flex-wrap items-center gap-1 border-b border-plum/10 bg-cream/60 px-2 py-1.5">
        {TOOLS.map((tool) => (
          <button
            key={tool.label}
            type="button"
            title={tool.title}
            aria-label={tool.title}
            onClick={() => run(tool.command, tool.arg)}
            className={`grid h-8 min-w-8 place-items-center rounded-lg px-2 text-[0.82rem] text-ink-soft transition hover:bg-white hover:text-plum ${tool.className}`}
          >
            {tool.label}
          </button>
        ))}

        <span className="mx-1 h-5 w-px bg-plum/10" />

        <button
          type="button"
          title="فهرست نقطه‌ای"
          aria-label="فهرست نقطه‌ای"
          onClick={() => run("insertUnorderedList")}
          className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-white hover:text-plum"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M9 6h11M9 12h11M9 18h11" />
            <circle cx="4.5" cy="6" r="1" fill="currentColor" />
            <circle cx="4.5" cy="12" r="1" fill="currentColor" />
            <circle cx="4.5" cy="18" r="1" fill="currentColor" />
          </svg>
        </button>
        <button
          type="button"
          title="فهرست شماره‌دار"
          aria-label="فهرست شماره‌دار"
          onClick={() => run("insertOrderedList")}
          className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-white hover:text-plum"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M10 6h10M10 12h10M10 18h10" />
            <path d="M4 5h1v4M3.5 9H6" />
            <path d="M4 14h2v2H4v2h2" />
          </svg>
        </button>
        <button
          type="button"
          title="نقل قول"
          aria-label="نقل قول"
          onClick={() => run("formatBlock", "blockquote")}
          className="grid h-8 w-8 place-items-center rounded-lg font-display text-lg text-ink-soft transition hover:bg-white hover:text-plum"
        >
          &rdquo;
        </button>
        <button
          type="button"
          title="افزودن لینک"
          aria-label="افزودن لینک"
          onClick={addLink}
          className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-white hover:text-plum"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1.5 1.5" />
            <path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1.5-1.5" />
          </svg>
        </button>
        <button
          type="button"
          title="پاک‌کردن قالب"
          aria-label="پاک‌کردن قالب"
          onClick={() => run("removeFormat")}
          className="ms-auto grid h-8 w-8 place-items-center rounded-lg text-ink-soft transition hover:bg-white hover:text-plum"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true">
            <path d="M4 4h16M9 20h6M12 4l-3 16" />
          </svg>
        </button>
      </div>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="توضیحات محصول"
        data-placeholder="داستان، بافت و جزئیات این محصول را اینجا بنویسید…"
        onInput={emit}
        onBlur={emit}
        className="rte prose-dey min-h-[190px] px-4 py-4 focus:outline-none"
      />
    </div>
  );
}
