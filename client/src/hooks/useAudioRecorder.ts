import { useEffect, useRef, useState } from "react";
import { MAX_AUDIO_BYTES, MAX_RECORDING_SECONDS } from "@shared/transcription";

export function useAudioRecorder(onReady: (file: File) => void) {
  const [state, setState] = useState<
    "idle" | "requesting" | "recording" | "stopping"
  >("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const alive = useRef(true);
  const ready = useRef(onReady);
  ready.current = onReady;

  function release() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    stream.current?.getTracks().forEach(track => track.stop());
    stream.current = null;
  }

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (recorder.current?.state === "recording") recorder.current.stop();
      release();
    };
  }, []);

  function stop() {
    if (recorder.current?.state === "recording") {
      setState("stopping");
      recorder.current.stop();
      if (timer.current) clearInterval(timer.current);
    }
  }

  async function start() {
    if (state !== "idle") return;
    setError("");
    setNotice("");
    if (
      !window.isSecureContext ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError(
        "Recording is not available in this browser. Open this page in Safari or Chrome over HTTPS, or upload an audio file instead."
      );
      return;
    }
    setState("requesting");
    try {
      const microphone = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      if (!alive.current) {
        microphone.getTracks().forEach(track => track.stop());
        return;
      }
      stream.current = microphone;
      const mimeType = [
        "audio/webm;codecs=opus",
        "audio/mp4",
        "audio/ogg;codecs=opus",
      ].find(type => MediaRecorder.isTypeSupported(type));
      const active = new MediaRecorder(
        microphone,
        mimeType ? { mimeType } : undefined
      );
      recorder.current = active;
      const chunks: Blob[] = [];
      let bytes = 0;
      let failed = false;
      const started = Date.now();
      active.ondataavailable = event => {
        if (!event.data.size) return;
        chunks.push(event.data);
        bytes += event.data.size;
        if (bytes > MAX_AUDIO_BYTES && active.state === "recording") {
          failed = true;
          setError(
            "This recording reached the 25 MiB limit. Please record a shorter clip."
          );
          stop();
        }
      };
      active.onerror = () => {
        failed = true;
        if (alive.current)
          setError(
            "The microphone recording was interrupted. Please try again or upload a file."
          );
        if (active.state === "recording") active.stop();
        release();
        if (alive.current) setState("idle");
      };
      active.onstop = () => {
        release();
        recorder.current = null;
        if (!alive.current) return;
        setState("idle");
        const type = active.mimeType || mimeType || "audio/webm";
        const extension = type.includes("mp4")
          ? "m4a"
          : type.includes("ogg")
            ? "ogg"
            : "webm";
        const file = new File(
          chunks,
          `recording-${new Date().toISOString().replace(/[:.]/g, "-")}.${extension}`,
          { type }
        );
        if (failed || file.size > MAX_AUDIO_BYTES) return;
        if (!file.size) {
          setError(
            "No audio was captured. Check your microphone and record again."
          );
          return;
        }
        ready.current(file);
      };
      active.start(1000);
      setSeconds(0);
      setState("recording");
      timer.current = setInterval(() => {
        if (!alive.current) return;
        const elapsed = Math.floor((Date.now() - started) / 1000);
        setSeconds(Math.min(elapsed, MAX_RECORDING_SECONDS));
        if (elapsed >= MAX_RECORDING_SECONDS) {
          setNotice(
            "The five-minute recording limit was reached. Your audio is ready to review."
          );
          stop();
        }
      }, 250);
    } catch (cause) {
      release();
      if (!alive.current) return;
      setState("idle");
      const name = cause instanceof Error ? cause.name : "";
      setError(
        name === "NotAllowedError"
          ? "Microphone access was denied. Allow microphone access in your browser settings, or upload an audio file instead."
          : name === "NotFoundError"
            ? "No microphone was found. Connect a microphone or upload an audio file."
            : "Could not start the microphone. Check that it is not in use by another app, or upload a file instead."
      );
    }
  }

  return {
    state,
    seconds,
    error,
    notice,
    start,
    stop,
    clearError: () => setError(""),
  };
}
