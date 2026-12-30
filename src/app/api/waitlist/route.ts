import { NextResponse } from "next/server";
import {
  checkWaitlistIpLimit,
  registerWaitlist,
  WAITLIST_MAX_BODY_BYTES,
  type WaitlistActionResult,
} from "@/lib/waitlist-register";
import { publicError } from "@/lib/waitlist-errors";
import {
  createWaitlistRequestId,
  logWaitlistEvent,
  logWaitlistException,
} from "@/lib/waitlist-log";
import { WAITLIST_PRIVATE_CACHE_CONTROL } from "@/lib/browser-privacy";
import { parseWaitlistJson } from "@/lib/validations";
import {
  readLimitedRequestBody,
  requestOriginRejectionReason,
} from "@/lib/waitlist-request";

export const runtime = "nodejs";
export const maxDuration = 15;

function statusFor(result: WaitlistActionResult) {
  if (result.ok) {
    return 200;
  }

  switch (result.code) {
    case "validation":
      return 400;
    case "forbidden":
      return 403;
    case "duplicate_phone":
    case "duplicate_email":
      return 409;
    case "rate_limit":
      return 429;
    case "unavailable":
      return 503;
    default:
      return 500;
  }
}

function responseHeaders(extra?: Record<string, string>) {
  return new Headers({
    "Cache-Control": WAITLIST_PRIVATE_CACHE_CONTROL,
    Pragma: "no-cache",
    "X-Content-Type-Options": "nosniff",
    ...extra,
  });
}

function jsonResult(result: WaitlistActionResult) {
  const headers = responseHeaders();

  if (!result.ok && result.code === "rate_limit" && result.retryAfterSeconds) {
    headers.set("Retry-After", String(result.retryAfterSeconds));
  }

  if (!result.ok && result.code === "unavailable" && result.retryAfterSeconds) {
    headers.set("Retry-After", String(result.retryAfterSeconds));
  }

  return NextResponse.json(result, {
    status: statusFor(result),
    headers,
  });
}

function methodNotAllowed() {
  return NextResponse.json(publicError("validation"), {
    status: 405,
    headers: responseHeaders({
      Allow: "POST, OPTIONS",
    }),
  });
}

function isJsonContentType(value: string) {
  return value.split(";")[0]?.trim().toLowerCase() === "application/json";
}

function logRejectedRequest(reason: string, category: "validation" | "forbidden") {
  logWaitlistEvent("warn", {
    requestId: createWaitlistRequestId(),
    category,
    reason,
  });
}

function rejectUntrustedBrowserOrigin(request: Request) {
  const reason = requestOriginRejectionReason(request);
  if (!reason) {
    return null;
  }

  logRejectedRequest(reason, "forbidden");
  return jsonResult(publicError("forbidden"));
}

async function rejectIfLimited(request: Request) {
  const ipDenied = await checkWaitlistIpLimit(request.headers);
  return ipDenied ? jsonResult(ipDenied) : null;
}

export async function POST(request: Request) {
  const requestId = createWaitlistRequestId();

  try {
    const untrustedOrigin = rejectUntrustedBrowserOrigin(request);
    if (untrustedOrigin) {
      return untrustedOrigin;
    }

    const limited = await rejectIfLimited(request);
    if (limited) {
      return limited;
    }

    const url = new URL(request.url);
    if ([...url.searchParams.keys()].length > 0) {
      logRejectedRequest("unexpected_query", "forbidden");
      return jsonResult(publicError("forbidden"));
    }

    const contentType = request.headers.get("content-type") || "";
    if (!isJsonContentType(contentType)) {
      logRejectedRequest("invalid_content_type", "validation");
      return jsonResult(publicError("validation"));
    }

    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader) {
      const contentLength = Number(contentLengthHeader);
      if (!Number.isFinite(contentLength) || contentLength > WAITLIST_MAX_BODY_BYTES) {
        logRejectedRequest("payload_too_large", "validation");
        return jsonResult(publicError("validation"));
      }
    }

    const body = await readLimitedRequestBody(request, WAITLIST_MAX_BODY_BYTES);
    if (!body.ok) {
      logRejectedRequest(
        body.reason === "too_large"
          ? "payload_too_large"
          : body.reason === "timeout"
            ? "body_timeout"
            : "unreadable_body",
        "validation",
      );
      return jsonResult(
        body.reason === "timeout" ? publicError("unavailable") : publicError("validation"),
      );
    }

    const parsed = parseWaitlistJson(body.text);
    if (!parsed.ok) {
      if (parsed.reason === "unexpected_keys") {
        logRejectedRequest("unexpected_parameters", "forbidden");
        return jsonResult(publicError("forbidden"));
      }

      logRejectedRequest(
        parsed.reason === "malformed_json" ? "malformed_json" : "invalid_payload",
        "validation",
      );
      return jsonResult(publicError("validation"));
    }

    const result = await registerWaitlist(parsed.input, request.headers, {
      ipAlreadyChecked: true,
    });
    return jsonResult(result);
  } catch (error) {
    logWaitlistException(requestId, error, "unexpected");
    return jsonResult(publicError("unexpected"));
  }
}

export async function GET(request: Request) {
  const limited = await rejectIfLimited(request);
  return limited ?? methodNotAllowed();
}

export async function PUT(request: Request) {
  const limited = await rejectIfLimited(request);
  return limited ?? methodNotAllowed();
}

export async function PATCH(request: Request) {
  const limited = await rejectIfLimited(request);
  return limited ?? methodNotAllowed();
}

export async function DELETE(request: Request) {
  const limited = await rejectIfLimited(request);
  return limited ?? methodNotAllowed();
}

export async function HEAD(request: Request) {
  const limited = await rejectIfLimited(request);
  return limited ?? methodNotAllowed();
}

export async function OPTIONS(request: Request) {
  const originHeader = request.headers.get("origin");
  if (originHeader) {
    const untrustedOrigin = rejectUntrustedBrowserOrigin(request);
    if (untrustedOrigin) {
      return untrustedOrigin;
    }
  }

  const limited = await rejectIfLimited(request);
  if (limited) {
    return limited;
  }

  // No Access-Control-Allow-Origin is issued. Cross-origin browser reads stay blocked.
  return new NextResponse(null, {
    status: 204,
    headers: responseHeaders({
      Allow: "POST, OPTIONS",
    }),
  });
}
