import { useState, type FormEvent } from "react";
import { ArrowUpRight, Check, LoaderCircle } from "lucide-react";
import {
  contactProjectTypes,
  contactSchema,
  type ContactInput,
} from "@shared/contact";

const emptyForm: ContactInput = {
  name: "",
  email: "",
  projectType: "",
  message: "",
  website: "",
};
type FieldErrors = Partial<Record<keyof ContactInput, string>>;

export default function ContactForm() {
  const [values, setValues] = useState<ContactInput>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<
    "idle" | "sending" | "success" | "error"
  >("idle");
  const [feedback, setFeedback] = useState("");

  function update(field: keyof ContactInput, value: string) {
    setValues(previous => ({ ...previous, [field]: value }));
    setErrors(previous => ({ ...previous, [field]: undefined }));
    if (status === "error") {
      setStatus("idle");
      setFeedback("");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof ContactInput;
        if (!nextErrors[field]) nextErrors[field] = issue.message;
      }
      setErrors(nextErrors);
      const first = parsed.error.issues[0]?.path[0];
      if (first) document.getElementById(`contact-${String(first)}`)?.focus();
      return;
    }
    setErrors({});
    setStatus("sending");
    setFeedback("");
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
        signal: controller.signal,
      });
      if (!response.headers.get("content-type")?.includes("application/json")) {
        throw new Error(
          "Message sending requires the live portfolio server. Please use the hosted website."
        );
      }
      const result = (await response.json()) as {
        ok?: boolean;
        message?: string;
      };
      if (!response.ok || result.ok !== true)
        throw new Error(
          result.message ||
            "Your message couldn’t be sent. Please try again shortly."
        );
      setStatus("success");
      setValues(emptyForm);
    } catch (error) {
      setStatus("error");
      setFeedback(
        error instanceof Error && error.name !== "AbortError"
          ? error.message
          : "The connection timed out. Please try again shortly."
      );
    } finally {
      window.clearTimeout(timeout);
    }
  }

  return (
    <section
      className="contact-section"
      id="contact"
      aria-labelledby="contact-heading"
    >
      <div className="contact-inner page-width">
        <div className="contact-copy">
          <span className="eyebrow">04 / LET’S CONNECT</span>
          <h2 id="contact-heading">
            Have an idea?
            <br />
            <em>
              Let’s make
              <br />
              it matter.
            </em>
          </h2>
          <p>
            A new identity, a print project, or something made for the
            screen—tell me what you have in mind.
          </p>
          <div className="contact-small-note">
            <span className="tiny-line" /> EVERY PROJECT STARTS WITH A
            CONVERSATION.
          </div>
        </div>
        <div className="contact-form-panel">
          {status === "success" ? (
            <div className="contact-success" role="status" aria-live="polite">
              <span className="contact-success-icon" aria-hidden="true">
                <Check size={28} />
              </span>
              <h3>Message sent.</h3>
              <p>
                Thank you for reaching out. Your email is included with your
                message so I can reply to your enquiry.
              </p>
              <button
                className="outline-button"
                onClick={() => {
                  setStatus("idle");
                  setFeedback("");
                }}
              >
                Send another message <ArrowUpRight size={17} />
              </button>
            </div>
          ) : (
            <form
              className="contact-form"
              onSubmit={submit}
              noValidate
              aria-describedby="contact-privacy"
            >
              <div className="contact-field-row">
                <div className="contact-field">
                  <label htmlFor="contact-name">
                    Your name <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your full name"
                    required
                    maxLength={100}
                    value={values.name}
                    onChange={event => update("name", event.target.value)}
                    disabled={status === "sending"}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={
                      errors.name ? "contact-name-error" : undefined
                    }
                  />
                  {errors.name && (
                    <p className="field-error" id="contact-name-error">
                      {errors.name}
                    </p>
                  )}
                </div>
                <div className="contact-field">
                  <label htmlFor="contact-email">
                    Email address <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    placeholder="you@example.com"
                    required
                    maxLength={254}
                    value={values.email}
                    onChange={event => update("email", event.target.value)}
                    disabled={status === "sending"}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={
                      errors.email ? "contact-email-error" : undefined
                    }
                  />
                  {errors.email && (
                    <p className="field-error" id="contact-email-error">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>
              <div className="contact-field">
                <label htmlFor="contact-projectType">
                  Project focus{" "}
                  <span className="optional-label">(optional)</span>
                </label>
                <select
                  id="contact-projectType"
                  name="projectType"
                  value={values.projectType}
                  onChange={event => update("projectType", event.target.value)}
                  disabled={status === "sending"}
                >
                  <option value="">Select a creative category</option>
                  {contactProjectTypes.map(type => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
              <div className="contact-field">
                <label htmlFor="contact-message">
                  Tell me about your project <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  placeholder="What are you creating? Share a little about your idea…"
                  required
                  minLength={10}
                  maxLength={3000}
                  value={values.message}
                  onChange={event => update("message", event.target.value)}
                  disabled={status === "sending"}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={
                    errors.message
                      ? "contact-message-error contact-message-hint"
                      : "contact-message-hint"
                  }
                />
                <div className="message-hint" id="contact-message-hint">
                  <span>A little detail helps. At least 10 characters.</span>
                  <span>{values.message.length} / 3000</span>
                </div>
                {errors.message && (
                  <p className="field-error" id="contact-message-error">
                    {errors.message}
                  </p>
                )}
              </div>
              <div className="contact-honeypot" aria-hidden="true">
                <label htmlFor="contact-website">Leave this field empty</label>
                <input
                  id="contact-website"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={values.website}
                  onChange={event => update("website", event.target.value)}
                />
              </div>
              <p className="contact-privacy" id="contact-privacy">
                Your details are sent privately to the portfolio owner to
                respond to your enquiry. Fields marked * are required.
              </p>
              {status === "error" && (
                <p className="contact-feedback" role="alert">
                  {feedback}
                </p>
              )}
              <button
                className="contact-submit"
                type="submit"
                disabled={status === "sending"}
              >
                {status === "sending" ? (
                  <>
                    Sending message{" "}
                    <LoaderCircle size={18} className="loading-spinner" />
                  </>
                ) : (
                  <>
                    Send message <ArrowUpRight size={18} />
                  </>
                )}
              </button>
              <span className="sr-only" aria-live="polite">
                {status === "sending" ? "Your message is being sent." : ""}
              </span>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
