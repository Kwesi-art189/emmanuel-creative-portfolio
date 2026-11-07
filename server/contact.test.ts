import express from "express";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contactProjectTypes, contactSchema } from "../shared/contact";
import { registerContactRoutes } from "./contact";
import { notifyOwner } from "./_core/notification";

vi.mock("./_core/notification", () => ({ notifyOwner: vi.fn() }));
const notify = vi.mocked(notifyOwner);

const validContact = {
  name: "Avery Lane",
  email: "avery@example.com",
  message: "I would love to discuss a new identity project.",
  projectType: "Branding",
  website: "",
};

let server: Server | undefined;
let origin = "";

async function startContactServer() {
  const app = express();
  registerContactRoutes(app);
  // Match the production order and prove contact doesn't alter other parsers.
  app.use(express.json({ limit: "50mb" }));
  app.post("/other", (req, res) => res.json({ length: req.body.text.length }));
  app.use((_req, res) => res.type("html").send("<html>static fallback</html>"));
  server = createServer(app);
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", resolve);
  });
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

async function postContact(input: unknown = validContact) {
  const response = await fetch(`${origin}/api/contact`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  return { response, body: await response.json() };
}

beforeEach(() => {
  notify.mockReset();
  notify.mockResolvedValue(true);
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

describe("shared contact schema", () => {
  it("exports the exact project choices, trims contact details, and defaults optional fields", () => {
    expect(contactProjectTypes).toEqual([
      "Branding",
      "Print",
      "Digital Media",
      "Other",
    ]);
    expect(
      contactSchema.parse({
        name: "  Avery Lane  ",
        email: "  avery@example.com  ",
        message: "  A sufficiently long message.  ",
      })
    ).toEqual({
      name: "Avery Lane",
      email: "avery@example.com",
      message: "A sufficiently long message.",
      projectType: "",
      website: "",
    });
    for (const projectType of [...contactProjectTypes, ""]) {
      expect(
        contactSchema.safeParse({ ...validContact, projectType }).success
      ).toBe(true);
    }
  });

  it("enforces boundary lengths after trimming and the honeypot maximum", () => {
    expect(
      contactSchema.safeParse({
        ...validContact,
        name: "a",
        message: "a".repeat(10),
      }).success
    ).toBe(true);
    expect(
      contactSchema.safeParse({
        ...validContact,
        name: "a".repeat(100),
        message: "a".repeat(3000),
        website: "a".repeat(200),
      }).success
    ).toBe(true);
    const email254 = `${"a".repeat(64)}@${"b".repeat(63)}.${"c".repeat(63)}.${"d".repeat(61)}`;
    expect(email254).toHaveLength(254);
    expect(
      contactSchema.safeParse({ ...validContact, email: email254 }).success
    ).toBe(true);
    expect(
      contactSchema.safeParse({ ...validContact, email: `${email254}d` })
        .success
    ).toBe(false);
  });
});

describe("POST /api/contact (real HTTP middleware, mocked owner notifications)", () => {
  beforeEach(startContactServer);

  it("returns success only after notifying the owner with trimmed contact details", async () => {
    const { response, body } = await postContact({
      ...validContact,
      name: "  Avery Lane  ",
      email: "  avery@example.com  ",
      message: `  ${validContact.message}  `,
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(body).toEqual({ ok: true });
    expect(notify).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith({
      title: "New portfolio contact",
      content: `Name: Avery Lane\nEmail: avery@example.com\nProject type: Branding\n\nMessage:\n${validContact.message}`,
    });
  });

  it("accepts omitted optional fields and identifies an unspecified project", async () => {
    const { response, body } = await postContact({
      name: validContact.name,
      email: validContact.email,
      message: validContact.message,
    });
    expect(response.status).toBe(200);
    expect(body).toEqual({ ok: true });
    expect(notify.mock.calls[0][0].content).toContain(
      "Project type: Not specified"
    );
  });

  it("rejects invalid required fields, lengths, and project choices without notifying", async () => {
    const invalid = [
      {},
      null,
      [],
      { ...validContact, name: "   " },
      { ...validContact, name: "a".repeat(101) },
      { ...validContact, email: "not-an-email" },
      { ...validContact, email: `${"a".repeat(250)}@example.com` },
      { ...validContact, message: "short" },
      { ...validContact, message: "a".repeat(3001) },
      { ...validContact, projectType: "Not a project" },
      { ...validContact, projectType: null },
      { ...validContact, website: "a".repeat(201) },
      { ...validContact, website: 5 },
    ];
    for (const input of invalid) {
      const { response, body } = await postContact(input);
      expect(response.status).toBe(400);
      expect(body).toEqual({ ok: false, message: expect.any(String) });
      expect(JSON.stringify(body)).not.toContain(validContact.email);
    }
    expect(notify).not.toHaveBeenCalled();
  });

  it("rejects a filled honeypot, even whitespace, without notifying", async () => {
    for (const website of ["https://spam.example", " "]) {
      const { response, body } = await postContact({
        ...validContact,
        website,
      });
      expect(response.status).toBe(400);
      expect(body.ok).toBe(false);
    }
    expect(notify).not.toHaveBeenCalled();
  });

  it.each(["false", "rejection"])(
    "returns a safe 503 for notification %s",
    async failure => {
      if (failure === "false") notify.mockResolvedValue(false);
      else
        notify.mockRejectedValue(
          new Error(
            `private upstream error: ${validContact.email} ${validContact.message}`
          )
        );
      const { response, body } = await postContact();
      expect(response.status).toBe(503);
      expect(body).toEqual({
        ok: false,
        message: "Contact service is unavailable. Please try again later.",
      });
      expect(notify).toHaveBeenCalledTimes(1);
    }
  );

  it("waits for explicit notification acceptance before returning success", async () => {
    let accept!: (value: boolean) => void;
    let submitted!: () => void;
    const started = new Promise<void>(resolve => {
      submitted = resolve;
    });
    notify.mockImplementation(() => {
      submitted();
      return new Promise<boolean>(resolve => {
        accept = resolve;
      });
    });
    let responseReceived = false;
    const pending = postContact().then(result => {
      responseReceived = true;
      return result;
    });
    await started;
    expect(responseReceived).toBe(false);
    accept(true);
    expect((await pending).body).toEqual({ ok: true });
  });

  it("limits an email to three attempts, normalizes casing, and expires the window", async () => {
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now);
    for (let index = 0; index < 3; index++) {
      expect((await postContact()).response.status).toBe(200);
    }
    const { response, body } = await postContact({
      ...validContact,
      email: "AVERY@EXAMPLE.COM",
    });
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("600");
    expect(body.ok).toBe(false);
    expect(notify).toHaveBeenCalledTimes(3);
    vi.mocked(Date.now).mockReturnValue(now + 10 * 60 * 1000);
    expect((await postContact()).response.status).toBe(200);
    expect(notify).toHaveBeenCalledTimes(4);
  });

  it("also counts failed service attempts toward the per-email limit", async () => {
    notify.mockResolvedValue(false);
    for (let index = 0; index < 3; index++) {
      expect((await postContact()).response.status).toBe(503);
    }
    expect((await postContact()).response.status).toBe(429);
    expect(notify).toHaveBeenCalledTimes(3);
  });

  it("limits global contact attempts to 50 and frees expired entries", async () => {
    const now = Date.now();
    vi.spyOn(Date, "now").mockReturnValue(now);
    for (let index = 0; index < 50; index++) {
      expect(
        (
          await postContact({
            ...validContact,
            email: `visitor${index}@example.com`,
          })
        ).response.status
      ).toBe(200);
    }
    const { response, body } = await postContact({
      ...validContact,
      email: "another@example.com",
    });
    expect(response.status).toBe(429);
    expect(body.ok).toBe(false);
    expect(notify).toHaveBeenCalledTimes(50);
    vi.mocked(Date.now).mockReturnValue(now + 10 * 60 * 1000);
    expect((await postContact()).response.status).toBe(200);
  });

  it("rejects oversized JSON before the broad parser and leaves other routes unaffected", async () => {
    const text = "x".repeat(13 * 1024);
    const { response, body } = await postContact({
      ...validContact,
      extra: text,
    });
    expect(response.status).toBe(413);
    expect(body).toEqual({ ok: false, message: expect.any(String) });
    expect(notify).not.toHaveBeenCalled();
    const unrelated = await fetch(`${origin}/other`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
    });
    expect(unrelated.status).toBe(200);
    expect(await unrelated.json()).toEqual({ length: text.length });
  });

  it("returns JSON 400 for malformed JSON and unsupported content types", async () => {
    for (const [contentType, body] of [
      ["application/json", '{"name":'],
      ["text/plain", JSON.stringify(validContact)],
    ]) {
      const response = await fetch(`${origin}/api/contact`, {
        method: "POST",
        headers: { "content-type": contentType },
        body,
      });
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        ok: false,
        message: expect.any(String),
      });
    }
    expect(notify).not.toHaveBeenCalled();
  });

  it("returns 405 JSON rather than static index HTML for GET and other methods", async () => {
    for (const method of ["GET", "PUT", "DELETE"]) {
      const response = await fetch(`${origin}/api/contact`, { method });
      expect(response.status).toBe(405);
      expect(response.headers.get("allow")).toBe("POST");
      expect(response.headers.get("content-type")).toContain(
        "application/json"
      );
      expect(await response.json()).toEqual({
        ok: false,
        message: expect.any(String),
      });
    }
    expect(notify).not.toHaveBeenCalled();
  });
});

describe("owner notification transport (stubbed fetch, no provider network)", () => {
  const payload = {
    title: "Contact alert",
    content: "Email: visitor@example.com\nPrivate contact message.",
  };

  async function actualNotify() {
    return (
      await vi.importActual<typeof import("./_core/notification")>(
        "./_core/notification"
      )
    ).notifyOwner;
  }

  beforeEach(() => {
    vi.stubEnv("MANUS_API_URL", "https://notification.example/base");
    vi.stubEnv("MANUS_API_KEY", "test-only-never-sent");
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it.each([200, 204])(
    "accepts a valid HTTP %s response and uses the Connect contract",
    async status => {
      const request = vi
        .fn()
        .mockResolvedValue(
          new Response(status === 204 ? null : "{}", { status })
        );
      vi.stubGlobal("fetch", request);
      expect(await (await actualNotify())(payload)).toBe(true);
      expect(request).toHaveBeenCalledWith(
        "https://notification.example/base/webdevtoken.v1.WebDevService/SendNotification",
        expect.objectContaining({
          method: "POST",
          headers: {
            accept: "application/json",
            authorization: "Bearer test-only-never-sent",
            "content-type": "application/json",
            "connect-protocol-version": "1",
          },
          body: JSON.stringify(payload),
          signal: expect.any(AbortSignal),
        })
      );
    }
  );

  it("rejects an error object in HTTP 200 without logging its private contents", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify({ error: { message: payload.content } }))
        )
    );
    expect(await (await actualNotify())(payload)).toBe(false);
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain(
      "visitor@example.com"
    );
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain(
      "Private contact message"
    );
  });

  it("rejects non-2xx and thrown transport errors without leaking details", async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(new Response(payload.content, { status: 503 }))
      .mockRejectedValueOnce(new Error(payload.content));
    vi.stubGlobal("fetch", request);
    const send = await actualNotify();
    expect(await send(payload)).toBe(false);
    expect(await send(payload)).toBe(false);
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain(
      "visitor@example.com"
    );
  });

  it("rejects an unexpected HTML success body instead of claiming delivery", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("<html>proxy error</html>"))
    );
    expect(await (await actualNotify())(payload)).toBe(false);
  });

  it("aborts a stalled transport after ten seconds and resolves false", async () => {
    vi.useFakeTimers();
    const request = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal!.addEventListener(
            "abort",
            () => reject(new Error("Aborted")),
            { once: true }
          );
        })
    );
    vi.stubGlobal("fetch", request);
    const pending = (await actualNotify())(payload);
    await vi.advanceTimersByTimeAsync(10000);
    expect(await pending).toBe(false);
    expect(request.mock.calls[0][1].signal!.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("preserves payload validation and configuration errors without attempting transport", async () => {
    const request = vi.fn();
    vi.stubGlobal("fetch", request);
    const send = await actualNotify();
    await expect(send({ title: "", content: "message" })).rejects.toThrow(
      "Notification title is required"
    );
    await expect(
      send({ title: "x".repeat(1201), content: "message" })
    ).rejects.toThrow("at most 1200");
    await expect(
      send({ title: "title", content: "x".repeat(20001) })
    ).rejects.toThrow("at most 20000");
    vi.stubEnv("MANUS_API_KEY", "");
    await expect(send(payload)).rejects.toThrow("API key is not configured");
    expect(request).not.toHaveBeenCalled();
  });
});
