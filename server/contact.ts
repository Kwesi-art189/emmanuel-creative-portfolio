import { createHmac, randomBytes } from "node:crypto";
import express, { type ErrorRequestHandler, type Express } from "express";
import { contactSchema } from "../shared/contact";
import { notifyOwner } from "./_core/notification";

const WINDOW_MS = 10 * 60 * 1000;
const EMAIL_LIMIT = 3;
const GLOBAL_LIMIT = 50;

/** Register before the application's broad JSON parser and static fallback. */
export function registerContactRoutes(app: Express): void {
  const router = express.Router();
  const hashSecret = randomBytes(32);
  // Only salted email hashes and timestamps are retained, never contact details.
  // Every stored entry corresponds to a global attempt, so the map is bounded
  // by GLOBAL_LIMIT and each email's timestamp list by EMAIL_LIMIT.
  const emailAttempts = new Map<string, number[]>();
  let globalAttempts: number[] = [];

  const reserveAttempt = (email: string): number | null => {
    const now = Date.now();
    const cutoff = now - WINDOW_MS;
    globalAttempts = globalAttempts.filter(time => time > cutoff);
    for (const [key, times] of emailAttempts) {
      const active = times.filter(time => time > cutoff);
      if (active.length) emailAttempts.set(key, active);
      else emailAttempts.delete(key);
    }

    const key = createHmac("sha256", hashSecret)
      .update(email.toLowerCase())
      .digest("hex");
    const attempts = emailAttempts.get(key) ?? [];
    const blockedUntil = Math.max(
      attempts.length >= EMAIL_LIMIT ? attempts[0] + WINDOW_MS : 0,
      globalAttempts.length >= GLOBAL_LIMIT ? globalAttempts[0] + WINDOW_MS : 0
    );
    if (blockedUntil > now) {
      return Math.max(1, Math.ceil((blockedUntil - now) / 1000));
    }

    // Count attempts before awaiting the provider, including provider failures.
    attempts.push(now);
    emailAttempts.set(key, attempts);
    globalAttempts.push(now);
    return null;
  };

  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  router.post("/", express.json({ limit: "12kb" }), (req, res, next) => {
    // Express 4 does not automatically catch rejected async route handlers.
    void (async () => {
      const parsed = contactSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          ok: false,
          message:
            "Please provide a valid name, email, project type, and message.",
        });
        return;
      }

      const contact = parsed.data;
      if (contact.website !== "") {
        res.status(400).json({
          ok: false,
          message: "This contact submission could not be accepted.",
        });
        return;
      }

      const retryAfter = reserveAttempt(contact.email);
      if (retryAfter !== null) {
        res.set("Retry-After", String(retryAfter)).status(429).json({
          ok: false,
          message: "Too many contact attempts. Please try again later.",
        });
        return;
      }

      // The email is a reply contact detail for the owner, not a recipient.
      const accepted = await notifyOwner({
        title: "New portfolio contact",
        content: [
          `Name: ${contact.name}`,
          `Email: ${contact.email}`,
          `Project type: ${contact.projectType || "Not specified"}`,
          "",
          "Message:",
          contact.message,
        ].join("\n"),
      });

      if (accepted !== true) {
        res.status(503).json({
          ok: false,
          message: "Contact service is unavailable. Please try again later.",
        });
        return;
      }
      res.json({ ok: true });
    })().catch(next);
  });

  // In particular, GET must not fall through to static-export index HTML.
  router.all("/", (_req, res) => {
    res.set("Allow", "POST").status(405).json({
      ok: false,
      message: "Use POST to submit the contact form.",
    });
  });

  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) {
      next(error);
      return;
    }
    const type =
      typeof error === "object" && error !== null && "type" in error
        ? error.type
        : undefined;
    if (type === "entity.too.large") {
      res.status(413).json({
        ok: false,
        message: "Contact request is too large. The limit is 12 KB.",
      });
      return;
    }
    if (
      type === "entity.parse.failed" ||
      type === "encoding.unsupported" ||
      type === "charset.unsupported" ||
      type === "request.aborted" ||
      type === "request.size.invalid"
    ) {
      res.status(400).json({
        ok: false,
        message: "Please send a valid JSON contact request.",
      });
      return;
    }
    // Do not expose provider errors, stacks, or personal submission contents.
    res.status(503).json({
      ok: false,
      message: "Contact service is unavailable. Please try again later.",
    });
  };
  router.use(handleError);
  app.use("/api/contact", router);
}
