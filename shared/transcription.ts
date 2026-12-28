export const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
export const MAX_RECORDING_SECONDS = 300;

export type TranscriptionResult = {
  text: string;
  language: string;
  duration: number;
  segments: { id: number; start: number; end: number; text: string }[];
  words: { word: string; start: number; end: number }[];
};

const AUDIO_MIME_TYPES: Record<string, readonly string[]> = {
  webm: ["audio/webm", "video/webm"],
  mp3: ["audio/mpeg", "audio/mp3", "audio/x-mp3", "audio/x-mpeg"],
  wav: ["audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave"],
  ogg: ["audio/ogg", "application/ogg"],
  m4a: ["audio/mp4", "audio/m4a", "audio/x-m4a"],
  mp4: ["audio/mp4", "video/mp4"],
};

/** Browser File.type can be empty; the backend then infers it from the name. */
export function validateAudioFile(file: {
  name: string;
  size: number;
  type: string;
}): string | null {
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return "Choose a nonempty audio file.";
  }
  if (file.size > MAX_AUDIO_BYTES) {
    return "Audio exceeds the 25 MiB upload limit. Choose a smaller file.";
  }
  if (
    !file.name.trim() ||
    file.name.length > 255 ||
    /[\u0000-\u001f\u007f/\\]/.test(file.name)
  ) {
    return "Choose an audio file with a valid filename, not a path or URL.";
  }

  const dot = file.name.lastIndexOf(".");
  const extension = file.name.slice(dot + 1).toLowerCase();
  const allowedTypes = Object.prototype.hasOwnProperty.call(
    AUDIO_MIME_TYPES,
    extension
  )
    ? AUDIO_MIME_TYPES[extension]
    : undefined;
  if (dot <= 0 || !file.name.slice(0, dot).trim() || !allowedTypes) {
    return "Supported audio files are WebM, MP3, WAV, OGG, M4A and MP4.";
  }

  const mime = file.type.split(";", 1)[0].trim().toLowerCase();
  if (mime && !allowedTypes.includes(mime)) {
    return "The audio file type does not match its filename. Choose a supported audio file.";
  }
  return null;
}

/** Elapsed time, rounded down; hour-long uploads retain an unambiguous label. */
export function formatTimestamp(seconds: number): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remainder = total % 60;
  const tail = `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  return hours > 0 ? `${hours}:${tail}` : tail;
}
