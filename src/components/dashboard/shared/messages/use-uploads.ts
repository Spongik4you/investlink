"use client";

import { useCallback, useRef, useState } from "react";

import {
  ATTACHMENT_TYPES,
  MAX_ATTACHMENT_BYTES,
  MAX_ATTACHMENTS_PER_MESSAGE,
  isImageType,
} from "@/lib/messaging/constants";

/**
 * Fișierele pregătite pentru mesajul în curs de scriere. Fiecare se încarcă
 * imediat ce e ales, direct în stocare (URL semnat), cu progres.
 */
export type Upload = {
  key: string;
  name: string;
  size: number;
  contentType: string;
  isImage: boolean;
  /** Previzualizare locală pentru imagini (fără să așteptăm serverul). */
  previewUrl: string | null;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
  /** id-ul atașamentului pe server, după reușită. */
  id?: string;
};

export function useUploads(conversationId: string) {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [error, setError] = useState<string | null>(null);
  const xhrs = useRef(new Map<string, XMLHttpRequest>());
  const countRef = useRef(0);

  const patch = useCallback((key: string, p: Partial<Upload>) => {
    setUploads((prev) => prev.map((u) => (u.key === key ? { ...u, ...p } : u)));
  }, []);

  const start = useCallback(
    async (file: File, key: string) => {
      try {
        const res = await fetch(`/api/conversations/${conversationId}/attachments`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileName: file.name, contentType: file.type, size: file.size }),
        });
        const d = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(d?.error || "Upload failed.");

        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhrs.current.set(key, xhr);
          xhr.open("PUT", d.uploadUrl);
          xhr.setRequestHeader("Content-Type", file.type);
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) patch(key, { progress: Math.round((e.loaded / e.total) * 100) });
          };
          xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload failed.")));
          xhr.onerror = () => reject(new Error("Upload failed. Check your connection."));
          xhr.onabort = () => reject(new Error("aborted"));
          xhr.send(file);
        });
        patch(key, { status: "done", progress: 100, id: d.id });
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Upload failed.";
        if (msg !== "aborted") patch(key, { status: "error", error: msg });
      } finally {
        xhrs.current.delete(key);
      }
    },
    [conversationId, patch],
  );

  const addFiles = useCallback(
    (files: File[]) => {
      setError(null);
      const accepted: Upload[] = [];
      for (const file of files) {
        if (countRef.current + accepted.length >= MAX_ATTACHMENTS_PER_MESSAGE) {
          setError(`You can attach up to ${MAX_ATTACHMENTS_PER_MESSAGE} files per message.`);
          break;
        }
        if (!ATTACHMENT_TYPES[file.type]) {
          setError(`“${file.name}”: this file type is not allowed.`);
          continue;
        }
        if (file.size > MAX_ATTACHMENT_BYTES) {
          setError(`“${file.name}” is larger than 10 MB.`);
          continue;
        }
        const key = crypto.randomUUID();
        accepted.push({
          key,
          name: file.name,
          size: file.size,
          contentType: file.type,
          isImage: isImageType(file.type),
          previewUrl: isImageType(file.type) ? URL.createObjectURL(file) : null,
          progress: 0,
          status: "uploading",
        });
        void start(file, key);
      }
      if (accepted.length) {
        countRef.current += accepted.length;
        setUploads((prev) => [...prev, ...accepted]);
      }
    },
    [start],
  );

  const remove = useCallback((key: string) => {
    xhrs.current.get(key)?.abort();
    countRef.current = Math.max(0, countRef.current - 1);
    setUploads((prev) => {
      const u = prev.find((x) => x.key === key);
      if (u?.previewUrl) URL.revokeObjectURL(u.previewUrl);
      return prev.filter((x) => x.key !== key);
    });
  }, []);

  /** După trimitere. Previzualizările rămân valide un minut (mesajul optimist le folosește). */
  const reset = useCallback(() => {
    setUploads((prev) => {
      const urls = prev.flatMap((u) => (u.previewUrl ? [u.previewUrl] : []));
      if (urls.length) setTimeout(() => urls.forEach((url) => URL.revokeObjectURL(url)), 60_000);
      return [];
    });
    countRef.current = 0;
    setError(null);
  }, []);

  const busy = uploads.some((u) => u.status === "uploading");
  const ready = uploads.filter((u) => u.status === "done");

  return { uploads, error, setError, addFiles, remove, reset, busy, ready };
}

export type UploadsApi = ReturnType<typeof useUploads>;
