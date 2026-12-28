import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  FileAudio,
  FileText,
  LoaderCircle,
  Mic,
  ShieldCheck,
  Square,
  Upload,
  X,
} from "lucide-react";
import {
  formatTimestamp,
  validateAudioFile,
  type TranscriptionResult,
} from "@shared/transcription";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import "./transcribe.css";

export default function Transcribe() {
  const [file, setFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [result, setResult] = useState<TranscriptionResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [copied, setCopied] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const transcript = useRef<HTMLTextAreaElement>(null);
  const request = useRef<AbortController | null>(null);
  const recorder = useAudioRecorder(selectFile);
  const recording = recorder.state !== "idle";

  useEffect(() => {
    if (!file) {
      setAudioUrl("");
      return;
    }
    const url = URL.createObjectURL(file);
    setAudioUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => () => request.current?.abort(), []);

  function selectFile(next: File) {
    const problem = validateAudioFile(next);
    setError(problem || "");
    if (problem) return;
    recorder.clearError();
    setFile(next);
    setResult(null);
    setFeedback("");
    setCopied(false);
  }

  function clear() {
    setFile(null);
    setResult(null);
    setError("");
    setFeedback("");
    setCopied(false);
    if (input.current) input.current.value = "";
  }

  async function transcribe() {
    if (!file || busy || recording) return;
    setBusy(true);
    setError("");
    setFeedback("");
    setResult(null);
    setCopied(false);
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await fetch("/api/transcribe", {
        method: "POST",
        headers: {
          "Content-Type": file.type || "application/octet-stream",
          "X-Audio-Filename": encodeURIComponent(file.name),
        },
        body: file,
        signal: controller.signal,
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          typeof payload?.error === "string"
            ? payload.error
            : typeof payload?.error?.message === "string"
              ? payload.error.message
              : "Transcription could not be completed. Please try again later.";
        throw new Error(message);
      }
      if (typeof payload?.text !== "string")
        throw new Error(
          "The speech service returned an unreadable transcript. Please try again later."
        );
      setResult(payload);
      setFeedback(
        payload.text.trim()
          ? "Your transcript is ready. Review the text before using it."
          : "No speech was detected. Try a clearer recording with spoken audio."
      );
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(
          cause instanceof Error
            ? cause.message
            : "Connection lost. Please check your internet connection and try again."
        );
    } finally {
      if (!controller.signal.aborted) setBusy(false);
      request.current = null;
    }
  }

  async function copy() {
    if (!result?.text) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setCopied(true);
      setFeedback("Transcript copied to your clipboard.");
    } catch {
      transcript.current?.focus();
      transcript.current?.select();
      setFeedback(
        "The browser blocked clipboard access. The transcript is selected; use your device’s Copy command."
      );
    }
  }

  function download() {
    if (!result?.text) return;
    const url = URL.createObjectURL(
      new Blob([result.text + "\n"], { type: "text/plain;charset=utf-8" })
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${file?.name.replace(/\.[^.]+$/, "") || "recording"}-transcript.txt`;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setFeedback("Transcript download started.");
  }

  return (
    <div className="transcribe-page">
      <a className="skip-link" href="#transcribe-main">
        Skip to speech to text
      </a>
      <header className="transcribe-header">
        <div className="page-width">
          <a className="wordmark" href="/" aria-label="Creative Portfolio home">
            <span className="wordmark-symbol" aria-hidden="true">
              ✳
            </span>
            <span>
              CREATIVE<span className="wordmark-bottom">PORTFOLIO</span>
            </span>
          </a>
          <a className="transcribe-back" href="/">
            <ArrowLeft size={16} /> Back to portfolio
          </a>
        </div>
      </header>
      <main id="transcribe-main" className="page-width">
        <section
          className="transcribe-intro"
          aria-labelledby="transcribe-heading"
        >
          <span className="eyebrow">THE CREATIVE TOOLKIT / SPEECH TO TEXT</span>
          <div className="transcribe-intro-row">
            <h1 id="transcribe-heading">
              Your voice.
              <br />
              <em>In words.</em>
            </h1>
            <div className="transcribe-intro-copy">
              <p>
                Capture an idea, a conversation, or a creative brief. Record or
                upload your audio, and turn it into text you can take anywhere.
              </p>
              <span className="transcribe-model">
                POWERED BY <strong>scribe_v2</strong>
                <span /> AUTO LANGUAGE DETECTION
              </span>
            </div>
          </div>
        </section>
        <div className="transcribe-workspace">
          <section
            className="transcribe-input-panel"
            aria-labelledby="audio-heading"
          >
            <div className="transcribe-panel-heading">
              <span className="eyebrow">01 / YOUR AUDIO</span>
              <FileAudio size={20} />
            </div>
            <h2 id="audio-heading">Start with sound.</h2>
            <p className="transcribe-description">
              Record here or choose a file from your device.
            </p>
            <div
              className={`transcribe-recorder ${recorder.state === "recording" ? "is-recording" : ""}`}
            >
              <span className="transcribe-mic" aria-hidden="true">
                <Mic size={27} />
              </span>
              <p className="transcribe-recorder-label">
                {recorder.state === "requesting"
                  ? "Waiting for microphone permission…"
                  : recorder.state === "stopping"
                    ? "Preparing your recording…"
                    : recorder.state === "recording"
                      ? "Recording your audio"
                      : "Let your ideas speak."}
              </p>
              <span
                className="transcribe-time"
                aria-label={`${recorder.seconds} seconds recorded`}
              >
                {formatTimestamp(recorder.seconds)}
              </span>
              {recording ? (
                <button
                  className="transcribe-button transcribe-stop"
                  onClick={recorder.stop}
                  disabled={recorder.state !== "recording"}
                >
                  <Square size={14} fill="currentColor" /> Stop recording
                </button>
              ) : (
                <button
                  className="transcribe-button"
                  disabled={busy}
                  onClick={recorder.start}
                >
                  <Mic size={16} />{" "}
                  {file ? "Record new audio" : "Start recording"}
                </button>
              )}
              <span className="transcribe-small">
                Microphone permission required · Up to 5 minutes
              </span>
            </div>
            <div className="transcribe-divider">
              <span /> OR UPLOAD A FILE <span />
            </div>
            <input
              ref={input}
              id="audio-file"
              className="sr-only"
              tabIndex={-1}
              type="file"
              accept=".webm,.mp3,.wav,.ogg,.m4a,.mp4,audio/*,video/mp4"
              disabled={busy || recording}
              onChange={event => {
                const next = event.target.files?.[0];
                if (next) selectFile(next);
                event.target.value = "";
              }}
            />
            <button
              className="transcribe-upload"
              disabled={busy || recording}
              onClick={() => input.current?.click()}
            >
              <Upload size={21} />
              <strong>Choose an audio file</strong>
              <span>WEBM, MP3, WAV, OGG, M4A or MP4 · Max 25 MiB</span>
            </button>
            {file && (
              <div className="transcribe-selected">
                <div>
                  <FileAudio size={18} />
                  <span>
                    <strong>{file.name}</strong>
                    <small>
                      {(file.size / 1024 / 1024).toFixed(2)} MiB · Ready to
                      review
                    </small>
                  </span>
                  <button
                    onClick={clear}
                    disabled={busy || recording}
                    aria-label="Remove audio"
                  >
                    <X size={18} />
                  </button>
                </div>
                {audioUrl && (
                  <audio
                    controls
                    src={audioUrl}
                    preload="metadata"
                    aria-label="Preview your audio"
                  />
                )}
              </div>
            )}
            <button
              className="transcribe-button transcribe-submit"
              onClick={transcribe}
              disabled={!file || busy || recording}
            >
              {busy ? (
                <>
                  <LoaderCircle size={18} className="transcribe-spinner" />{" "}
                  Transcribing audio…
                </>
              ) : (
                <>
                  Transcribe audio <ArrowRight size={18} />
                </>
              )}
            </button>
            <p className="transcribe-small transcribe-submit-note">
              {busy
                ? "Larger recordings may take a little longer. Keep this page open."
                : "Audio is only sent when you select Transcribe audio."}
            </p>
            {(error || recorder.error) && (
              <p className="transcribe-error" role="alert">
                {error || recorder.error}
              </p>
            )}
            {recorder.notice && (
              <p className="transcribe-small" role="status">
                {recorder.notice}
              </p>
            )}
          </section>
          <section
            className="transcribe-output-panel"
            aria-labelledby="transcript-heading"
            aria-busy={busy}
          >
            <div className="transcribe-panel-heading">
              <span className="eyebrow">02 / YOUR TRANSCRIPT</span>
              <FileText size={20} />
            </div>
            <h2 id="transcript-heading">Words, ready to use.</h2>
            <p className="transcribe-description">
              Review your transcript, then copy or download it.
            </p>
            {result ? (
              <>
                <div className="transcribe-result-meta">
                  <span>
                    {result.language
                      ? `Language: ${result.language.toUpperCase()}`
                      : "Language detected"}
                  </span>
                  <span>{formatTimestamp(result.duration)} AUDIO</span>
                </div>
                <label className="sr-only" htmlFor="transcript-text">
                  Your transcript
                </label>
                <textarea
                  id="transcript-text"
                  ref={transcript}
                  className="transcribe-text"
                  value={result.text}
                  readOnly
                  placeholder="No speech was detected in this audio."
                />
                <div className="transcribe-actions">
                  <button
                    className="transcribe-button"
                    onClick={copy}
                    disabled={!result.text.trim()}
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {copied ? "Copied" : "Copy transcript"}
                  </button>
                  <button
                    className="transcribe-button transcribe-button-outline"
                    onClick={download}
                    disabled={!result.text.trim()}
                  >
                    <Download size={16} /> Download TXT
                  </button>
                </div>
                {!!result.segments?.length && (
                  <details className="transcribe-segments">
                    <summary>View timestamped segments</summary>
                    <ol>
                      {result.segments.map(segment => (
                        <li key={segment.id}>
                          <span>{formatTimestamp(segment.start)}</span>
                          <p>{segment.text}</p>
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
              </>
            ) : (
              <div className="transcribe-empty">
                <span aria-hidden="true">
                  {busy ? (
                    <LoaderCircle size={31} className="transcribe-spinner" />
                  ) : (
                    <FileText size={31} />
                  )}
                </span>
                <h3>
                  {busy ? "Listening to your audio…" : "A blank page. For now."}
                </h3>
                <p>
                  {busy
                    ? "Your recording is being processed with scribe_v2. Your words will appear here."
                    : "Your words will appear here after you record or upload an audio file and select Transcribe audio."}
                </p>
              </div>
            )}
            <p className="transcribe-feedback" role="status" aria-live="polite">
              {feedback || (busy ? "Transcription in progress." : "")}
            </p>
          </section>
        </div>
        <aside className="transcribe-privacy">
          <ShieldCheck size={22} />
          <div>
            <h3>Your audio, handled with care.</h3>
            <p>
              This app does not save or publish your audio or transcript. When
              you transcribe, your audio is sent to the speech service for
              processing. Only upload audio you have permission to share, and
              review the transcript for accuracy. Download your text before
              leaving this page.
            </p>
          </div>
        </aside>
      </main>
      <footer className="transcribe-footer page-width">
        <span>CREATIVE PORTFOLIO / THE CREATIVE TOOLKIT</span>
        <a href="/#contact">
          Have a project in mind? <ArrowRight size={15} />
        </a>
      </footer>
    </div>
  );
}
