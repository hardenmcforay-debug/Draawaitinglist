import "server-only";

import { validateWaitlistBrowserOrigin } from "@/lib/csrf-origin";

export const WAITLIST_BODY_READ_TIMEOUT_MS = 15_000;

export type LimitedBodyResult =
  | { ok: true; text: string }
  | { ok: false; reason: "too_large" | "timeout" | "unreadable" };

export function requestOriginMismatch(request: Request) {
  return !validateWaitlistBrowserOrigin(request.headers).ok;
}

export function requestOriginRejectionReason(request: Request) {
  const result = validateWaitlistBrowserOrigin(request.headers);
  return result.ok ? null : result.reason;
}

export async function readLimitedRequestBody(
  request: Request,
  maxBytes: number,
  timeoutMs = WAITLIST_BODY_READ_TIMEOUT_MS,
): Promise<LimitedBodyResult> {
  if (!request.body) {
    return { ok: true, text: "" };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  const deadline = Date.now() + timeoutMs;

  try {
    while (true) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        await reader.cancel();
        return { ok: false, reason: "timeout" };
      }

      let timer: ReturnType<typeof setTimeout> | undefined;
      const chunk = await Promise.race([
        reader.read(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error("body_timeout")), remaining);
        }),
      ]).finally(() => {
        if (timer) {
          clearTimeout(timer);
        }
      });

      if (chunk.done) {
        break;
      }

      total += chunk.value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return { ok: false, reason: "too_large" };
      }

      chunks.push(chunk.value);
    }
  } catch (error) {
    try {
      await reader.cancel();
    } catch {
      // Ignore cancel failures after a stalled or aborted read.
    }

    if (error instanceof Error && error.message === "body_timeout") {
      return { ok: false, reason: "timeout" };
    }

    return { ok: false, reason: "unreadable" };
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // The reader may already be cancelled.
    }
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return { ok: true, text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) };
  } catch {
    return { ok: false, reason: "unreadable" };
  }
}
