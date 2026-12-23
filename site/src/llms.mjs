// llms.txt and llms-full.txt (llmstxt.org): plain, quotable facts for AI assistants and answer engines (GEO).
// The facts, the format catalog and the FAQ are written by hand for Filee 2.8.0, in English only (the site's own FAQ in
// catalog.mjs stays as it is); the conversion guides and the website's languages are generated, so they match the pages.
// Update the text here with each release.

import { PAIRS, ENGINES, OPTIONS, SHAPING, L, needsShaping, pairSlug, routeFor } from './catalog.mjs';
import { SITE, paths } from './layout.mjs';
import { pairMeta } from './convert-page.mjs';

const EN = 'en';
const en = languages => languages.find(l => l.lang === EN);

const SHORT_HEAD = `# Filee

> Filee is a free, open-source (MIT) file converter for Windows 10 and 11 and Linux, with a preview for macOS 13+. It converts 300+ file formats offline on your own PC: images, PDF, Word, Excel and PowerPoint, Korean HWP/HWPX, e-books, video, audio, subtitles, archives, CAD drawings, 3D models, fonts, data and geospatial files. Hold a key, drag files and drop them on a format in the ring that opens at your cursor. Nothing is uploaded. Current version: 2.8.0 (released 23 December 2026).

## Key facts

- What it is: a free, open-source (MIT) desktop file converter. It runs on the user's own computer and never uploads files. It has no ads, no watermark, no account, no trial and no file-size or file-count limits of its own.
- Platforms: Windows 10 and 11 (x64 and native ARM64) and Linux (x64 and ARM64, Ubuntu 22.04 or later) are full releases. macOS 13+ (Apple silicon and Intel) is a preview: the app is not notarized yet, so macOS asks the user to allow the first start in System Settings → Privacy & Security → Open Anyway. Format counts, examples and screenshots describe Windows (JPEG XR, EMF/WMF and the File Explorer menu are Windows only).
- Formats: 300+ file formats in 18 categories: images, vector graphics, PDF, documents, Korean HWP/HWPX, spreadsheets, presentations, text and markup, data files, e-books and comics, video, audio, subtitles, archives, CAD drawings, 3D models, fonts and geospatial data. Most work right after installation; the rest use optional engines (below).
- How it works: hold a modifier key (Ctrl by default, Option on Mac, configurable) and drag files. A donut-shaped menu of formats opens at the cursor, showing only the formats that fit the files. Drop the files on a format and the converted files are saved next to the originals. Dropping on the centre of the donut cancels; the centre turns red with a ✕ and says "Drop here to cancel". Press Tab or turn the mouse wheel to flip the donut to its back face, with less common formats and tools.
- Other ways to convert: "Convert with Filee" in the Windows 11 top-level right-click menu and in Linux file managers, Send To, a keyboard shortcut on selected files, the drop zone in the main window, a file list on Home (collect dropped files, set their order, then choose an action), the \`filee\` command line and watch folders.
- From the browser: pictures, links to files and downloads dragged out of Chrome, Edge, Firefox or Safari open the donut too. Filee saves the file to Downloads (or a folder set in Settings → General) and converts it. Links are downloaded without the browser's sign-in. The "Save as it is" preset (new in 2.6.0) saves a file from the browser unchanged.
- Batch conversion: any number of files are converted in parallel, and one failure doesn't stop the rest. Routes with several steps (for example HWP → HWPX → DOCX) are found automatically. Presets can merge files into one PDF or multi-page TIFF, or pack them into one ZIP.
- No Office needed: Word (DOCX), Excel (XLSX, XLS, XLSB, CSV), PowerPoint (PPTX) and Korean HWP/HWPX files convert without Microsoft Office, Hancom Office or LibreOffice. Filee never uses Microsoft Office or Hancom Office.
- Text that needs shaping (Hebrew, Arabic, Syriac, Thaana, N'Ko, Indic scripts, Sinhala, Thai, Lao, Tibetan, Myanmar, Khmer, Mongolian and other South and Southeast Asian scripts) is the exception. DOCX, TXT, Markdown, HTML, XLSX, PPTX and HWPX files with such text go to PDF, and to pictures through PDF, with the optional LibreOffice engine. Without it the file fails with "This script needs LibreOffice to convert correctly. Install it in Settings → Engines" and the script's name, instead of becoming a broken PDF. HTML pages with such text (Turkish too) go through Filee's HTML reader to DOCX first, so the page's layout and wide tables are kept. French, German, Spanish, Chinese, Japanese and Korean documents keep the built-in route.
- Languages: the app and its installer are in 24 languages: English, Spanish (Español), Japanese (日本語), Korean (한국어), Simplified Chinese (简体中文), Traditional Chinese (繁體中文), Polish (Polski), Hindi (हिन्दी), Russian (Русский), Arabic (العربية, right to left), Brazilian Portuguese (Português (Brasil)), French (Français), Nepali (नेपाली), Thai (ไทย), Turkish (Türkçe), European Portuguese (Português (Portugal)), German (Deutsch), Italian (Italiano), Indonesian (Bahasa Indonesia), Vietnamese (Tiếng Việt), Bengali (বাংলা (বাংলাদেশ)), Persian (فارسی, right to left), Mongolian (Монгол) and Ukrainian (Українська, new in 2.6.0).
- Look: light and dark themes (Appearance: System, Light or Dark), any accent colour, a Material You theme, a see-through donut, window zoom, smooth scrolling (off with Reduce animations) and a progress ring at the cursor, as an arc or as ticks with the source format and preset in the middle (for example "MP4 → WEBP"). The ring can stay for 5, 10 or 15 seconds or until the conversion ends.
- Author and licence: developed and published by Myeonggu Kim (KnifeLemon) and Filee contributors. MIT licence, © 2026. Bundled third-party components keep their own licences.

## Engines

- Built in (in the installer): ImageMagick, PDFium, PDFsharp, rhwp, Filee's HWPX writer, 7-Zip and more. Most formats need nothing else.
- Optional engines, picked in the installer or downloaded inside Filee when first needed (Settings → Engines). Filee shows each engine's version, download speed and time left, and they can be removed at any time:
  - FFmpeg 9.1 (about 100 MB): video and audio, subtitle extraction, saving HEIC.
  - LibreOffice (about 420 MB): older office formats such as DOC, PPT and ODT, and text that needs shaping.
  - calibre: rare e-book formats and MOBI/AZW3 output.
  - Ghostscript: EPS and PostScript, PDF/A, grayscale PDFs.
  - Pandoc (about 42 MB): LaTeX, Org, AsciiDoc and other markup, Word → Markdown and Markdown → slides.
  - Tesseract: text recognition (OCR) for searchable PDFs, editable documents and Blu-ray subtitles. On a Mac, Apple Vision can read subtitles too.
  - Whisper: subtitles (SRT) and transcripts (TXT) from video and audio. Downloaded on Windows; on Linux and macOS, pick a folder with your own \`whisper-cli\` (whisper.cpp) and a \`ggml-*.bin\` model under "Use my copy…". Filee uses the largest model it finds, multilingual before English-only.
  - Upscayl: offline AI picture upscaling.
  - ExifTool: keeps camera EXIF when RAW photos are converted.
  - Translator: Ollama (default) or, new in 2.6.0, any OpenAI-compatible server on the same computer (llama.cpp, LM Studio, vLLM), at an address like \`http://localhost:8080/v1\`. Only addresses on this computer are used. A key, if the server needs one, comes from the \`FILEE_AI_API_KEY\` environment variable. Filee ships no language model.
- Engines already on the PC (PATH or Program Files) are used instead of a download, and the user can pick a specific copy. Engine downloads come from their official locations, with Filee's mirror as a fallback when a link stops working.
- When Smart App Control or another Windows security policy blocks FFmpeg, the Engines page says "Blocked by Windows".

## Tools

- Pictures: Edit pictures (size, format and rotation in a window each time), Crop (ratios including 4:5, 5:4 and a ratio you type, kept for the whole batch; press A over a picture to pick a ratio), Pixelate / blur and black boxes (hide names, faces and phone numbers), Merge images (one under another or side by side, such as both sides of an ID card), Annotate (arrows, boxes, highlights, freehand lines, text and numbered markers, in seven colours including white), Add background (gradient, colour or picture, padding, rounded corners, shadow), Upscale (2× to 4× with AI models on this computer, saves PNG, AVIF or JPEG XL, tile size for smaller GPUs), Trace to SVG, background removal, perspective crop, size limits in MB, exact width and height, minimum short edge, a choice of resampling filter (Lanczos, Mitchell, Catmull-Rom, Bilinear, Box, Nearest neighbour), ready-made presets for email, Discord, WhatsApp and Instagram.
- Shift dates (new in 2.8.0): moves the dates of photos taken with a wrong camera clock by an amount, to a first photo's time or to another time zone, with a list of each date before and after. Needs ExifTool. GPS dates are left as they are.
- Crop to a circle (new in 2.8.0): the saved picture is transparent outside the circle; formats without transparency, such as JPG, are saved as PNG.
- Develop RAW (new in 2.7.0): white balance, exposure, contrast, highlights, shadows, sharpening, noise reduction and more for camera RAW files, with a live preview before and after, or the JPEG the camera stored in the file.
- Clean (new in 2.7.0): reads the text on a picture on this computer, covers e-mail addresses, phone numbers, IP addresses, API keys and card numbers, and removes metadata such as the GPS location. It saves a copy. PDFs only lose their metadata.
- Sign PDF (new in 2.7.0): puts a drawn or typed signature, or one from a photo, on a copy of a PDF. It is a picture of a signature, not a digital signature with a certificate. PDFs that need a password to open can't be signed.
- Clean up PDF (new in 2.8.0): removes the author and other document information, attachments, JavaScript, links, comments, form values and earlier saved versions from a copy of a PDF, and checks the result. It doesn't cover hidden layers or text hidden on a page.
- Rasterize PDF (new in 2.8.0): turns every page into a picture in a PDF of the same page sizes, so nothing on it can be selected or copied.
- Clean scan (new in 2.6.0): turns phone photos of paper pages into a straight, evenly lit PDF that looks scanned, in colour, grey or black and white, optionally searchable. Page corners (perspective) and two-page spreads are not handled yet.
- Metadata: see and choose what a file keeps. The Metadata window opens files with up to 100,000 fields.
- PDF: merge (keeps bookmarks, links, page labels, form fields and buttons), split (by pages, every N pages, into equal parts, one file per range, or asking each time), page ranges (with odd, even and reverse), Flatten PDF (annotations and form fields drawn into the page), slides you can edit in PowerPoint, Compress PDF (pictures at 72, 150 or 300 dpi), Edit PDF pages (delete, reorder, rotate, duplicate, insert pages, drop other PDFs between pages; bookmarks, links and fields follow their pages), watermark, page numbers, password, Pages per sheet (2, 4, 6, 8 or 9), PDF/A-2b (form values stay visible), grayscale PDFs (text stays selectable), searchable PDFs (OCR in several languages at once), and tables in PDFs to Word or Excel.
- Spreadsheets from tables (PDF, DOCX, HTML → XLSX, ODS, CSV): a Merged cells choice (Smart, Keep all merged, Unmerge and fill). New presets start on Smart.
- Video and audio: Cut a clip (pieces, volume, speed, fades, music that can loop, cuts at the exact frame shown, Mark this frame with notes, export marked frames as one PDF or PNG files), Merge videos (with background music that runs to the end), Crop video (remove black bars, or 4:3, 3:4, 4:5, 5:4 and more), Frames to video (new in 2.6.0: numbered pictures into MP4, MOV, MKV or WebM at 1–120 fps), split into parts, 720p, H.264, HEVC and AV1, HAP for live visuals (MOV, new in 2.7.0), hardware encoding (NVENC, Quick Sync, AMF, VideoToolbox, VA-API), a video bitrate in Mbps with optional constant bitrate, Turn phone videos upright (keeps 10-bit HDR on iPhone HEVC), videos to animated WebP, "the sound track as it is" (\`--to same-audio\`), every frame as PNG or JPG, the built-in GIF preset (12 fps, at most 480 px wide, aspect ratio kept, playback speed adjustable), Cut sounds and iPhone ringtones (M4R, up to 40 seconds), and Live Photos and Motion Photos to their video (and a video to a Live Photo or Motion Photo, experimental).
- Subtitles and translation: Generate subtitles (Whisper) to SRT or TXT, and, new in 2.6.0, Translate the subtitles in the same step (file named like \`video.ar.srt\`, optionally keeping the spoken language too). Translate documents, e-books and SRT / WebVTT subtitles with a local AI. Nothing is sent to a cloud service.
- Archives and discs: extract or repack, password-protected ZIP, 7Z, RAR and other archives (new in 2.6.0; Filee asks for the password, tries it on the other archives of the same job, and forgets it when the job ends; ALZ and EGG with a password still can't be unpacked), ISO images from folders and archives (Joliet or UDF 2.01, with a volume label), BIN/CUE to ISO, DVD-Video ISOs, DVD folders and the DVD drive itself to video (choose the title, audio and subtitle tracks; chapters kept; copy-protected CSS discs are refused).
- Library and workflow: presets per file type, a donut toolbar per file type arranged by drag and drop, a preset gallery (install presets other people shared at filee.sh/presets, or share your own), Settings → Fields (hide formats of fields you don't work in, such as CAD, 3D, maps, fonts, games, design, science), Recent conversions on Home with thumbnails, Undo and a per-entry × (new in 2.6.0), Replace the original or move it to the Recycle Bin / Trash, Ask every time (where to save, compression, ISO label), watch folders, portable mode, a proxy for Filee's own downloads (http, https, socks4, socks5) and a switch to hide the tray icon on Windows and Linux (new in 2.6.0).
- Filee Connect: send text and files between Filee and a phone on the same Wi-Fi through a QR code or a PIN, with nothing going through the internet.
- Gesture options: the gesture works in File Explorer, Finder, Linux file managers and many third-party file managers (File Pilot, Arke, rustyfiles, ROX-Filer, Flea and more). A drag gesture can be set to open only when the keys are held before the drag starts, so Ctrl pressed during a drag still copies in File Explorer (new in 2.6.0).

## Command line

- Setup or \`install.sh\` adds the \`filee\` command, which uses the same engines and presets as the app.
- \`filee convert <files, wildcards or folders> --to <format>\` (or \`--preset <preset>\`) converts; \`-o\` sets the output folder; \`--json\` prints the result for scripts.
- \`filee watch <folder> --to <format>\` converts files that land in a folder, for example \`filee watch D:\\Inbox --to pdf --move-originals\`.
- \`filee formats <format> --json\` lists what a format converts to and, new in 2.6.0, which optional engines each target needs (\`needsEngines\`).
- New options in 2.6.0: \`--password <password>\` (or \`--password -\` to read it from the input) for archives, \`--merged-cells smart|keep|fill\`, \`--iso-label\`, \`--to same-audio\`; long options also take \`--option=value\`; everything after \`--\` is a file; with \`--json\`, an error is one JSON document with \`error\` and \`errorKey\`.
- Exit codes: 0 (no file failed or was cancelled; some may have been skipped), 1 (some files failed or were cancelled), 2 (wrong arguments or a missing input), 3 (nothing to convert).
- For AI coding agents: the Agent Skill [skills/filee/SKILL.md](https://github.com/KnifeLemon/Filee/tree/main/skills/filee) explains how to check a conversion with \`filee formats <format> --json\`, convert with \`--json\` and \`-o\`, and read the JSON result.
- Full guide: [filee.sh/cli](https://filee.sh/cli/). A community VS Code extension, [Remold](https://github.com/lBRAHIM8323/Remold), runs the \`filee\` command from the editor.

## Install and updates

- Windows: Filee's own installer, \`Filee-<version>-win-Setup.exe\`, in the app's languages. It asks for administrator rights once, installs for all users and lets the user choose the File Explorer menu entry, starting at sign-in, the \`filee\` command and optional engines. Silent installs use \`/VERYSILENT /SUPPRESSMSGBOXES\`. A portable ZIP (\`Filee-<version>-win-Portable.zip\`) needs no installation and keeps its data in a \`data\` folder beside the app. Windows on ARM PCs take the native \`win-arm64-Setup.exe\` or \`win-arm64-Portable.zip\`.
- Also on the [Microsoft Store](https://apps.microsoft.com/detail/XPDCN05L89WS0C) and WinGet: \`winget install KnifeLemon.Filee\`.
- Linux (x64, ARM64; Ubuntu 22.04+): unpack \`Filee-<version>-linux-x64.tar.gz\` or \`linux-arm64\` and run \`./install.sh\` (no root, needs Python 3).
- macOS 13+ (preview): unpack the \`osx-arm64\` or \`osx-x64\` package and run \`./install.sh\`, or open the \`.dmg\` and drag Filee to Applications.
- Code signing: Windows releases are signed with a Certum open source code signing certificate issued to Myeonggu Kim. SmartScreen can still warn about a new release until it has been downloaded enough. macOS packages are ad-hoc signed and not notarized.
- Updates: Filee checks GitHub Releases for a new version and shows an update card. Each update is marked required, recommended or optional. The card has Update, Later (a recommended update comes back after 3 days) and Skip this version, on every update. It waits while a full-screen game, video or presentation is in front (Windows and Linux X11). Update downloads the new version, checks it against the signed checksum list and installs it, keeping settings and engines. On Windows the download falls back to Filee's own server, \`dl.filee.sh\`, when GitHub doesn't answer. Setup installs, portable copies on Windows and Linux and Filee on macOS update themselves. Pre-releases (such as a 3.0.0 Beta) are never offered as updates. After an update, a few slides show what's new.
- If Filee doesn't start on an old, unupdated Windows 10 PC with Hardware-enforced Stack Protection (CET): install the latest Windows updates, or turn the protection off for Filee alone (\`Set-ProcessMitigation -Name Filee.exe -Disable UserShadowStack\`).

## Privacy

- Filee converts files on the user's computer and never uploads them. It collects no usage data and sends no telemetry.
- It connects to the internet only to check GitHub for a newer release (can be turned off in Settings → About), to download an update when the user presses Update, to download the engines and OCR languages the user chooses, to download a link dragged from a browser, to load the preset gallery from filee.sh (or GitHub when filee.sh can't be reached) while its window is open, and when the user clicks a link.
- Translation and subtitle tools use only AI servers on the same computer. Archive passwords are kept only until the conversion ends, never in presets, history or logs.

## Known limits

- macOS is a preview and is not notarized.
- On Linux the drag gesture needs an X11 session. On KDE Plasma with Wayland it is experimental; other Wayland desktops use the drop zone and the file manager's right-click menu.
- Video, audio and HEIC saving need FFmpeg; older office formats and text that needs shaping need LibreOffice.
- DVD ISO to video needs FFmpeg's \`dvdvideo\` demuxer: Filee's FFmpeg for Windows and Linux has it, Homebrew's FFmpeg on macOS does not.
- Filee reads but does not write some formats, such as Zstandard, XLSB, 3DS, BLP, Aseprite, SnapGene, AIT and HGT. Filee does not write RAR.
- E-books must be DRM-free. Copy-protected DVDs and encrypted app packages (\`.emsix\`, \`.eappx\`) are refused.

## What's new in 2.8.0

Released 23 December 2026. Full notes: [GitHub release v2.8.0](https://github.com/KnifeLemon/Filee/releases/tag/v2.8.0).

- New tools: Shift dates for photos from a camera with a wrong clock; Clean up PDF; Rasterize PDF; circular crop; zoom in the Sign PDF window; signatures that keep the colours of the photo.
- Embroidery: DST, JEF and PES convert to each other, and pictures of them have shaded threads and sequins.
- New formats: Aseprite sprites (\`.aseprite\`), SnapGene (\`.dna\`) to FASTA and GenBank, Deluxe Paint pictures (\`.lbm\`, \`.ilbm\`, \`.iff\`), DWFx drawings to PDF, font collections (\`.ttc\`, \`.otc\`), TypeScript React source (\`.tsx\`).
- Video: picture subtitles of Blu-rays and DVDs go into MP4, MOV and WebM as text, read with OCR.
- Settings: app settings (theme, shortcuts, language, engine priority) export to a file and import from one.
- Fixes: pictures on spreadsheets come along to PDF and Word; PDF signatures drawn in Arabic or Persian are no longer mirrored; e-invoices and some encrypted PDFs merge, split and convert to Word; updates install inside the app on a Mac again.

## Earlier versions

- 2.7.0 (17 Dec 2026): Sign PDF, Develop RAW, Clean for personal info on pictures, Flatten PDF, PDF to editable slides, HAP video, DVDs from the drive, picture subtitles to SRT, Outlook PST, XMind, draw.io, Access MDB, GeoPackage, MIDI to MusicXML, XPS, security fixes.
- 2.6.0 (9 Dec 2026): password-protected archives, DVD images to video, Frames to video, Clean scan, translated subtitles in one step, OpenAI-compatible local AI servers, Later and Skip this version on updates, MSI, MSIX, XLSB, 3DS, MDL, GMA, VPK and other formats, Ukrainian.
- 2.5.0 (16 Nov 2026): preset gallery, native Windows on ARM64, PDF/A, move originals to the Trash, split PDFs and videos into parts, Cut sounds and iPhone ringtones, music in Merge videos, portable mode, proxy, Filee Connect, Mongolian, security fixes.
- 2.4.0 and 2.4.1 (9 and 14 Nov 2026): offline AI upscaling, ISO images from folders, the Metadata window, Add background, a file list on Home, Merge PDF keeps bookmarks and links, Bengali and Persian, security fixes, engine downloads from Filee's mirror.
- 2.3.0 (3 Nov 2026): Annotate, Crop video, Pages per sheet, Settings → Fields, local AI translation and Whisper subtitles, CMYK kept for print, Italian, Indonesian and Vietnamese.
- 2.2.0 (28 Oct 2026): Edit pictures, Pixelate / blur, Merge images, size limits and ready-made presets, Undo, German.
- 2.1.0 (24 Oct 2026): code-signed Windows files, OCR and searchable PDFs, Cut a clip, Edit PDF pages, watermark, page numbers and passwords, PDF tables to Excel, Replace the original, six new languages, Material You.
- 2.0.0 (21 Oct 2026): Filee's own Windows installer, drag from the browser, the donut's back face, the crop tool, Live and Motion Photos, six new languages.

## Formats

- Images: JPG, PNG, WEBP, AVIF, TIFF, BMP, GIF, APNG, ICO, ICNS, JPEG XL, JPEG 2000, PSD/PSB, TGA, PPM, HEIC, QOI, DDS, PCX, MNG, CUR and more. Read: camera RAW (CR2, CR3, NEF, ARW, DNG…), DICOM, OpenEXR, HDR, FITS, SRTM elevation tiles (HGT), JPEG XR (Windows), iPhone Live Photo (LIVP), Insta360 INSP, Windows program icons (EXE, DLL), Valve VTF, Blizzard BLP, Aseprite sprites, Deluxe Paint pictures (LBM, IFF), animated cursors (ANI), CALS raster scans (CAL). GIMP XCF and Paint.NET PDN keep layers between XCF, PDN and PSD. To PDF, SVG (traced), resized or grayscale; numbered image sequences to video; Live and Motion Photos to their video.
- Vector graphics: SVG, SVGZ, EMF, WMF, AI and AIT; EPS and PS (Ghostscript); CDR, VSD, CGM, ODG, FODG (LibreOffice); Obsidian Canvas (JSON Canvas), XMind mind maps, draw.io diagrams and MOL chemical structures read; embroidery designs (Tajima DST, Janome JEF, Brother PES) to each other. To vector PDF, PNG and other pictures; SVG to DXF/DWG, EMF, WMF and ODG; PDF to EPS/PS.
- PDF: to DOCX, XLSX (tables), HWPX, TXT, PNG, JPG, TIFF, CBZ, PPTX, SVG, PDF/A and grayscale PDF; merge, split, page ranges, compress, edit pages.
- Documents: DOCX, DOCM, DOTX, EML, Outlook MSG; read: XPS and OpenXPS, Outlook mailboxes (PST, to EML files), OFD (Chinese e-invoices), Word backups (WBK); DOC, ODT, FODT, OTT, RTF, WPS, WPD, Pages, ClarisWorks, MacWrite, T602 and more with LibreOffice. To PDF, DOCX, HWPX, EPUB, TXT, HTML; tables to XLSX, ODS, CSV; MSG to EML.
- HWP (Hangul): Korean HWP and HWPX without Hancom Office: HWP ↔ HWPX, to PDF, PNG, DOCX, TXT, Markdown and HTML, and HWPX from Word, Excel, PowerPoint, Markdown and PDF.
- Spreadsheets: XLSX, XLSM, XLS, XLSB, XLT, ODS, CSV, TSV; read: jamovi (OMV); OTS, FODS, Numbers and ET with LibreOffice. To PDF (with Excel-like page fitting), XLSX, ODS, CSV, TSV, JSON, HWPX, HTML.
- Presentations: PPTX, PPTM, POTX, POTM, PPSX, PPSM; PPT, ODP, OTP, FODP and Keynote with LibreOffice. To PDF, PNG, JPG, DOCX, HWPX and Markdown (one section per slide, for reveal.js).
- Text and markup: TXT, LOG (also CrossOver .cxlog), script source (PY, PAC, BAT, COMMAND, JSP, TSX; read, never run), Arduino and Processing sketches (INO, PDE), Markdown, HTML; MHTML read; reStructuredText, LaTeX, Org, AsciiDoc, Typst, MediaWiki, DocBook, Jupyter, Textile, man and OPML with Pandoc. To UTF-8 TXT, PDF, DOCX, HWPX, EPUB; markup to each other and PowerPoint slides.
- Data: JSON, JSON Lines, YAML, TOML and XML to each other, and tables to and from CSV and Excel; vCard and iCalendar to and from CSV; colour palettes (GIMP GPL, Adobe ACT; PAL read) to each other, HEX lists and swatch pictures; NEXUS, FASTA and PHYLIP sequence alignments to each other; SnapGene (DNA) to FASTA and GenBank; Access 2000-2003 databases (MDB) to JSON; Final Cut Pro X timelines (FCPXML) to Final Cut Pro 7 XML; Sogou dictionaries (SCEL) to word lists. Nothing to install.
- E-books and comics: EPUB, KEPUB, MOBI, AZW3, AZW, AZW4, FB2, CBZ, CBR, CB7, HTMLZ, TXTZ; LIT, LRF, CHM, PDB and more with calibre. To PDF, EPUB, KEPUB (Kobo), DOCX, TXT, HTML, HWPX; MOBI and AZW3 with calibre. DRM-free books only.
- Video (FFmpeg): MP4, MOV, MKV, WEBM, AVI, WMV, FLV, MPEG, Video CD (DAT), TS, M2TS, 3GP, OGV, VOB and more; Wisenet WAVE / Nx Witness exports (NOV) and DVD-Video disc images (ISO) read. To MP4 (H.264, HEVC, AV1), WEBM, MOV, MKV, AVI, GIF, APNG, animated WebP, MP3, M4A, the sound track as it is; subtitle tracks kept in MKV, MP4, MOV and WebM; subtitles out as SRT, ASS or WebVTT.
- Audio (FFmpeg): MP3, M4A, AAC, WAV, FLAC, OGG, OPUS, WMA, AIFF, AMR, APE, WavPack, TTA, DSD (DSF, DFF), DTS, AC3, E-AC3 and more; tracker modules (XM, IT, S3M) read; MIDI to MusicXML sheet music, without FFmpeg. To MP3, M4A (AAC, ALAC), M4R (iPhone ringtone), WAV, FLAC, OGG, OPUS, AAC, WavPack, TTA, W64, AC3, E-AC3.
- Subtitles: SRT, ASS/SSA, WebVTT, SAMI (SMI), LRC, KRC, TTML, MicroDVD and SCC to each other as UTF-8, with Korean CP949 files read correctly, and to TXT; picture subtitles of Blu-rays (SUP), DVDs and videos to text formats with OCR.
- Archives: ZIP, 7Z, RAR, TAR, TAR.GZ, TAR.BZ2, TAR.XZ, TAR.ZST, GZ, ZST, ISO, CAB, DMG, ALZ, EGG, split archives (.001), ANSYS Workbench (WBPZ), AI agent skills (SKILL), Garry's Mod addons (GMA), Valve paks (VPK), Source maps (BSP); read: JAR, NuGet (NUPKG), Android packages (APKS, XAPK, APKM, AAB), Adobe extensions (ZXP), MSIX and APPX, MSI, BIN/CUE. Extract, or to ZIP, 7Z, TAR, TAR.GZ and GMA; any files to one ZIP; folders to ZIP, ISO and GMA; BIN/CUE to ISO; password-protected archives unpack.
- CAD drawings: DWG and DXF to each other and to PDF, SVG and PNG, in colour, black and white or grayscale, with the AutoCAD version to save in; Gerber PCB layers and G-code (toolpath or the slicer's preview) read; the 2D sheets of DWFx to PDF. No AutoCAD needed.
- 3D models: GLB, glTF, STL, OBJ (+ MTL), 3MF, PLY and studiomdl data (SMD) to each other; FBX, 3DS and Source engine models (MDL) read; a shaded PNG or JPG preview; MDL to QC + SMDs. Nothing to install.
- Fonts: TTF, OTF, WOFF, WOFF2 and EOT to each other; Windows bitmap fonts (FON) read, one font per size; font collections (TTC, OTC) read, one file per font.
- Geospatial data: Shapefile, GeoJSON, KML, KMZ, GPX and ECDIS routes (RTZ) to each other and to CSV, Excel and JSON, and a CSV with coordinates back into a map file; Garmin FIT, OpenStreetMap (.osm) and GeoPackage (.gpkg) read; GeoTIFF bands split and stacked. Projected data comes out as WGS 84 longitude and latitude. Nothing to install.

Full list with every format, extension, target and engine: [format catalog](https://filee.sh/formats/) and [llms-full.txt](https://filee.sh/llms-full.txt).

`;

const SHORT_MIDDLE = `## Ready-made presets

- [Preset gallery](https://filee.sh/presets/): presets people shared, installable from Settings → Presets → Preset gallery
- [Merge into an A4 PDF for printing](https://filee.sh/presets/merge-into-a4-pdf-for-printing/)
- [Scans to one searchable PDF](https://filee.sh/presets/scans-to-one-searchable-pdf/)
- [Convert files of several formats to one A4 PDF](https://filee.sh/presets/convert-multi-format-files-to-a4-pdf-merge/)
- [Small GIF for chat](https://filee.sh/presets/small-gif-for-chat/)
- [Photos for social media](https://filee.sh/presets/photos-for-social-media/)
- [Smallest PDF for email](https://filee.sh/presets/smallest-pdf-for-email/)
- [WEBP for websites](https://filee.sh/presets/webp-for-websites/)
- [Draft PDF for review](https://filee.sh/presets/draft-pdf-for-review/)
- [Vertical video for Reels and Shorts](https://filee.sh/presets/vertical-video-for-reels-and-shorts/)
- [Podcast voice MP3](https://filee.sh/presets/podcast-voice-mp3/)
- [Instagram 4:5 with a white frame](https://filee.sh/presets/instagram-4-5-white-frame/)

## Download

- [Latest release](https://github.com/KnifeLemon/Filee/releases/latest) (free; Windows 10/11 x64 and ARM64, Linux x64/ARM64, macOS 13+ preview)
- [Choose an operating system and processor](https://filee.sh/#download)
- [Microsoft Store](https://apps.microsoft.com/detail/XPDCN05L89WS0C)
- WinGet: \`winget install KnifeLemon.Filee\`
- [All releases and release notes](https://github.com/KnifeLemon/Filee/releases)

`;

const SHORT_TAIL = `## Blogs & News

- [Blogs & News](https://filee.sh/blog/): release news and how-tos from the Filee team, in every language of the site
- [Latest posts for AI assistants](https://filee.sh/blog/llms.txt): titles, summaries and links to a Markdown copy of each post
- [RSS feed](https://filee.sh/blog/feed.xml)

## Source code and documentation

- [GitHub repository](https://github.com/KnifeLemon/Filee)
- [Conversion engines](https://github.com/KnifeLemon/Filee/blob/main/docs/ENGINES.md)
- [Architecture](https://github.com/KnifeLemon/Filee/blob/main/docs/ARCHITECTURE.md)
- [Portable mode](https://github.com/KnifeLemon/Filee/blob/main/docs/PORTABLE.md)
- [Adding a converter](https://github.com/KnifeLemon/Filee/blob/main/docs/ADDING-A-CONVERTER.md) · [Adding a language](https://github.com/KnifeLemon/Filee/blob/main/docs/ADDING-A-LANGUAGE.md) · [Contributing](https://github.com/KnifeLemon/Filee/blob/main/CONTRIBUTING.md)
- [Third-party notices](https://github.com/KnifeLemon/Filee/blob/main/THIRD-PARTY-NOTICES.md)
- Sponsor: [GitHub Sponsors](https://github.com/sponsors/KnifeLemon), [Patreon](https://patreon.com/KnifeLemon), [Ko-fi](https://ko-fi.com/knifelemon), [PayPal](https://paypal.me/knifelemon), [Fairy](https://fairy.hada.io/@filee) (Korean cards and easy-pay)
`;

const FULL_HEAD = `# Filee: full format catalog, engines, tools and FAQ

> Filee is a free, open-source (MIT) file converter for Windows 10 and 11 and Linux, with a preview for macOS 13+. It converts 300+ file formats offline on the user's own PC; files are never uploaded. This file lists every format Filee 2.8.0 knows, by category, with its file extensions and whether Filee reads it only, plus what each category converts to, which engine does the work, the tools, the command line, the conversion guides and the FAQ. Short version: https://filee.sh/llms.txt

## Facts

- Current version: 2.8.0, released 23 December 2026. Release notes: https://github.com/KnifeLemon/Filee/releases/tag/v2.8.0
- Filee is a free, open-source (MIT) desktop file converter. It runs on the user's own computer and never uploads files. It has no ads, no watermark, no account, no trial and no file-size or file-count limits of its own. Developed and published by Myeonggu Kim (KnifeLemon) and Filee contributors.
- Platforms: Windows 10 and 11 (x64 and native ARM64) and Linux (x64 and ARM64, Ubuntu 22.04 or later) are full releases. macOS 13+ (Apple silicon and Intel) is a preview: the app is not notarized yet, so macOS asks the user to allow the first start in System Settings → Privacy & Security → Open Anyway. Format counts, examples and screenshots describe Windows; JPEG XR, EMF/WMF on every route and the File Explorer menu are Windows only.
- Formats: 300+ file formats in 18 categories: images, vector graphics, PDF, documents, Korean HWP/HWPX, spreadsheets, presentations, text and markup, data files, e-books and comics, video, audio, subtitles, archives, CAD drawings, 3D models, fonts and geospatial data. Most work right after installation; the rest use free optional engines. The catalog below lists every entry of Filee's format list, including file types that share a converter.
- How it works: hold a modifier key (Ctrl by default, Option on Mac, configurable) and drag files. A donut-shaped menu of formats opens at the cursor, showing only the formats that fit the files. Drop the files on a format and the converted files are saved next to the originals. Dropping on the centre of the donut cancels. Press Tab or turn the mouse wheel to flip the donut to its back face, with less common formats and tools.
- Other ways to convert: "Convert with Filee" in the Windows 11 top-level right-click menu and in Linux file managers, Send To, a keyboard shortcut on selected files, the drop zone in the main window, a file list on Home, the \`filee\` command line, watch folders and Filee Connect (files sent from a phone on the same Wi-Fi).
- From the browser: pictures, links to files and downloads dragged out of Chrome, Edge, Firefox or Safari open the donut too. Filee saves the file to Downloads (or a folder set in Settings → General) and converts it. The "Save as it is" preset (new in 2.6.0) saves it unchanged.
- Batch conversion: any number of files are converted in parallel, and one failure doesn't stop the rest. Routes with several steps (for example HWP → HWPX → DOCX) are found automatically. Presets can merge files into one PDF or multi-page TIFF, or pack them into one ZIP.
- No Office needed: Word (DOCX), Excel (XLSX, XLS, XLSB, CSV), PowerPoint (PPTX) and Korean HWP/HWPX files convert without Microsoft Office, Hancom Office or LibreOffice. Filee never uses Microsoft Office or Hancom Office.
- Text that needs shaping (Hebrew, Arabic, Syriac, Thaana, N'Ko, Indic scripts, Sinhala, Thai, Lao, Tibetan, Myanmar, Khmer, Mongolian and other South and Southeast Asian scripts) is the exception: DOCX, TXT, Markdown, HTML, XLSX, PPTX and HWPX files with such text go to PDF, and to pictures through PDF, with the optional LibreOffice engine. Without it the file fails with "This script needs LibreOffice to convert correctly. Install it in Settings → Engines" and the script's name, instead of becoming a broken PDF. HTML pages with such text (Turkish too) go through Filee's HTML reader to DOCX first, so the layout and wide tables are kept.
- Languages: the app and its installer are in 24 languages: English, Spanish, Japanese, Korean, Simplified Chinese, Traditional Chinese, Polish, Hindi, Russian, Arabic, Brazilian Portuguese, French, Nepali, Thai, Turkish, European Portuguese, German, Italian, Indonesian, Vietnamese, Bengali (Bangladesh), Persian, Mongolian and Ukrainian (new in 2.6.0).
- Privacy: no usage data and no telemetry. Filee connects only to GitHub to check for a new release (can be turned off in Settings → About), to dl.filee.sh and GitHub when the user presses Update, to the official download locations of the engines and OCR languages the user chooses, to download a link dragged from a browser, to load the preset gallery from filee.sh (or GitHub when filee.sh can't be reached) while its window is open, and when the user clicks a link. Translation and subtitle tools use only AI servers on the same computer.
- Install: Filee's own Windows installer (\`Filee-<version>-win-Setup.exe\`, asks for administrator rights once, silent with \`/VERYSILENT /SUPPRESSMSGBOXES\`), a portable ZIP (\`Filee-<version>-win-Portable.zip\`), native ARM64 files (\`win-arm64-Setup.exe\`, \`win-arm64-Portable.zip\`), the Microsoft Store (https://apps.microsoft.com/detail/XPDCN05L89WS0C), WinGet (\`winget install KnifeLemon.Filee\`), and Linux and macOS packages (\`linux-x64\`, \`linux-arm64\`, \`osx-arm64\`, \`osx-x64\`, installed with \`./install.sh\`; a \`.dmg\` on macOS). Windows releases are signed with a Certum open source code signing certificate issued to Myeonggu Kim.
- Updates: an update card with Update, Later and Skip this version, on every update. Each update is marked required, recommended or optional; Later brings a recommended update back after 3 days. The card waits while a full-screen game, video or presentation is in front (Windows and Linux X11). Update checks the download against the signed checksum list and keeps settings and engines. On Windows the download falls back to \`dl.filee.sh\` when GitHub doesn't answer. Setup installs, portable copies on Windows and Linux and Filee on macOS update themselves. Pre-releases are never offered as updates.

## Engines

- Built in (in the installer): ImageMagick, PDFium, PDFsharp, rhwp, Filee's HWPX writer, 7-Zip and Filee's own readers and writers for data, subtitles, fonts, 3D models, CAD, geospatial and game files.
- FFmpeg 9.1 (optional, about 100 MB): video and audio, subtitle extraction, saving HEIC, DVD-Video ISO to video. https://ffmpeg.org/
- LibreOffice (optional, about 420 MB): older office formats such as DOC, PPT and ODT, and text that needs shaping. https://www.libreoffice.org/
- calibre (optional): rare e-book formats and MOBI/AZW3 output. https://calibre-ebook.com/
- Ghostscript (optional): EPS and PostScript, PDF/A, grayscale PDFs. https://www.ghostscript.com/
- Pandoc (optional, about 42 MB): LaTeX, Org, AsciiDoc and other markup, Word → Markdown and Markdown → slides. https://pandoc.org/
- Tesseract (optional): text recognition (OCR) for searchable PDFs, editable documents and Blu-ray subtitles.
- Whisper (optional): subtitles (SRT) and transcripts (TXT) from video and audio. Downloaded on Windows; on Linux and macOS, pick a folder with your own \`whisper-cli\` and a \`ggml-*.bin\` model under "Use my copy…". Filee uses the largest model it finds.
- Upscayl (optional): offline AI picture upscaling. ExifTool (optional): keeps camera EXIF when RAW photos are converted.
- Translator: Ollama (default) or, new in 2.6.0, any OpenAI-compatible server on the same computer (llama.cpp, LM Studio, vLLM), for example \`http://localhost:8080/v1\`. Only addresses on this computer are used; a key comes from the \`FILEE_AI_API_KEY\` environment variable. Filee ships no language model.
- Optional engines are picked in the installer or downloaded inside Filee (Settings → Engines, or when first needed), can be removed at any time, and show their version, download speed and time left. Copies already on the PC (PATH, Scoop or Program Files) are used instead of a download. When Smart App Control blocks FFmpeg, the Engines page says "Blocked by Windows".

## Tools

- Pictures: Edit pictures, Crop (any ratio, kept for the batch), Pixelate / blur and black boxes, Merge images, Annotate (arrows, boxes, highlights, freehand, text, numbered markers, seven colours including white), Add background, AI Upscale (2× to 4×, saves PNG, AVIF or JPEG XL), Trace to SVG, background removal, size limits in MB, exact sizes, resampling filter choice, ready-made presets for email, Discord, WhatsApp and Instagram, and the Metadata window (up to 100,000 fields).
- Shift dates (new in 2.8.0): corrects the dates of photos from a camera with a wrong clock, or changes their time zone (needs ExifTool).
- Crop to a circle (new in 2.8.0), saved with a transparent background.
- Develop RAW (new in 2.7.0): white balance, exposure, shadows and more for camera RAW files, with a live preview.
- Clean (new in 2.7.0): covers e-mail addresses, phone numbers, IP addresses, API keys and card numbers on a picture and removes its metadata, offline.
- Sign PDF (new in 2.7.0): a drawn, typed or photographed signature on a copy of a PDF (a picture of a signature, not a certificate signature).
- Clean up PDF (new in 2.8.0): removes document information, attachments, scripts, links, comments and form values. Rasterize PDF (new in 2.8.0): turns every page into a picture.
- Clean scan (new in 2.6.0): phone photos of paper pages into a straight, evenly lit PDF, in colour, grey or black and white, optionally searchable.
- PDF: merge (keeps bookmarks, links, page labels, form fields and attachments), split (also one file per range), page ranges with odd, even and reverse, Flatten PDF, editable PowerPoint slides, Compress PDF (72, 150 or 300 dpi), Edit PDF pages, watermark, page numbers, password, Pages per sheet, PDF/A-2b, grayscale PDFs, searchable PDFs with OCR, tables to Word or Excel (Merged cells: Smart, Keep all merged, Unmerge and fill).
- Video and audio: Cut a clip (with marked frames and notes exported as PDF or PNG, cuts at the frame shown, looping music), Merge videos with music, Crop video, Frames to video (new in 2.6.0), split into parts, H.264, HEVC and AV1 with hardware encoding, HAP in MOV (new in 2.7.0), a bitrate in Mbps with optional constant bitrate, Turn phone videos upright, animated WebP, the sound track as it is, GIF, every frame as pictures, Cut sounds, iPhone ringtones (M4R, up to 40 seconds), Live Photos and Motion Photos.
- Subtitles and translation: Generate subtitles with Whisper, translate them in the same step (new in 2.6.0), and translate documents, e-books and subtitles with a local AI.
- Archives and discs: extract, repack, password-protected archives (new in 2.6.0; the password is asked for, tried on the rest of the batch and forgotten when the job ends; ALZ and EGG with a password are not supported), ISO from folders (Joliet or UDF 2.01, with a volume label), BIN/CUE to ISO, DVD-Video ISOs, folders and the DVD drive to video (title and track picker, chapters kept, CSS-protected discs refused).
- Workflow: presets per file type, a preset gallery (https://filee.sh/presets/), Settings → Fields, Recent conversions with Undo, Replace the original or move it to the Recycle Bin / Trash, Ask every time, watch folders, portable mode, a proxy, a switch to hide the tray icon, Filee Connect (phone over local Wi-Fi via QR code or PIN).

## Command line

- \`filee convert <files, wildcards or folders> --to <format>\` (or \`--preset <preset>\`), \`-o <folder>\`, \`--json\`.
- \`filee watch <folder> --to <format>\` converts files that land in a folder; \`--move-originals\` moves the originals aside.
- \`filee formats <format> --json\` lists targets and, new in 2.6.0, the optional engines each needs (\`needsEngines\`).
- New in 2.6.0: \`--password <password>\` (or \`--password -\`), \`--merged-cells smart|keep|fill\`, \`--iso-label\`, \`--to same-audio\`, \`--option=value\`, \`--\` before file names, and JSON errors with \`error\` and \`errorKey\`.
- Exit codes: 0 (no file failed or was cancelled), 1 (some files failed or were cancelled), 2 (wrong arguments or a missing input), 3 (nothing to convert).
- Agent Skill for AI coding agents: https://github.com/KnifeLemon/Filee/tree/main/skills/filee. Full guide: https://filee.sh/cli/

## Format catalog

Each entry: format name (file extensions). "Read only" means Filee converts from it but not to it. Engine marks: [FFmpeg], [LibreOffice], [calibre], [Ghostscript], [Pandoc]; everything else is built in.

### Images

Photos and graphics: iPhone HEIC and Live Photos, Photoshop PSD/PSB, camera RAW from every major brand, animated APNG, DICOM, FITS, SRTM elevation tiles, the HDR screenshots of Windows (JPEG XR), Windows program icons (EXE, DLL), game textures (Valve VTF, Blizzard BLP) and animated cursors. GIMP XCF and Paint.NET PDN keep their layers between XCF, PDN and PSD. Saving HEIC needs FFmpeg.

Formats: PNG (.png .png_large), JPG (.jpg .jpeg .jpe .jfif .jif .insp .jpg_large), WEBP (.webp), TIFF (.tiff .tif), BMP (.bmp .dib), GIF (.gif), ICO (.ico), AVIF (.avif), HEIC (.heic .heif .hif), JPEG XL (.jxl), JPEG 2000 (.jp2 .j2k .jpf .jpx), PSD (.psd), PSB (.psb), TGA (.tga .icb .vda .vst), PPM (.ppm .pgm .pbm .pnm), ICNS (.icns), APNG (.apng), MNG (.mng), QOI (.qoi), DDS (.dds), PCX (.pcx), CUR (.cur), CALS raster (.cal .cals; read only), Animated cursor (ANI) (.ani; read only), XPM (.xpm), XBM (.xbm), WBMP (.wbmp), PAM (.pam), PFM (.pfm), SGI (.sgi .rgb .rgba .bw), Sun Raster (.ras .sun), MIFF (.miff), DICOM (.dcm .dicom; read only), Photo CD (.pcd; read only), OpenEXR (.exr; read only), Radiance HDR (.hdr; read only), FITS (.fits .fts; read only), SRTM elevation tile (.hgt; read only), JPEG XR (.jxr .wdp .hdp; read only), GIMP (XCF) (.xcf), Krita (KRA) (.kra .kra~; read only), Aseprite (.aseprite; read only), IFF ILBM (Deluxe Paint) (.lbm .ilbm .iff; read only), Paint.NET (PDN) (.pdn), Valve Texture (VTF) (.vtf), Blizzard Texture (BLP) (.blp; read only), Live Photo (LIVP) (.livp; read only), Windows program icon (EXE, DLL) (.exe .dll; read only), RAW (.dng .cr2 .cr3 .crw .nef .nrw .arw .srf .sr2 .orf .rw2 .raf .pef .dcr .kdc .erf .mos .mrw .x3f .3fr .fff .iiq .mef .rwl .srw .raw; read only).

Converts to: any writable picture format, GIMP XCF, Paint.NET PDN, VTF, PDF, SVG (traced), resized or grayscale; numbered image sequences → MP4, MOV, MKV, WEBM [FFmpeg]; Live and Motion Photos → their video [FFmpeg], and a video → Live Photo or Motion Photo (experimental). Upscale saves PNG, AVIF or JPEG XL.

Details: https://filee.sh/formats/#images

### Vector graphics

SVG, Windows metafiles, Illustrator (AI, AIT), EPS/PostScript, drawings from CorelDRAW, Visio and LibreOffice Draw, HP-GL plotter files, Obsidian Canvas and embroidery designs (Tajima DST, Janome JEF, Brother PES), XMind mind maps, draw.io diagrams and MOL chemical structures.

Formats: SVG (.svg), SVGZ (.svgz), EPS (.eps .epsf .epsi) [Ghostscript], PS (.ps) [Ghostscript], AI (.ai .ait; read only), EMF (.emf), WMF (.wmf), CDR (.cdr; read only) [LibreOffice], CGM (.cgm; read only) [LibreOffice], PLT (.plt .hpgl .hpg .hgl; read only), VSD (.vsd .vsdx; read only) [LibreOffice], DST (.dst), JEF (Janome embroidery) (.jef), PES (Brother embroidery) (.pes), XMind (.xmind; read only), draw.io (.drawio .dio; read only), MOL (chemical structure) (.mol; read only), ODG (.odg) [LibreOffice], Obsidian Canvas (.canvas; read only), FODG (.fodg; read only) [LibreOffice].

Converts to: PDF (vector), PNG and other pictures; SVG ↔ SVGZ; SVG → DXF/DWG for CAD; PDF → EPS/PS [Ghostscript]; SVG → EMF, WMF, ODG [LibreOffice]; DST, JEF and PES ↔ each other, and → PNG, JPG, PDF, SVG; XMind, draw.io and MOL → PDF, SVG, PNG and other pictures; Obsidian Canvas → its text as Markdown.

Details: https://filee.sh/formats/#vector

### PDF

PDFs into pictures, editable Word or HWPX documents, Excel tables, PowerPoint, text or a comic archive, plus merge, split, compress, edit pages, watermark, page numbers, password, OCR and PDF/A.

Formats: PDF (.pdf).

Converts to: DOCX, XLSX (tables), HWPX, TXT, PNG, JPG, TIFF, CBZ, PPTX (text and pictures you can edit), SVG [LibreOffice], PDF/A and grayscale PDF [Ghostscript]; merge (in an order you choose), split (by pages, every N pages or into equal parts), page ranges, compress, searchable PDF (OCR with Tesseract).

Details: https://filee.sh/formats/#pdf

### Documents

Word documents without Microsoft Office, Chinese OFD e-invoices, Word backups (WBK), signed P7M files, saved e-mails (EML and Outlook MSG) and older or rare word-processor formats with the optional LibreOffice engine.

Formats: DOCX (.docx), DOCM (.docm), DOTX (.dotx), DOTM (.dotm), DOC (.doc) [LibreOffice], DOT (.dot; read only) [LibreOffice], WBK (.wbk; read only), ODT (.odt) [LibreOffice], FODT (.fodt) [LibreOffice], OTT (.ott) [LibreOffice], RTF (.rtf) [LibreOffice], WPS (.wps; read only) [LibreOffice], OFD (.ofd; read only), XPS (.xps; read only), OpenXPS (.oxps; read only), DWFx (.dwfx; read only), WPD (.wpd; read only) [LibreOffice], LWP (.lwp; read only) [LibreOffice], ABW (.abw .zabw; read only) [LibreOffice], Pages (.pages; read only) [LibreOffice], SDW (.sdw; read only) [LibreOffice], ClarisWorks (.cwk; read only) [LibreOffice], MacWrite (.mcw; read only) [LibreOffice], T602 (.602; read only) [LibreOffice], Pocket Word (.psw; read only) [LibreOffice], PUB (.pub; read only) [LibreOffice], EML (.eml), MSG (.msg; read only), Outlook mailbox (PST) (.pst; read only), P7M (.p7m; read only).

Converts to: PDF, DOCX, HWPX, EPUB, TXT, HTML; DOCX and HTML tables → XLSX, ODS, CSV; MSG → EML; PST → EML files in a folder or ZIP; XPS and DWFx → PDF and pictures; ODT, FODT, OTT [LibreOffice].

Details: https://filee.sh/formats/#documents

### HWP (Hangul)

Korean Hancom Hangul documents without Hancom Office. Captions of pictures, text boxes and grouped objects are kept.

Formats: HWPX (.hwpx), HWP (.hwp).

Converts to: PDF, PNG, DOCX, TXT, Markdown, HTML; HWP ↔ HWPX; HWPX from Word, Excel, PowerPoint, Markdown and PDF.

Details: https://filee.sh/formats/#hwp

### Spreadsheets

Excel (including binary XLSB, new in 2.6.0), OpenDocument, CSV/TSV and jamovi data files, without Excel. Long dates and East Asian built-in date formats are kept; CSV cells that only look like numbers stay text.

Formats: XLSX (.xlsx), XLSM (.xlsm), XLTX (.xltx), XLS (.xls), XLT (.xlt), XLSB (.xlsb; read only), ODS (.ods), OTS (.ots) [LibreOffice], FODS (.fods; read only) [LibreOffice], CSV (.csv), TSV (.tsv .tab), ET (.et; read only) [LibreOffice], Numbers (.numbers; read only) [LibreOffice], SDC (.sdc; read only) [LibreOffice], OMV (.omv; read only).

Converts to: PDF (with Excel-like page fitting), XLSX, ODS, CSV, TSV, JSON, HWPX, HTML; XLT, OTS [LibreOffice].

Details: https://filee.sh/formats/#spreadsheets

### Presentations

PowerPoint (including macro-enabled slide shows, PPSM, new in 2.6.0; macros never run) without PowerPoint; older PPT, ODP and Keynote with the optional LibreOffice engine.

Formats: PPTX (.pptx), PPTM (.pptm), POTX (.potx), POTM (.potm), PPSX (.ppsx), PPSM (.ppsm), PPT (.ppt .pps .pot) [LibreOffice], ODP (.odp) [LibreOffice], OTP (.otp) [LibreOffice], FODP (.fodp; read only) [LibreOffice], Keynote (.key; read only) [LibreOffice], DPS (.dps; read only) [LibreOffice], SDA (.sda .sdd; read only) [LibreOffice].

Converts to: PDF, PNG, JPG, DOCX, HWPX, Markdown (one section per slide, ready for reveal.js); OTP [LibreOffice].

Details: https://filee.sh/formats/#presentations

### Text & markup

Plain text, logs (also CrossOver .cxlog), script and source files (Python, batch, PowerShell, SQL, C/C++, C#, Java, JSP, Lua and more; read, never run), Arduino and Processing sketches, Markdown, HTML and saved web pages (MHTML). LaTeX, reStructuredText, Org, AsciiDoc, Typst, Jupyter and other markup use the optional Pandoc engine.

Formats: TXT (.txt .log .cxlog .py .pac .bat .cmd .command .lua .css .ps1 .sql .ahk .ini .rsc .c .h .cpp .cc .cxx .hpp .hh .hxx .cs .dart .hql .dbml .java .ino .pde .jsp .jsx), Markdown (.md .markdown), HTML (.html .htm .xhtml), MHTML (.mhtml .mht; read only), reStructuredText (.rst) [Pandoc], LaTeX (.tex .latex) [Pandoc], Org (.org) [Pandoc], AsciiDoc (.adoc .asciidoc) [Pandoc], Typst (.typ) [Pandoc], MediaWiki (.mediawiki .wiki) [Pandoc], DocBook (.dbk .docbook) [Pandoc], Jupyter (.ipynb) [Pandoc], Textile (.textile) [Pandoc], Man page (.man) [Pandoc], OPML (.opml) [Pandoc].

Converts to: UTF-8 TXT, PDF, DOCX, HWPX, EPUB; markup into each other and Markdown into PowerPoint slides [Pandoc].

Details: https://filee.sh/formats/#text

### Data

JSON, JSON Lines, YAML, TOML and XML, vCard and iCalendar, browser HAR and Apple property lists, colour palettes (PAL, GIMP GPL, Adobe ACT) and sequence alignments (NEXUS, FASTA, PHYLIP). Nothing to install.

Formats: JSON (.json), JSON Lines (.jsonl .ndjson), YAML (.yaml .yml), TOML (.toml), PAL (color palette) (.pal; read only), GPL (GIMP palette) (.gpl), ACT (Adobe Color Table) (.act), XML (.xml), vCard (.vcf .vcard), HAR (.har; read only), iCalendar (.ics .ical), Property list (.plist; read only), NEXUS (.nex .nxs .nexus), FASTA (.fasta .fa .fas .fna .faa), PHYLIP (.phy .phylip), SnapGene (.dna; read only), GenBank (.gb .gbk .genbank; written from SnapGene), Access database (.mdb; read only), Final Cut Pro X timeline (.fcpxml; read only), Final Cut Pro 7 XML (written from FCPXML), Sogou dictionary (.scel; read only).

Converts to: each other, CSV and XLSX (tables); vCard and iCalendar ↔ CSV; palettes → GPL, ACT, HEX lists (TXT, JSON) and swatch pictures (PNG, SVG, PDF); NEXUS, FASTA, PHYLIP ↔ each other; SnapGene → FASTA, GenBank; Access 2000-2003 → JSON, YAML, TOML, XML; FCPXML → Final Cut Pro 7 XML for Premiere Pro; SCEL → TXT or a Rime dictionary (YAML).

Details: https://filee.sh/formats/#data

### E-books & comics

EPUB, Kindle (MOBI, AZW, AZW3, AZW4), FictionBook, comic archives and older reader formats. DRM-free books only.

Formats: EPUB (.epub), KEPUB (.kepub.epub .kepub), MOBI (.mobi), AZW3 (.azw3), AZW (.azw; read only), AZW4 (.azw4; read only) [calibre], PRC (.prc; read only) [calibre], FB2 (.fb2), CBZ (.cbz), CBR (.cbr), CB7 (.cb7; read only), CBT (.cbt; read only), CBC (.cbc; read only), HTMLZ (.htmlz), TXTZ (.txtz), CHM (.chm; read only) [calibre], LIT (.lit) [calibre], LRF (.lrf) [calibre], PDB (.pdb) [calibre], PML (.pml) [calibre], RB (.rb) [calibre], SNB (.snb) [calibre], TCR (.tcr) [calibre], OEB (.oeb .opf; read only) [calibre].

Converts to: PDF, EPUB, KEPUB (Kobo), DOCX, TXT, HTML, HWPX; MOBI and AZW3 [calibre]; a ZIP of pictures → CBZ and a RAR → CBR, as they are.

Details: https://filee.sh/formats/#ebooks

### Video

All common video formats, camera and broadcast formats, CCTV exports (DAV, Wisenet WAVE / Nx Witness NOV), game video (Bink, FLIC, USM) and raw H.264/H.265 streams. DVD-Video disc images (ISO), VIDEO_TS folders, the DVD drive itself and local HLS playlists (.m3u8) are read too; satellite receiver recordings (.trp) are read as TS. Uses the optional FFmpeg engine.

Formats: MP4 (.mp4 .mpg4), M4V (.m4v), MOV (.mov .qt .quicktime), MKV (.mkv), WEBM (.webm), AVI (.avi .divx), WMV (.wmv .asf), FLV (.flv .f4v), MPEG (.mpg .mpeg .mpe .m1v .m2v .dat), TS (.ts), M2TS (.m2ts .mts .m2t), 3GP (.3gp .3gpp), 3G2 (.3g2), OGV (.ogv), VOB (.vob), MOD (.mod .tod; read only), DV (.dv .dif), MXF (.mxf), RM (.rm .rmvb; read only), SWF (.swf; read only), WTV (.wtv .dvr-ms .dvr; read only), CAVS (.cavs; read only), USM (.usm; read only), M4S (.m4s; read only), DAV (.dav; read only), NOV (.nov; read only), BIK (.bik; read only), FLIC (.flc .fli; read only), H.265 (.h265 .265 .hevc; read only), H.264 (.h264 .264; read only).

Converts to: MP4 (H.264, HEVC, AV1), WEBM, MOV, MKV, AVI, GIF, APNG, animated WebP, MP3, M4A, the sound track as it is, 720p, split into parts, every frame as PNG or JPG; subtitle tracks kept in MKV, MP4, MOV and WebM; subtitles out as SRT, ASS or WebVTT; subtitles generated with Whisper. [FFmpeg]

Details: https://filee.sh/formats/#video

### Audio

Music, recordings, voice memos, audiobooks (M4B), dictation (DSS), lossless and DSD audio, and tracker modules (XM, IT, S3M). Uses the optional FFmpeg engine. MIDI (.mid .midi) becomes MusicXML sheet music without it.

Formats: MP3 (.mp3), M4A (.m4a), M4B (.m4b), M4R (.m4r), AAC (.aac), WAV (.wav .wave), FLAC (.flac), OGG (.ogg .oga), OPUS (.opus), WMA (.wma), AIFF (.aiff .aif .aifc), AC3 (.ac3), AMR (.amr), AU (.au .snd), CAF (.caf), WEBA (.weba), MKA (.mka), MP2 (.mp2 .mpa), DSS (.dss; read only), VOC (.voc), WavPack (.wv), TTA (.tta), W64 (.w64), E-AC3 (.eac3 .ec3), APE (.ape; read only), Musepack (.mpc .mpp .mp+; read only), TAK (.tak; read only), DSF (.dsf; read only), DFF (.dff; read only), DTS (.dts; read only), Speex (.spx; read only), QTA (.qta; read only), XM (FastTracker 2 module) (.xm; read only), IT (Impulse Tracker module) (.it; read only), S3M (Scream Tracker 3 module) (.s3m; read only).

Converts to: MP3, M4A (AAC, ALAC), M4R (iPhone ringtone, up to 40 seconds), WAV, FLAC, OGG, OPUS, AAC, WavPack, TTA, W64, AC3, E-AC3; transcripts and subtitles with Whisper. [FFmpeg]

Details: https://filee.sh/formats/#audio

### Subtitles

Text subtitles and lyrics, converted without any engine and saved as UTF-8; Korean CP949 files are read correctly. Blu-ray picture subtitles (SUP) are read with OCR.

Formats: SRT (.srt), ASS (.ass), SSA (.ssa; read only), WebVTT (.vtt), SAMI (.smi .sami), LRC (.lrc), KRC (.krc; read only), TTML (.ttml .dfxp), MicroDVD (.sub), SCC (.scc; read only), Blu-ray subtitles (SUP) (.sup; read only).

Converts to: each other as UTF-8, TXT; SUP and the picture subtitles of DVDs and videos → SRT, ASS, WebVTT and the other text formats (with OCR); translated with a local AI.

Details: https://filee.sh/formats/#subtitles

### Archives

ZIP, 7Z, RAR, TAR in every compression, Zstandard, disk images, Linux and Windows packages, Android and Adobe packages, Minecraft and Modrinth packs, AI agent skills, ANSYS Workbench archives and game files (Garry's Mod GMA, Valve VPK, Source maps BSP). Password-protected archives unpack (new in 2.6.0; not ALZ or EGG with a password). Encrypted app packages (.emsix, .eappx) are refused.

Formats: ZIP (.zip .wbpz .skill), 7Z (.7z), RAR (.rar; read only), TAR (.tar), TAR.GZ (.tar.gz .tgz .taz), TAR.BZ2 (.tar.bz2 .tbz2 .tar.bz .tbz), TAR.XZ (.tar.xz .txz), TAR.7Z (.tar.7z; read only), TAR.LZ (.tar.lz .tlz; read only), TAR.Z (.tar.z .tz; read only), TAR.ZST (.tar.zst .tzst; read only), GZ (.gz), BZ2 (.bz2 .bz), XZ (.xz), LZ (.lz; read only), LZMA (.lzma; read only), Z (.z; read only), ZST (.zst; read only), JAR (.jar; read only), ZXP (Adobe extension) (.zxp; read only), NUPKG (NuGet package) (.nupkg .snupkg; read only), APKS (Android split APKs) (.apks .xapk .apkm; read only), AAB (Android App Bundle) (.aab; read only), MSIX / AppX (Windows app package) (.msix .appx .msixbundle .appxbundle; read only), MSI (Windows Installer) (.msi; read only), Minecraft pack (.mcpack), Minecraft add-on (.mcaddon), Minecraft world (.mcworld), Minecraft world template (.mctemplate), Modrinth modpack (.mrpack), Garry's Mod addon (GMA) (.gma), Valve pak (VPK) (.vpk; read only), Source map (BSP) (.bsp; read only), CAB (.cab; read only), CPIO (.cpio; read only), DEB (.deb; read only), RPM (.rpm; read only), DMG (.dmg; read only), ISO (.iso), IMG (.img; read only), CUE (BIN/CUE disc image) (.cue; read only), LHA (.lha .lzh; read only), ARJ (.arj; read only), ALZ (.alz; read only), EGG (.egg; read only), Split Archive (.001 .7z.001 .zip.001 .tar.001; read only).

Converts to: extract, ZIP, 7Z, TAR, TAR.GZ, GMA; any files → one ZIP; folders → ZIP, ISO (Joliet or UDF 2.01, with a volume label), GMA; BIN/CUE → ISO; DVD-Video ISO → video (choose title, audio and subtitle tracks; chapters kept; CSS-protected discs refused) [FFmpeg].

Details: https://filee.sh/formats/#archives

### CAD drawings

AutoCAD DWG and DXF without AutoCAD, Gerber PCB layers and G-code from 3D printers and CNC machines.

Formats: DWG (.dwg), DXF (.dxf), Gerber (.gbr .ger .gtl .gbl .gto .gbo .gts .gbs .gtp .gbp .gko .gm1; read only), G-code (.gcode .gco .ngc; read only).

Converts to: PDF, SVG, PNG (colour, black and white or grayscale); DWG ↔ DXF with the AutoCAD version to save in; G-code → toolpath (from above or isometric) or the slicer's preview.

Details: https://filee.sh/formats/#cad

### 3D models

GLB, glTF, STL, OBJ (+ MTL), 3MF, PLY and studiomdl data (SMD); FBX, 3D Studio (3DS) and Source engine models (MDL, with their VTF textures) read. Colours, textures and materials are kept where the format can hold them. Nothing to install.

Formats: GLB (.glb), glTF (.gltf), STL (.stl), OBJ (.obj), 3MF (.3mf), PLY (.ply), FBX (.fbx; read only), 3DS (.3ds; read only), Source model (MDL) (.mdl; read only), Studiomdl data (SMD) (.smd).

Converts to: each other, a shaded PNG or JPG preview; MDL → QC + SMDs (decompiled, with physics and animations).

Details: https://filee.sh/formats/#models

### Fonts

Desktop and web fonts, and Windows bitmap fonts (FON).

Formats: TTF (.ttf), OTF (.otf), WOFF (.woff), WOFF2 (.woff2), EOT (.eot), FON (.fon; read only), TTC (.ttc .otc; read only).

Converts to: TTF, OTF, WOFF, WOFF2 and EOT into each other; FON → one font per size; TTC and OTC → one file per font.

Details: https://filee.sh/formats/#fonts

### Geospatial data

Maps and GPS data: Shapefile, GeoJSON, KML, KMZ, GPX and CSV with coordinates; Garmin FIT and OpenStreetMap (.osm) read. GeoTIFF rasters (16-bit and floating point) and SRTM tiles get elevation and value colour previews, and GeoTIFF bands can be split and stacked. Nothing to install.

Formats: GeoJSON (.geojson), KML (.kml), KMZ (.kmz), GPX (.gpx), Shapefile (.shp), ECDIS route (RTZ) (.rtz), Garmin FIT (.fit; read only), OpenStreetMap (.osm; read only), GeoPackage (.gpkg; read only).

Converts to: each other, CSV, XLSX and JSON, and a CSV with coordinates back into a map file; projected data (UTM, Web Mercator, Lambert, Albers) comes out as WGS 84 longitude and latitude.

Details: https://filee.sh/formats/#geo

`;

const FULL_FAQ = `## FAQ

### Is Filee really free?

Yes. Filee is free and open source under the MIT license: no ads, no watermarks, no account, no trial and no file-count or file-size limits of its own. Sponsors support it through GitHub Sponsors, Patreon, Ko-fi, PayPal and Fairy.

### Does it work offline? Are my files uploaded?

Every conversion runs on your own PC and files are never uploaded. Filee sends no telemetry. The internet is only used to check for updates, download an update or an optional engine you chose, download a link you dragged from a browser, or show the preset gallery while its window is open. Translation and subtitles use only AI running on your own computer.

### Which file formats does Filee support?

Filee converts 300+ file formats in 18 categories: images, vector graphics, PDF, documents, Korean HWP/HWPX, spreadsheets, presentations, text and markup, data files, e-books and comics, video, audio, subtitles, archives, CAD drawings, 3D models, fonts and geospatial data. Most work right after install; the others use a free optional engine. The format catalog lists every format and what it converts to.

### What is new in Filee 2.8.0?

Shift dates for photos from a camera with a wrong clock, Clean up PDF, Rasterize PDF, circular crop, zoom in the Sign PDF window, embroidery designs (DST, JEF, PES) to each other, picture subtitles kept as text in MP4, MOV and WebM, export and import of app settings, and new formats: Aseprite, SnapGene, Deluxe Paint, DWFx, font collections and TSX. Full notes: https://github.com/KnifeLemon/Filee/releases/tag/v2.8.0

### Do I need Microsoft Office, Hancom Office or LibreOffice?

No. Word, Excel and PowerPoint files (DOCX, XLSX, XLS, XLSB, CSV, PPTX) and Korean HWP/HWPX documents are converted by engines built into Filee. Filee doesn't use Office or Hancom Office even when they are installed; LibreOffice is only an optional in-app download for older formats such as DOC, PPT, ODT and RTF. Text that needs shaping (Arabic, Hebrew, Indic scripts, Thai and others) is the exception: DOCX, TXT, Markdown, HTML, XLSX, PPTX and HWPX files with it go to PDF and images through the optional LibreOffice engine.

### What are the optional engines?

Large engines are not in the installer. Tick them on the installer's engine page, or download them inside Filee when you need them: FFmpeg for video and audio (about 100 MB), LibreOffice for older office formats (about 420 MB), calibre for rare e-books and MOBI/AZW3 output, Ghostscript for EPS, PostScript, PDF/A and grayscale PDFs, Pandoc for markup (about 42 MB), Tesseract for OCR, Whisper for subtitles, Upscayl for AI upscaling and ExifTool for camera EXIF. They are saved in Filee's own folder and can be removed at any time. If one is already on your PC, Filee uses it; Settings → Engines → Use my copy picks a specific one.

### Can Filee open password-protected archives?

Yes, since 2.6.0. Filee asks for the password when a ZIP, 7Z, RAR or other archive needs one, tries it on the other archives in the same job, and forgets it when the job ends. It is never saved in presets, history or logs. On the command line, use \`--password\`. ALZ and EGG archives with a password are not supported yet.

### Does installing Filee need administrator rights?

Only once, while installing. The installer puts Filee in Program Files for all users and, on Windows 11, adds "Convert with Filee" to the top of the File Explorer menu. Filee itself then runs as your normal user. For silent installs, run the installer with /VERYSILENT /SUPPRESSMSGBOXES. If you can't install programs, use the portable ZIP, or install from the Microsoft Store or with \`winget install KnifeLemon.Filee\`.

### Filee doesn't start on Windows 10: no window, no error. What can I do?

This happens on a Windows 10 that hasn't been updated for a long time, on a PC whose processor supports Hardware-enforced Stack Protection (CET). Installing the latest cumulative Windows update fixes it. If updating isn't possible, turn the protection off for Filee alone: in PowerShell as administrator, run \`Set-ProcessMitigation -Name Filee.exe -Disable UserShadowStack\`, then the same for filee-cli.exe and the installer's file name (or use the portable ZIP). To undo it, remove those entries in Windows Security → App & browser control → Exploit protection settings → Program settings.

### Windows SmartScreen warns about Filee. Is it safe?

Windows releases are signed with a Certum open source code signing certificate issued to Myeonggu Kim, and the source code is public on GitHub. SmartScreen can still warn about a new release until it has been downloaded enough times. On macOS the preview is not notarized yet, so allow it once under Privacy & Security → Open Anyway.

### Can I convert many files at once?

Yes. Select as many files as you like and drop them once: Filee converts them in parallel, a failed file never stops the others, and presets can merge everything into one PDF or pack it into one ZIP.

### Can I convert from the Windows 11 right-click menu?

Yes. Right-click files in File Explorer and choose "Convert with Filee". On Windows 11 you can also put it in the top-level menu, without "Show more options": click "Add to the main menu" in Settings → General once and approve the administrator prompt. Send To, a keyboard shortcut and the drop zone in the main window work too.

### Can Filee convert from the command line or automatically?

Yes. Setup can add the filee command to PATH: \`filee convert *.heic --to jpg\` converts files, wildcards and folders with your presets, prints JSON for scripts and returns exit codes. Watch folders convert the files that land in a folder and can move the originals aside. Set them up on the Watch folders page in the app or with \`filee watch\` in a terminal.

### Can Filee translate documents or make subtitles?

Yes, offline. Generate subtitles turns video and audio into SRT or TXT with Whisper, and can translate them in the same step. Documents, e-books and SRT / WebVTT subtitles are translated with a local AI: Ollama, or any OpenAI-compatible server on your computer such as llama.cpp, LM Studio or vLLM. Nothing is sent to a cloud service.

### How do I convert a file, for example HEIC to JPG?

Select the files in File Explorer, hold Ctrl (or the key you chose) and drag them. A donut of formats opens at the cursor: drop the files on JPG and the new files appear next to the originals. There are step-by-step guides for the most common conversions.

### Why use Filee instead of an online converter?

Online converters upload your files to someone else's server, often limit file size and count, and depend on a fast connection. Filee converts on your PC: private files stay private, large videos and hundreds of files are no problem, and it works without internet, for free and without ads.

### Which operating systems are supported?

Windows 10 and 11 (x64 and ARM64) and Linux (x64 and ARM64, Ubuntu 22.04 or later) are full releases. On Linux the drag gesture needs an X11 session; on KDE Plasma with Wayland it is experimental, and on other Wayland desktops the drop zone and the file manager's right-click menu work. macOS 13 or later (Apple silicon and Intel) is a preview: the app isn't notarized yet, so macOS asks you to allow it once under Privacy & Security.

## Links

- Download (latest release): https://github.com/KnifeLemon/Filee/releases/latest
- Microsoft Store: https://apps.microsoft.com/detail/XPDCN05L89WS0C
- Release notes for 2.8.0: https://github.com/KnifeLemon/Filee/releases/tag/v2.8.0
- Source code: https://github.com/KnifeLemon/Filee
- Format catalog: https://filee.sh/formats/
- Command line guide: https://filee.sh/cli/
- Preset gallery: https://filee.sh/presets/
- Blogs & News: https://filee.sh/blog/ (for AI systems: https://filee.sh/blog/llms.txt, RSS: https://filee.sh/blog/feed.xml)
`;

export function llmsTxt(languages) {
  const t = en(languages);
  return `${SHORT_HEAD}## Conversion guides

${PAIRS.map(p => `- [${pairMeta(t, p).h1}](${SITE}${paths.convert(t, pairSlug(p))})`).join('\n')}

${SHORT_MIDDLE}## Website

${languages.map(l => `- [${l.name}](${SITE}${l.path}), [format catalog](${SITE}${paths.formats(l)}), [command line guide](${SITE}${paths.cli(l)})`).join('\n')}

${SHORT_TAIL}`;
}

export function llmsFullTxt(languages) {
  const t = en(languages);
  return `${FULL_HEAD}## Conversion guides

${PAIRS.map(p => {
    const meta = pairMeta(t, p);
    const route = routeFor(p.from, p.to);
    const engine = route.engine === 'builtin' ? 'Built in' : `Needs the optional ${ENGINES[route.engine].name} engine`;
    return `### ${meta.h1}

${SITE}${paths.convert(t, pairSlug(p))}

${meta.lead} ${engine}. ${L(p.tip, EN)}${p.options.length ? ` Options: ${p.options.map(k => L(OPTIONS[k].long, EN)).join(' ')}` : ''}${needsShaping(p.from, p.to) ? ` ${L(SHAPING.point, EN)}` : ''}
`;
  }).join('\n')}
${FULL_FAQ}- Website: ${languages.map(l => `${SITE}${l.path}`).join(', ')}
- Other languages of the format catalog: ${languages.filter(l => l.lang !== EN).map(l => `${SITE}${paths.formats(l)}`).join(', ')}
`;
}
