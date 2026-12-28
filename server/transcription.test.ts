import express from "express";
import { createServer, request, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_AUDIO_BYTES } from "../shared/transcription";
import { registerTranscriptionRoutes } from "./transcription";

const upstreamResult = {
  text: "Hello creative world.",
  language: "en",
  duration: 2.5,
  segments: [
    {
      id: 0,
      start: 0.1,
      end: 2.5,
      text: "Hello creative world.",
      tokens: [123],
    },
  ],
  words: [{ word: "Hello", start: 0.1, end: 0.6, confidence: 0.9 }],
  internal: "private upstream metadata",
};
const cleanResult = {
  text: upstreamResult.text,
  language: "en",
  duration: 2.5,
  segments: [{ id: 0, start: 0.1, end: 2.5, text: "Hello creative world." }],
  words: [{ word: "Hello", start: 0.1, end: 0.6 }],
  model: "scribe_v2",
};
const upstream = vi.fn<typeof fetch>();
let server: Server | undefined;
let port = 0;

function wave(size = 204): Buffer {
  const bytes = Buffer.alloc(size);
  bytes.write("RIFF", 0);
  bytes.writeUInt32LE(size - 8, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(8_000, 24);
  bytes.writeUInt32LE(16_000, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(size - 44, 40);
  return bytes;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

type HttpResult = {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  body: any;
};
type SubmitOptions = {
  bytes?: Buffer;
  filename?: string | null;
  mime?: string | null;
  headers?: Record<string, string>;
  localAddress?: string;
  method?: string;
  chunked?: boolean;
  path?: string;
};

/** Use Node HTTP, not mocked fetch, for the entire actual Express request stack. */
function submit(options: SubmitOptions = {}): Promise<HttpResult> {
  const bytes = options.bytes ?? wave();
  const method = options.method ?? "POST";
  const headers: Record<string, string> = { ...options.headers };
  if (options.filename !== null)
    headers["X-Audio-Filename"] =
      options.filename ?? encodeURIComponent("My voice.WAV");
  if (options.mime !== null)
    headers["Content-Type"] = options.mime ?? "audio/wav";
  if (method === "POST") {
    if (options.chunked) headers["Transfer-Encoding"] = "chunked";
    else headers["Content-Length"] = String(bytes.length);
  }
  return new Promise((resolve, reject) => {
    const req = request(
      {
        hostname: "127.0.0.1",
        port,
        path: options.path ?? "/api/transcribe",
        method,
        headers,
        localAddress: options.localAddress,
      },
      res => {
        const chunks: Buffer[] = [];
        res.on("data", chunk => chunks.push(Buffer.from(chunk)));
        res.on("error", reject);
        res.on("end", () => {
          try {
            resolve({
              status: res.statusCode!,
              headers: res.headers,
              body: JSON.parse(Buffer.concat(chunks).toString("utf8")),
            });
          } catch (error) {
            reject(error);
          }
        });
      }
    );
    req.on("error", reject);
    req.end(method === "POST" ? bytes : undefined);
  });
}

function expectPrivate(result: HttpResult): void {
  expect(result.headers["cache-control"]).toBe("private, no-store");
  expect(result.headers["content-type"]).toContain("application/json");
  expect(result.headers["access-control-allow-origin"]).toBeUndefined();
}

function expectFailure(
  result: HttpResult,
  status: number,
  code?: string
): void {
  expectPrivate(result);
  expect(result.status).toBe(status);
  expect(result.body).toEqual({
    ok: false,
    code: code ?? expect.any(String),
    error: expect.any(String),
    message: expect.any(String),
  });
  expect(JSON.stringify(result.body)).not.toMatch(
    /secret-owner-key|private upstream metadata|PRIVATE_ERROR|private\.example/
  );
}

beforeEach(async () => {
  vi.stubEnv("MANUS_API_URL", "https://private.example/base///");
  vi.stubEnv("MANUS_API_KEY", "secret-owner-key");
  upstream.mockReset();
  upstream.mockImplementation(async () => jsonResponse(upstreamResult));
  vi.stubGlobal("fetch", upstream);
  const app = express();
  registerTranscriptionRoutes(app);
  app.use(express.json({ limit: "50mb" }));
  app.post("/other", (req, res) => res.json({ text: req.body.text }));
  app.use((_req, res) => res.type("html").send("<html>static fallback</html>"));
  server = createServer(app);
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", resolve);
  });
  port = (server.address() as AddressInfo).port;
});

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  if (server) {
    const current = server;
    server = undefined;
    await new Promise<void>((resolve, reject) => {
      current.close(error => (error ? reject(error) : resolve()));
      current.closeAllConnections();
    });
  }
});

describe("POST /api/transcribe native transport", () => {
  it("uses exact scribe_v2 native FormData, omits language/prompt, and strips extra result fields", async () => {
    const result = await submit();
    expectPrivate(result);
    expect(result.status).toBe(200);
    expect(result.body).toEqual(cleanResult);
    expect(upstream).toHaveBeenCalledTimes(1);
    const [url, init] = upstream.mock.calls[0];
    expect(url).toBe("https://private.example/base/v1/audio/transcriptions");
    expect(init).toMatchObject({
      method: "POST",
      redirect: "error",
      headers: { Authorization: "Bearer secret-owner-key" },
      signal: expect.any(AbortSignal),
    });
    const form = init!.body as FormData;
    expect(form).toBeInstanceOf(FormData);
    expect([...form.keys()]).toEqual(["file", "model", "response_format"]);
    expect(form.get("model")).toBe("scribe_v2");
    expect(form.get("response_format")).toBe("verbose_json");
    expect(form.has("language")).toBe(false);
    expect(form.has("prompt")).toBe(false);
    const file = form.get("file") as File;
    expect(file.name).toBe("My voice.WAV");
    expect(file.type).toBe("audio/wav");
    expect(Buffer.from(await file.arrayBuffer())).toEqual(wave());
    expect((init!.signal as AbortSignal).aborted).toBe(false);
  });

  it.each([null, "application/octet-stream"])(
    "infers MIME from the extension for %s transport type",
    async mime => {
      const result = await submit({ mime });
      expect(result.status).toBe(200);
      expect(
        ((upstream.mock.calls[0][1]!.body as FormData).get("file") as File).type
      ).toBe("audio/wav");
    }
  );

  it.each([
    [
      "webm",
      "audio/webm;codecs=opus",
      Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x01]),
    ],
    ["mp3", "audio/mp3", Buffer.from("ID3valid-mp3")],
    ["mp3", "audio/mpeg", Buffer.from([0xff, 0xfb, 0x90, 0x64])],
    ["wav", "audio/x-wav", wave()],
    ["ogg", "application/ogg", Buffer.from("OggSvalid-ogg")],
    ["m4a", "audio/x-m4a", Buffer.from("\u0000\u0000\u0000\u0018ftypM4A ")],
    ["mp4", "video/mp4", Buffer.from("\u0000\u0000\u0000\u0018ftypisom")],
  ] as const)(
    "accepts container %s and MIME alias %s",
    async (extension, mime, bytes) => {
      const result = await submit({
        filename: `voice.${extension.toUpperCase()}`,
        mime,
        bytes,
      });
      expectPrivate(result);
      expect(result.status).toBe(200);
      expect(upstream).toHaveBeenCalledTimes(1);
    }
  );

  it("normalizes omitted optional timestamp arrays, not missing required response fields", async () => {
    upstream.mockResolvedValue(
      jsonResponse({ text: "Speech.", language: "en", duration: 1 })
    );
    expect((await submit()).body).toEqual({
      text: "Speech.",
      language: "en",
      duration: 1,
      segments: [],
      words: [],
      model: "scribe_v2",
    });
  });

  it("leaves the application's later JSON parser and other routes intact", async () => {
    const result = await submit({
      path: "/other",
      filename: null,
      mime: "application/json",
      bytes: Buffer.from(JSON.stringify({ text: "unrelated" })),
    });
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ text: "unrelated" });
    expect(upstream).not.toHaveBeenCalled();
  });
});

describe("raw upload validation and HTTP safety", () => {
  it.each([
    { filename: null },
    { filename: "bad%ZZ.wav" },
    { filename: encodeURIComponent("https://private.example/audio.wav") },
    { filename: encodeURIComponent("../audio.wav") },
    { filename: encodeURIComponent("voice\u0000.wav") },
    { filename: "voice.flac" },
    { mime: "audio/mpeg" },
    { mime: "application/json" },
    { filename: "voice.constructor", mime: null },
  ])("rejects invalid metadata %j before external fetch", async options => {
    expectFailure(await submit(options), 400, "INVALID_AUDIO");
    expect(upstream).not.toHaveBeenCalled();
  });

  it.each([
    Buffer.alloc(0),
    Buffer.from("not audio"),
    Buffer.from("https://private.example/audio.wav"),
  ])(
    "rejects empty or obviously invalid bytes %j without upstream calls",
    async bytes => {
      expectFailure(await submit({ bytes }), 400, "INVALID_AUDIO");
      expect(upstream).not.toHaveBeenCalled();
    }
  );

  it("rejects compressed raw bodies with a safe actionable parser error", async () => {
    expectFailure(
      await submit({ headers: { "Content-Encoding": "gzip" } }),
      400,
      "INVALID_AUDIO"
    );
    expect(upstream).not.toHaveBeenCalled();
    // Failed parsing releases the in-flight lease.
    expect((await submit()).status).toBe(200);
  });

  it("accepts exactly 25 MiB without a hidden smaller parser ceiling", async () => {
    const result = await submit({ bytes: wave(MAX_AUDIO_BYTES) });
    expectPrivate(result);
    expect(result.status).toBe(200);
    expect(
      ((upstream.mock.calls[0][1]!.body as FormData).get("file") as File).size
    ).toBe(MAX_AUDIO_BYTES);
  });

  it.each([false, true])(
    "rejects oversized audio with chunked=%s",
    async chunked => {
      expectFailure(
        await submit({ bytes: wave(MAX_AUDIO_BYTES + 1), chunked }),
        413,
        "AUDIO_TOO_LARGE"
      );
      expect(upstream).not.toHaveBeenCalled();
    }
  );

  it("rejects cross-site submissions and does not enable CORS", async () => {
    expectFailure(
      await submit({
        headers: {
          "Sec-Fetch-Site": "cross-site",
          Origin: "https://other.example",
        },
      }),
      403,
      "CROSS_SITE_REQUEST"
    );
    expect(upstream).not.toHaveBeenCalled();
    expect(
      (await submit({ headers: { "Sec-Fetch-Site": "same-origin" } })).status
    ).toBe(200);
  });

  it.each(["GET", "PUT", "DELETE", "OPTIONS"])(
    "returns private 405 JSON, not static fallback, for %s",
    async method => {
      const result = await submit({ method });
      expectFailure(result, 405, "METHOD_NOT_ALLOWED");
      expect(result.headers.allow).toBe("POST");
      expect(result.headers["access-control-allow-methods"]).toBeUndefined();
      expect(upstream).not.toHaveBeenCalled();
    }
  );
});

describe("safe upstream service failures, with no retries or alternate models", () => {
  it.each([
    [
      400,
      { error: { message: "PRIVATE_ERROR invalid bytes" } },
      400,
      "INVALID_AUDIO",
    ],
    [422, { error: "PRIVATE_ERROR invalid audio" }, 400, "INVALID_AUDIO"],
    [413, { error: "PRIVATE_ERROR large" }, 413, "AUDIO_TOO_LARGE"],
    [
      402,
      { error: "PRIVATE_ERROR owner credits" },
      402,
      "OWNER_BALANCE_REQUIRED",
    ],
    [
      403,
      {
        error: {
          code: "user_account_blocked",
          message: "PRIVATE_ERROR secret-owner-key",
        },
      },
      403,
      "USER_ACCOUNT_BLOCKED",
    ],
    [
      403,
      {
        error: { code: "model_membership_required", message: "PRIVATE_ERROR" },
      },
      403,
      "MODEL_MEMBERSHIP_REQUIRED",
    ],
    [
      200,
      { error: { code: "user_account_blocked", message: "PRIVATE_ERROR" } },
      403,
      "USER_ACCOUNT_BLOCKED",
    ],
    [
      200,
      { error: "model_membership_required: PRIVATE_ERROR" },
      403,
      "MODEL_MEMBERSHIP_REQUIRED",
    ],
    [
      200,
      { code: "insufficient_balance", message: "PRIVATE_ERROR" },
      402,
      "OWNER_BALANCE_REQUIRED",
    ],
    [
      503,
      { error: { code: "model_lookup_failed", message: "PRIVATE_ERROR" } },
      503,
      "SERVICE_UNAVAILABLE",
    ],
    [
      404,
      { error: { code: "model_not_found", message: "PRIVATE_ERROR" } },
      503,
      "SERVICE_UNAVAILABLE",
    ],
    [429, { error: "PRIVATE_ERROR rate limit" }, 503, "SERVICE_UNAVAILABLE"],
    [
      401,
      { error: "PRIVATE_ERROR authorization" },
      403,
      "OWNER_ACCESS_REQUIRED",
    ],
    [
      200,
      { ...upstreamResult, error: { message: "PRIVATE_ERROR" } },
      503,
      "SERVICE_UNAVAILABLE",
    ],
    [200, { errors: ["PRIVATE_ERROR"] }, 503, "SERVICE_UNAVAILABLE"],
  ] as const)(
    "maps upstream %s and %j to %s / %s",
    async (status, payload, expectedStatus, code) => {
      upstream.mockResolvedValue(jsonResponse(payload, status));
      expectFailure(await submit(), expectedStatus, code);
      expect(upstream).toHaveBeenCalledTimes(1);
      expect((upstream.mock.calls[0][1]!.body as FormData).get("model")).toBe(
        "scribe_v2"
      );
    }
  );

  it.each([
    null,
    [],
    {},
    { text: "hello" },
    { ...upstreamResult, text: 1 },
    { ...upstreamResult, language: "" },
    { ...upstreamResult, language: null },
    { ...upstreamResult, duration: -1 },
    { ...upstreamResult, duration: "2.5" },
    { ...upstreamResult, duration: null },
    { ...upstreamResult, segments: null },
    { ...upstreamResult, words: {} },
    {
      ...upstreamResult,
      segments: [{ id: 0, start: 2, end: 1, text: "wrong range" }],
    },
    {
      ...upstreamResult,
      segments: [{ id: 0.5, start: 0, end: 1, text: "bad ID" }],
    },
    { ...upstreamResult, words: [{ word: 10, start: 0, end: 1 }] },
    { ...upstreamResult, words: [{ word: "hello", start: -1, end: 1 }] },
  ])("does not succeed for malformed HTTP 200 payload %j", async payload => {
    upstream.mockResolvedValue(jsonResponse(payload));
    expectFailure(await submit(), 502, "INVALID_SERVICE_RESPONSE");
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it("does not succeed for HTML or invalid JSON in HTTP 200", async () => {
    upstream.mockResolvedValue(
      new Response("<html>PRIVATE_ERROR secret-owner-key</html>")
    );
    expectFailure(await submit(), 502, "INVALID_SERVICE_RESPONSE");
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it("sanitizes thrown transport errors and releases concurrency", async () => {
    upstream.mockRejectedValueOnce(new Error("PRIVATE_ERROR secret-owner-key"));
    expectFailure(await submit(), 503, "SERVICE_UNAVAILABLE");
    expect((await submit()).status).toBe(200);
    expect(upstream).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["MANUS_API_URL", ""],
    ["MANUS_API_KEY", ""],
    ["MANUS_API_URL", "file:///tmp/private"],
    ["MANUS_API_URL", "not a URL"],
  ])(
    "requires valid server configuration %s=%s without external calls",
    async (key, value) => {
      vi.stubEnv(key, value);
      expectFailure(await submit(), 503, "SERVICE_NOT_CONFIGURED");
      expect(upstream).not.toHaveBeenCalled();
    }
  );

  it("aborts once at 105 seconds, below the gateway deadline", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let started!: () => void;
    const called = new Promise<void>(resolve => {
      started = resolve;
    });
    upstream.mockImplementation(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init!.signal!.addEventListener(
            "abort",
            () => reject(new Error("PRIVATE_ERROR aborted")),
            { once: true }
          );
          started();
        })
    );
    const pending = submit();
    await called;
    await vi.advanceTimersByTimeAsync(104_999);
    expect(upstream.mock.calls[0][1]!.signal!.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expectFailure(await pending, 504, "TRANSCRIPTION_TIMEOUT");
    expect(upstream).toHaveBeenCalledTimes(1);
    expect(upstream.mock.calls[0][1]!.signal!.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("bounded admissions and concurrency", () => {
  it("limits a direct client to three attempts, ignores forwarded IPs, and expires the window", async () => {
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now);
    for (let i = 0; i < 3; i++) {
      expect(
        (await submit({ headers: { "X-Forwarded-For": `192.0.2.${i}` } }))
          .status
      ).toBe(200);
    }
    const blocked = await submit({
      headers: { "X-Forwarded-For": "198.51.100.10" },
    });
    expectFailure(blocked, 429, "RATE_LIMITED");
    expect(blocked.headers["retry-after"]).toBe("600");
    expect(upstream).toHaveBeenCalledTimes(3);
    vi.mocked(Date.now).mockReturnValue(now + 600_000);
    expect((await submit()).status).toBe(200);
    expect(upstream).toHaveBeenCalledTimes(4);
  });

  it("counts failed upstream attempts toward admissions without automatically retrying", async () => {
    upstream.mockResolvedValue(jsonResponse({ error: "PRIVATE_ERROR" }, 503));
    for (let i = 0; i < 3; i++) expectFailure(await submit(), 503);
    expectFailure(await submit(), 429, "RATE_LIMITED");
    expect(upstream).toHaveBeenCalledTimes(3);
  });

  it("limits total admissions to twenty across actual distinct socket addresses", async () => {
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now);
    for (let i = 2; i < 22; i++) {
      expect((await submit({ localAddress: `127.0.0.${i}` })).status).toBe(200);
    }
    const blocked = await submit({ localAddress: "127.0.0.22" });
    expectFailure(blocked, 429, "RATE_LIMITED");
    expect(blocked.headers["retry-after"]).toBe("600");
    expect(upstream).toHaveBeenCalledTimes(20);
    vi.mocked(Date.now).mockReturnValue(now + 600_000);
    expect((await submit({ localAddress: "127.0.0.22" })).status).toBe(200);
  });

  it("allows only one in-flight request per client and two globally, then releases slots", async () => {
    const complete: ((value: Response) => void)[] = [];
    const startSignals: (() => void)[] = [];
    const started = [0, 1].map(
      () => new Promise<void>(resolve => startSignals.push(resolve))
    );
    upstream.mockImplementation(
      () =>
        new Promise<Response>(resolve => {
          complete.push(resolve);
          startSignals[complete.length - 1]();
        })
    );
    const first = submit({ localAddress: "127.0.0.2" });
    await started[0];
    const sameClient = await submit({ localAddress: "127.0.0.2" });
    expectFailure(sameClient, 429, "TRANSCRIPTION_BUSY");
    expect(sameClient.headers["retry-after"]).toBe("10");
    const second = submit({ localAddress: "127.0.0.3" });
    await started[1];
    expectFailure(
      await submit({ localAddress: "127.0.0.4" }),
      429,
      "TRANSCRIPTION_BUSY"
    );
    expect(upstream).toHaveBeenCalledTimes(2);
    complete[0](jsonResponse(upstreamResult));
    complete[1](jsonResponse(upstreamResult));
    expect((await first).status).toBe(200);
    expect((await second).status).toBe(200);
    upstream.mockImplementation(async () => jsonResponse(upstreamResult));
    expect((await submit({ localAddress: "127.0.0.4" })).status).toBe(200);
  });
});

describe("upload and cancellation lifecycle", () => {
  it("reserves concurrency before buffering and releases an aborted upload", async () => {
    let closed!: () => void;
    const disconnected = new Promise<void>(resolve => {
      closed = resolve;
    });
    const accepted = new Promise<void>(resolve => {
      server!.once("request", (_req, res) => {
        res.once("close", closed);
        resolve();
      });
    });
    const stalled = request({
      hostname: "127.0.0.1",
      port,
      path: "/api/transcribe",
      method: "POST",
      localAddress: "127.0.0.2",
      headers: {
        "Content-Type": "audio/wav",
        "X-Audio-Filename": "voice.wav",
        "Content-Length": String(wave().length),
      },
    });
    stalled.on("error", () => {});
    stalled.flushHeaders();
    await accepted;
    expectFailure(
      await submit({ localAddress: "127.0.0.2" }),
      429,
      "TRANSCRIPTION_BUSY"
    );
    expect(upstream).not.toHaveBeenCalled();
    stalled.destroy();
    await disconnected;
    expect((await submit({ localAddress: "127.0.0.2" })).status).toBe(200);
    expect(upstream).toHaveBeenCalledTimes(1);
  });

  it("cancels the upstream request when the real HTTP client disconnects", async () => {
    let started!: () => void;
    let stopped!: () => void;
    const called = new Promise<void>(resolve => {
      started = resolve;
    });
    const aborted = new Promise<void>(resolve => {
      stopped = resolve;
    });
    upstream.mockImplementation(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init!.signal!.addEventListener(
            "abort",
            () => {
              reject(new Error("PRIVATE_ERROR disconnected"));
              stopped();
            },
            { once: true }
          );
          started();
        })
    );
    const client = request({
      hostname: "127.0.0.1",
      port,
      path: "/api/transcribe",
      method: "POST",
      localAddress: "127.0.0.2",
      headers: {
        "Content-Type": "audio/wav",
        "X-Audio-Filename": "voice.wav",
        "Content-Length": String(wave().length),
      },
    });
    client.on("error", () => {});
    client.end(wave());
    await called;
    client.destroy();
    await aborted;
    expect(upstream.mock.calls[0][1]!.signal!.aborted).toBe(true);
    upstream.mockImplementation(async () => jsonResponse(upstreamResult));
    expect((await submit({ localAddress: "127.0.0.2" })).status).toBe(200);
    expect(upstream).toHaveBeenCalledTimes(2);
  });

  it("keeps the deadline active while reading a stalled upstream JSON body", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let started!: () => void;
    const called = new Promise<void>(resolve => {
      started = resolve;
    });
    upstream.mockImplementation(async (_url, init) => {
      const stream = new ReadableStream({
        start(controller) {
          init!.signal!.addEventListener(
            "abort",
            () => controller.error(new Error("PRIVATE_ERROR stalled body")),
            { once: true }
          );
        },
      });
      const response = new Response(stream);
      started();
      return response;
    });
    const pending = submit();
    await called;
    await vi.advanceTimersByTimeAsync(105_000);
    expectFailure(await pending, 504, "TRANSCRIPTION_TIMEOUT");
    expect(upstream).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
