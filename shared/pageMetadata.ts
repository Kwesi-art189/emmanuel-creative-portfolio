const title = "Speech to Text — Emmanuel Creative Portfolio";
const description =
  "Record or upload audio and turn it into a transcript with scribe_v2. Preview your audio, then copy or download your words as a text file.";

export function applyPageMetadata(html: string, path: string): string {
  if (path !== "/transcribe") return html;
  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(
      /(<meta\s+name="description"\s+content=")[^"]*("\s*\/>)/,
      `$1${description}$2`
    )
    .replace(
      /(<meta\s+name="keywords"\s+content=")[^"]*("\s*\/>)/,
      "$1speech to text, audio transcription, voice recording, scribe_v2$2"
    )
    .replace(
      /(<meta\s+(?:property="og:title"|name="twitter:title")\s+content=")[^"]*("\s*\/>)/g,
      `$1${title}$2`
    )
    .replace(
      /(<meta\s+(?:property="og:description"|name="twitter:description")\s+content=")[^"]*("\s*\/>)/g,
      `$1${description}$2`
    );
}
