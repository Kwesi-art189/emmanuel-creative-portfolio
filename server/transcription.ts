import { createHmac, randomBytes } from "node:crypto";
import express, {
  type ErrorRequestHandler,
  type Express,
  type Request,
  type Response,
} from "express";
import {
  MAX_AUDIO_BYTES,
  validateAudioFile,
  type TranscriptionResult,
} from "../shared/transcription";

const MODEL = "scribe_v2";
const UPSTREAM_TIMEOUT_MS = 105_000;
const WINDOW_MS = 10 * 60 * 1000;
const CLIENT_ADMISSIONS = 3;
const GLOBAL_ADMISSIONS = 20;
const GLOBAL_CONCURRENCY = 2;

const DEFAULT_MIMES: Record<string, string> = {
  webm: "audio/webm",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  mp4: "audio/mp4",
};

type AudioMetadata = { filename: string; mime: string; extension: string };
type Lease = {
  controller: AbortController;
  release: () => void;
  processing: boolean;
};
type ServiceFailure = { status: number; code: string; message: string };

function fail(res: Response, failure: ServiceFailure): void {
  res.status(failure.status).json({
    ok: false,
    code: failure.code,
    error: failure.message,
    message: failure.message,
  });
}

const unavailable: ServiceFailure = {
  status: 503,
  code: "SERVICE_UNAVAILABLE",
  message:
    "The speech service is temporarily unavailable. Please try again later. No automatic retry was made.",
};
const oversized: ServiceFailure = {
  status: 413,
  code: "AUDIO_TOO_LARGE",
  message: "Audio exceeds the 25 MiB upload limit. Choose a smaller file.",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readMetadata(req: Request): AudioMetadata | string {
  let filename: string;
  try {
    filename = decodeURIComponent(req.get("X-Audio-Filename") ?? "");
  } catch {
    return "Send a valid URI-encoded audio filename in X-Audio-Filename.";
  }
  const extension = filename.slice(filename.lastIndexOf(".") + 1).toLowerCase();
  const suppliedMime = (req.get("Content-Type") ?? "")
    .split(";", 1)[0]
    .trim()
    .toLowerCase();
  // Generic binary is a transport placeholder, not permission for other formats.
  const mime =
    suppliedMime === "" || suppliedMime === "application/octet-stream"
      ? Object.prototype.hasOwnProperty.call(DEFAULT_MIMES, extension)
        ? DEFAULT_MIMES[extension]
        : ""
      : suppliedMime;
  const error = validateAudioFile({ name: filename, size: 1, type: mime });
  return error ?? { filename, mime, extension };
}

/** Reject obvious non-audio bytes; decoding and codec validation remain upstream. */
function hasAudioSignature(bytes: Buffer, extension: string): boolean {
  if (extension === "wav") {
    return (
      bytes.length >= 12 &&
      ["RIFF", "RIFX", "RF64"].includes(bytes.toString("ascii", 0, 4)) &&
      bytes.toString("ascii", 8, 12) === "WAVE"
    );
  }
  if (extension === "mp3") {
    return (
      bytes.length >= 3 &&
      (bytes.toString("ascii", 0, 3) === "ID3" ||
        (bytes[0] === 0xff &&
          (bytes[1] & 0xe0) === 0xe0 &&
          (bytes[1] & 0x06) !== 0))
    );
  }
  if (extension === "ogg") {
    return bytes.length >= 4 && bytes.toString("ascii", 0, 4) === "OggS";
  }
  if (extension === "webm") {
    return (
      bytes.length >= 4 &&
      bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
    );
  }
  return bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp";
}

function finiteNonnegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function validRange(value: Record<string, unknown>): boolean {
  return (
    finiteNonnegative(value.start) &&
    finiteNonnegative(value.end) &&
    value.end >= value.start
  );
}

/** Strip upstream extras; optional timestamp arrays become empty arrays. */
function parseResult(value: unknown): TranscriptionResult | null {
  if (
    !isRecord(value) ||
    "error" in value ||
    "errors" in value ||
    typeof value.text !== "string" ||
    typeof value.language !== "string" ||
    !value.language.trim() ||
    !finiteNonnegative(value.duration)
  ) {
    return null;
  }
  const segments = value.segments === undefined ? [] : value.segments;
  const words = value.words === undefined ? [] : value.words;
  if (
    !Array.isArray(segments) ||
    !Array.isArray(words) ||
    segments.length > 100_000 ||
    words.length > 100_000
  ) {
    return null;
  }

  const cleanSegments: TranscriptionResult["segments"] = [];
  for (const segment of segments) {
    if (
      !isRecord(segment) ||
      !Number.isSafeInteger(segment.id) ||
      !finiteNonnegative(segment.id) ||
      !validRange(segment) ||
      typeof segment.text !== "string"
    ) {
      return null;
    }
    cleanSegments.push({
      id: segment.id,
      start: segment.start as number,
      end: segment.end as number,
      text: segment.text,
    });
  }
  const cleanWords: TranscriptionResult["words"] = [];
  for (const word of words) {
    if (!isRecord(word) || !validRange(word) || typeof word.word !== "string") {
      return null;
    }
    cleanWords.push({
      word: word.word,
      start: word.start as number,
      end: word.end as number,
    });
  }
  return {
    text: value.text,
    language: value.language,
    duration: value.duration,
    segments: cleanSegments,
    words: cleanWords,
  };
}

function serviceCode(value: unknown, depth = 0): string {
  if (depth > 3) return "";
  if (typeof value === "string") {
    const known = value.match(
      /\b(user_account_blocked|model_membership_required|insufficient_balance|insufficient_credits|payment_required|model_lookup_failed|model_lookup_error|model_not_found|model_unavailable)\b/i
    );
    return known?.[1].toLowerCase() ?? "";
  }
  if (!isRecord(value)) return "";
  for (const key of ["code", "type", "reason", "error", "detail", "message"]) {
    const found = serviceCode(value[key], depth + 1);
    if (found) return found;
  }
  return "";
}

function serviceFailure(status: number, payload: unknown): ServiceFailure {
  const code = serviceCode(payload);
  if (code === "user_account_blocked") {
    return {
      status: 403,
      code: "USER_ACCOUNT_BLOCKED",
      message:
        "The portfolio owner's speech-service account is blocked. Processing has stopped; contact the owner. No other model will be used.",
    };
  }
  if (code === "model_membership_required") {
    return {
      status: 403,
      code: "MODEL_MEMBERSHIP_REQUIRED",
      message:
        "The portfolio owner must upgrade their speech-service membership to use scribe_v2. Contact the owner; no other model will be used.",
    };
  }
  if (
    status === 402 ||
    [
      "insufficient_balance",
      "insufficient_credits",
      "payment_required",
    ].includes(code)
  ) {
    return {
      status: 402,
      code: "OWNER_BALANCE_REQUIRED",
      message:
        "The portfolio owner needs to add speech-service balance before transcription can continue. Contact the owner; membership does not include free usage.",
    };
  }
  if (code.startsWith("model_")) return unavailable;
  if (status === 413) return oversized;
  if ([400, 415, 422].includes(status)) {
    return {
      status: 400,
      code: "INVALID_AUDIO",
      message:
        "The service could not read this audio. Choose a playable supported file or make a new recording.",
    };
  }
  if (status === 401 || status === 403) {
    return {
      status: 403,
      code: "OWNER_ACCESS_REQUIRED",
      message:
        "The portfolio owner's speech-service access needs attention. Contact the owner; processing has stopped.",
    };
  }
  return unavailable;
}

function serviceEndpoint(): string | null {
  const base = process.env.MANUS_API_URL?.trim().replace(/\/+$/, "");
  if (!base || !process.env.MANUS_API_KEY?.trim()) return null;
  try {
    const url = new URL(base);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      return null;
    return `${base}/v1/audio/transcriptions`;
  } catch {
    return null;
  }
}

/** Register before broad body parsers. Limits are per-process, not billing quotas. */
export function registerTranscriptionRoutes(app: Express): void {
  const router = express.Router();
  const salt = randomBytes(32);
  const attempts = new Map<string, number[]>();
  const activeClients = new Set<string>();
  const metadata = new WeakMap<Request, AudioMetadata>();
  const leases = new WeakMap<Request, Lease>();
  let globalAttempts: number[] = [];
  let active = 0;

  router.use((_req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    next();
  });

  router.post(
    "/",
    (req, res, next) => {
      if (req.get("Sec-Fetch-Site")?.trim().toLowerCase() === "cross-site") {
        fail(res, {
          status: 403,
          code: "CROSS_SITE_REQUEST",
          message:
            "Open the transcription page on this website to submit audio.",
        });
        return;
      }
      const audio = readMetadata(req);
      if (typeof audio === "string") {
        fail(res, { status: 400, code: "INVALID_AUDIO", message: audio });
        return;
      }
      const declaredLength = Number(req.get("Content-Length"));
      if (Number.isFinite(declaredLength) && declaredLength > MAX_AUDIO_BYTES) {
        fail(res, oversized);
        return;
      }

      const now = Date.now();
      const cutoff = now - WINDOW_MS;
      globalAttempts = globalAttempts.filter(time => time > cutoff);
      for (const [client, times] of attempts) {
        const remaining = times.filter(time => time > cutoff);
        if (remaining.length) attempts.set(client, remaining);
        else attempts.delete(client);
      }
      // Do not trust forwarded headers or Express req.ip without a verified proxy.
      const client = createHmac("sha256", salt)
        .update(req.socket.remoteAddress ?? "unknown")
        .digest("hex");
      const clientAttempts = attempts.get(client) ?? [];
      const blockedUntil = Math.max(
        clientAttempts.length >= CLIENT_ADMISSIONS
          ? clientAttempts[0] + WINDOW_MS
          : 0,
        globalAttempts.length >= GLOBAL_ADMISSIONS
          ? globalAttempts[0] + WINDOW_MS
          : 0
      );
      if (blockedUntil > now) {
        res.set(
          "Retry-After",
          String(Math.max(1, Math.ceil((blockedUntil - now) / 1000)))
        );
        fail(res, {
          status: 429,
          code: "RATE_LIMITED",
          message:
            "Too many transcription attempts. Please wait before submitting again.",
        });
        return;
      }
      if (active >= GLOBAL_CONCURRENCY || activeClients.has(client)) {
        res.set("Retry-After", "10");
        fail(res, {
          status: 429,
          code: "TRANSCRIPTION_BUSY",
          message:
            "A transcription is already processing, or the service is busy. Wait for it to finish before submitting again.",
        });
        return;
      }

      // Reserve before buffering; even failed requests consume an admission.
      // Each map entry is backed by one of at most GLOBAL_ADMISSIONS timestamps.
      clientAttempts.push(now);
      attempts.set(client, clientAttempts);
      globalAttempts.push(now);
      active++;
      activeClients.add(client);
      let released = false;
      const lease: Lease = {
        controller: new AbortController(),
        processing: false,
        release: () => {
          if (released) return;
          released = true;
          active--;
          activeClients.delete(client);
        },
      };
      metadata.set(req, audio);
      leases.set(req, lease);
      res.once("finish", () => {
        if (!lease.processing) lease.release();
      });
      res.once("close", () => {
        if (!res.writableFinished) lease.controller.abort();
        if (!lease.processing) lease.release();
      });
      next();
    },
    express.raw({ type: () => true, limit: MAX_AUDIO_BYTES, inflate: false }),
    (req, res, next) => {
      // Express 4 needs explicit rejection handling for async middleware.
      void (async () => {
        const audio = metadata.get(req)!;
        const lease = leases.get(req)!;
        const bytes: unknown = req.body;
        if (
          !Buffer.isBuffer(bytes) ||
          bytes.length === 0 ||
          !hasAudioSignature(bytes, audio.extension)
        ) {
          fail(res, {
            status: 400,
            code: "INVALID_AUDIO",
            message:
              "Send nonempty bytes from a playable supported audio file, not text or a URL.",
          });
          return;
        }
        if (bytes.length > MAX_AUDIO_BYTES) {
          fail(res, oversized);
          return;
        }
        const endpoint = serviceEndpoint();
        if (!endpoint) {
          fail(res, {
            status: 503,
            code: "SERVICE_NOT_CONFIGURED",
            message:
              "The speech service is not configured. Please contact the portfolio owner.",
          });
          return;
        }
        const form = new FormData();
        form.append(
          "file",
          new Blob([new Uint8Array(bytes)], { type: audio.mime }),
          audio.filename
        );
        form.append("model", MODEL);
        form.append("response_format", "verbose_json");
        let timedOut = false;
        lease.processing = true;
        const timeout = setTimeout(() => {
          timedOut = true;
          lease.controller.abort();
        }, UPSTREAM_TIMEOUT_MS);
        try {
          const upstream = await fetch(endpoint, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${process.env.MANUS_API_KEY!.trim()}`,
            },
            redirect: "error",
            body: form,
            signal: lease.controller.signal,
          });
          const payload: unknown = await upstream.json().catch(error => {
            if (lease.controller.signal.aborted) throw error;
            return null;
          });
          lease.controller.signal.throwIfAborted();
          if (res.destroyed) return;
          if (
            !upstream.ok ||
            (isRecord(payload) &&
              ("error" in payload ||
                "errors" in payload ||
                serviceCode(payload)))
          ) {
            fail(res, serviceFailure(upstream.status, payload));
            return;
          }
          const result = parseResult(payload);
          if (!result) {
            fail(res, {
              status: 502,
              code: "INVALID_SERVICE_RESPONSE",
              message:
                "The speech service returned an unreadable result. Please try again later. No automatic retry was made.",
            });
            return;
          }
          res.json({ ...result, model: MODEL });
        } catch {
          if (res.destroyed) return;
          fail(
            res,
            timedOut
              ? {
                  status: 504,
                  code: "TRANSCRIPTION_TIMEOUT",
                  message:
                    "Transcription took too long. Try a shorter audio file. No automatic retry was made.",
                }
              : unavailable
          );
        } finally {
          clearTimeout(timeout);
          lease.processing = false;
          lease.release();
        }
      })().catch(next);
    }
  );

  router.all("/", (_req, res) => {
    res.set("Allow", "POST");
    fail(res, {
      status: 405,
      code: "METHOD_NOT_ALLOWED",
      message: "Use POST with raw audio bytes to request a transcription.",
    });
  });

  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    const type = isRecord(error) ? error.type : undefined;
    if (type === "entity.too.large") {
      fail(res, oversized);
    } else if (
      [
        "encoding.unsupported",
        "request.aborted",
        "request.size.invalid",
        "entity.parse.failed",
      ].includes(String(type))
    ) {
      fail(res, {
        status: 400,
        code: "INVALID_AUDIO",
        message: "Send uncompressed raw audio bytes from a supported file.",
      });
    } else {
      fail(res, unavailable);
    }
  };
  router.use(handleError);
  app.use("/api/transcribe", router);
}
