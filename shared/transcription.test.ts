import { describe, expect, it } from "vitest";
import {
  MAX_AUDIO_BYTES,
  MAX_RECORDING_SECONDS,
  formatTimestamp,
  validateAudioFile,
  type TranscriptionResult,
} from "./transcription";

const valid = { name: "speech.wav", size: 100, type: "audio/wav" };

const supported: [string, string][] = [
  ["webm", "audio/webm"],
  ["webm", "video/webm"],
  ["mp3", "audio/mpeg"],
  ["mp3", "audio/mp3"],
  ["mp3", "audio/x-mp3"],
  ["mp3", "audio/x-mpeg"],
  ["wav", "audio/wav"],
  ["wav", "audio/x-wav"],
  ["wav", "audio/wave"],
  ["wav", "audio/vnd.wave"],
  ["ogg", "audio/ogg"],
  ["ogg", "application/ogg"],
  ["m4a", "audio/mp4"],
  ["m4a", "audio/m4a"],
  ["m4a", "audio/x-m4a"],
  ["mp4", "audio/mp4"],
  ["mp4", "video/mp4"],
];

describe("shared transcription upload validation", () => {
  it("exports the application limits and the complete response type", () => {
    expect(MAX_AUDIO_BYTES).toBe(26_214_400);
    expect(MAX_RECORDING_SECONDS).toBe(300);
    const result: TranscriptionResult = {
      text: "Hello.",
      language: "en",
      duration: 1,
      segments: [{ id: 0, start: 0, end: 1, text: "Hello." }],
      words: [{ word: "Hello.", start: 0, end: 1 }],
    };
    expect(result.words[0].word).toBe("Hello.");
  });

  it.each(supported)(
    "accepts %s paired with %s, including case and codec parameters",
    (extension, type) => {
      expect(
        validateAudioFile({
          ...valid,
          name: `My voice.${extension.toUpperCase()}`,
          type,
        })
      ).toBeNull();
      expect(
        validateAudioFile({
          ...valid,
          name: `voice.${extension}`,
          type: `${type.toUpperCase()}; codecs=opus`,
        })
      ).toBeNull();
    }
  );

  it.each(["webm", "mp3", "wav", "ogg", "m4a", "mp4"])(
    "accepts an empty browser MIME for %s",
    extension => {
      expect(
        validateAudioFile({
          ...valid,
          name: `recording.${extension}`,
          type: "",
        })
      ).toBeNull();
    }
  );

  it("accepts exactly 25 MiB and rejects one extra byte", () => {
    expect(validateAudioFile({ ...valid, size: MAX_AUDIO_BYTES })).toBeNull();
    expect(
      validateAudioFile({ ...valid, size: MAX_AUDIO_BYTES + 1 })
    ).toContain("25 MiB");
  });

  it.each([0, -1, NaN, Infinity, -Infinity])(
    "rejects empty or invalid size %s",
    size => {
      expect(validateAudioFile({ ...valid, size })).toContain("nonempty");
    }
  );

  it.each([
    ["voice.wav", "audio/mpeg"],
    ["voice.mp3", "audio/wav"],
    ["voice.ogg", "audio/webm"],
    ["voice.webm", "video/mp4"],
    ["voice.m4a", "text/plain"],
    ["voice.mp4", "application/json"],
    ["voice.wav", "application/octet-stream"],
  ])("rejects extension/MIME mismatch %s / %s", (name, type) => {
    expect(validateAudioFile({ ...valid, name, type })).toContain(
      "does not match"
    );
  });

  it.each([
    "",
    " ",
    ".mp3",
    "voice",
    "voice.flac",
    "voice.wav.exe",
    "voice.wav ",
    "../voice.wav",
    "C:\\voice.wav",
    "https://example.com/voice.wav",
    "voice\u0000.wav",
    "voice\n.wav",
    "voice\u007f.wav",
    `${"a".repeat(252)}.wav`,
    "voice.toString",
  ])("rejects unsupported or unsafe filename %j", name => {
    expect(validateAudioFile({ ...valid, name, type: "" })).toEqual(
      expect.any(String)
    );
  });
});

describe("formatTimestamp", () => {
  it.each([
    [0, "00:00"],
    [1.99, "00:01"],
    [59.999, "00:59"],
    [60, "01:00"],
    [300, "05:00"],
    [3599, "59:59"],
    [3600, "1:00:00"],
    [3661.9, "1:01:01"],
    [36_000, "10:00:00"],
    [-1, "00:00"],
    [NaN, "00:00"],
    [Infinity, "00:00"],
  ])("formats %s seconds as %s", (seconds, label) => {
    expect(formatTimestamp(seconds)).toBe(label);
  });
});
