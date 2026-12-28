# Emmanuel Creative Portfolio requirements

## Portfolio
Preserve the approved wine-and-white creative portfolio: all 41 supplied artworks, Branding / Print / Digital Media categories, search and filters, progressive gallery loading, accessible enlarged artwork and PDF viewing, approved freelance designer biography, and working validated contact form delivered through owner notifications. Keep mobile, tablet and desktop navigation accessible. The public canonical repository remains `Kwesi-art189/emmanuel-creative-portfolio`; the proposed move back to Manus was cancelled and must not be retried.

## Speech to text
Add a dedicated, directly accessible `/transcribe` page linked from the portfolio navigation. Visitors can either record through their microphone or choose an existing supported audio file, preview the audio, explicitly submit it, and receive a real transcript generated only with the built-in `scribe_v2` model. Provide transcript copy and plain-text download actions, clear recording/processing states, and useful permission, format, size, network and service errors. Automatic language detection is the default.

Preserve the existing wine-and-white design and typography. The page must work responsively and with keyboard controls. Explain that microphone access requires browser permission and a secure context, and offer file upload when recording is unavailable. Disclose a 25 MiB application upload limit and a five-minute browser recording limit. Never silently substitute another transcription model.

Audio is sent only when the visitor chooses Transcribe. Process uploads through the trusted backend without publishing or persistently storing audio or transcripts in this app. State that audio is processed by the speech service and visitors should obtain permission from speakers and review machine-generated text. Keep server credentials out of client bundles. Bound request sizes, apply basic per-client and global admission/concurrency limits, return no-store responses, and handle owner-account, membership and balance errors without automatic retries.

## Delivery and verification
Keep the existing server/contact and static frontend deployment functional. Synchronize route manifest and initial page HTML. Add persistent tests for meaningful transcription validation, server calls/result/error handling, and client state helpers. Verify a short actual audio transcription against the built-in project service, run affected tests/type checks/build, and save the finished work to canonical main without rewriting history. Existing auto-publication remains enabled; do not claim a publication finished until confirmed.
