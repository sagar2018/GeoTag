# Copilot Instructions for GeoTag Editor

## Project Overview
- **GeoTag Editor** is a client-side web app for adding/editing geolocation (EXIF) data in images. All processing is local—no server or backend.
- Main files: [index.html](../../index.html), [script.js](../../script.js), [styles.css](../../styles.css).

## Architecture & Data Flow
- **Single-page app**: All logic is in [script.js](../../script.js), UI in [index.html](../../index.html), and styles in [styles.css](../../styles.css).
- **Image workflow**:
  1. User uploads images (JPG, PNG, WebP, HEIC). HEIC is auto-converted to JPEG.
  2. EXIF data is read using EXIF.js. If missing, defaults are set.
  3. User edits geolocation/metadata via form and map (Google Maps embed, not Leaflet).
  4. EXIF data is written using piexifjs. Processed images can be downloaded individually or in bulk.
- **No persistent storage**: All state is in-memory (the `images` array in [script.js](../../script.js)).

## Key Patterns & Conventions
- **Image objects**: Each image is an object with `file`, `dataUrl`, `exif`, `gps`, `metadata`, and `processed` flags.
- **Default values**: If EXIF GPS is missing, default coordinates (CSPIT, India) are used.
- **HEIC support**: Uses heic2any for conversion. If conversion fails, user is alerted.
- **Map integration**: Uses a Google Maps iframe, not Leaflet, for location preview. Coordinates update the map and vice versa.
- **EXIF writing**: Only after user clicks "Write EXIF Tags". Download is disabled until this step.
- **Bulk actions**: "Download All" only downloads images with written EXIF data.

## Developer Workflow
- **No build step**: Open [index.html](../../index.html) directly in a browser.
- **Optional local server**: For CORS, use `python -m http.server 8000` or `npx serve`.
- **No tests or CI**: Manual testing only.
- **Debugging**: Use browser dev tools. All errors are surfaced via `alert()` or console.

## External Dependencies
- [EXIF.js](https://github.com/exif-js/exif-js) (read EXIF)
- [piexifjs](https://github.com/hMatoba/piexifjs) (write EXIF)
- [heic2any](https://github.com/alexcorvi/heic2any) (HEIC conversion)
- [Google Maps](https://maps.google.com/) (iframe embed)

## Project-Specific Notes
- **All processing is local**: Never add server calls or cloud storage.
- **UI/UX**: Keep the interface simple, responsive, and mobile-friendly.
- **Image privacy**: Do not introduce analytics or tracking.
- **File structure**: Keep all logic in the three main files unless adding a major feature.

## Examples
- See [script.js](../../script.js) for the main image processing and EXIF logic.
- [index.html](../../index.html) shows how UI elements are wired to JS.

---
For questions about project conventions, see [README.md](../../README.md).
