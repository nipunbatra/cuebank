# Cuebank

[Browse the sound library](https://nipunbatra.github.io/cuebank/) · [Download 74 effects](https://nipunbatra.github.io/cuebank/Cuebank-Vol-01.zip)

[Browse 38 instrumental scores](https://nipunbatra.github.io/cuebank/?tab=scores) · [Download all scores](https://github.com/nipunbatra/cuebank/releases/download/v2.0.0/Cuebank-Scores.zip) · [Indian scores](https://nipunbatra.github.io/cuebank/?tab=scores&category=Indian) · [East Asian scores](https://nipunbatra.github.io/cuebank/?tab=scores&category=East+Asian) · [Cinematic effects](https://nipunbatra.github.io/cuebank/?category=Cinematic)

An original stereo sound collection for video, interactive demos and motion. Each sound has a 48 kHz, 16-bit stereo PCM WAV and an MP3 copy. The sounds were generated with OpenAI Sound and edited for this library. The [OpenAI Developers demo](https://x.com/OpenAIDevs/status/2135893530501685493/video/1) inspired several of the scenes. The pack contains no samples from the video.

- Search by name, material or action. Press `/` to focus search.
- Click any waveform to jump into the sound. Use the repeat control next to ambience tracks to hear the loop.
- Use the heart to save favorites in this browser. Select **+** to add up to six layers to the mixer, including one background score. Adjust the levels, offsets and ambience repeats, then export a WAV. Audio stays in the browser.
- Choose the download icon for WAV, MP3 or a direct WAV link. Use WAV for gapless loops.

## Offline library

[Download Cuebank Studio](https://github.com/nipunbatra/cuebank/releases/download/v2.0.0/Cuebank-Studio.zip) for all 112 sounds, the six video kits, and CSV and JSON catalogs in one folder. Match the ID column in Catalog.csv to the filenames in WAV and MP3. Each video kit has its own editing notes and cue sheet.

## Video kits

Pick an edit and click the colored clips or cue times to hear the cut in context. Open a source title to audition the original, copy its link or download it. The [kit index](https://nipunbatra.github.io/cuebank/kits/index.json) includes every edit point and source ID.

| Soundtrack | Length | Suggested time for voiceover |
| --- | --- | --- |
| [Product demo](https://nipunbatra.github.io/cuebank/?video=demo) | 1:00 | 0:05–0:23 and 0:28–0:46 |
| [Quiz lesson](https://nipunbatra.github.io/cuebank/?video=lesson) | 0:45 | 0:05–0:16 and 0:23–0:30 |
| [India field diary](https://nipunbatra.github.io/cuebank/?video=field) | 1:30 | 0:08–0:33 and 0:57–1:18 |
| [Short documentary](https://nipunbatra.github.io/cuebank/?video=documentary) | 2:00 | 0:10–0:38 and 0:42–1:09 |
| [City reel](https://nipunbatra.github.io/cuebank/?video=reel) | 0:30 | 0:03–0:09 |
| [River journey](https://nipunbatra.github.io/cuebank/?video=travel) | 1:15 | 0:05–0:28 and 0:35–0:55 |

Choose **Get kit** for a stereo mix (WAV and MP3), four aligned WAV stems, a CSV cue sheet and editing notes. To mix your own, start Foreground, Background, Effects and Ambience together at 0:00. Leave the initial silence in place and mute the full mix. Add your narration separately. Each cue sheet records the source offsets, levels, fades and links to the original files.

## Scores for video

Choose **Scores** and listen to the 1 minute 52 second reel. It plays seven seconds from each of the original 16 tracks. Use the Intros, Background, Foreground, Chapters and Outros filters to audition music by its role in the edit. For interviews and lectures, try Margin Notes and First Light. For experiments, try Vector Walk and Small Machines. High Country and Open Road work well over landscape shots and opening titles. The scores have a separate [JSON catalog](https://nipunbatra.github.io/cuebank/scores.json).

The regional scores draw on Indian, Chinese, Japanese and Korean instrumental styles. Instrument names describe the intended sounds of generated music. They do not identify live performers or archival recordings.

## Reuse in another project

Use a collection such as [Lectures](https://nipunbatra.github.io/cuebank/?kit=Lectures) or [Fieldwork](https://nipunbatra.github.io/cuebank/?kit=Fieldwork), or save a shortlist with hearts. In Saved or any collection, **Project ZIP** packages the visible selection, direct links and a JSON manifest. Choose WAV for editing or MP3 for smaller files.

Click a track title to preview it, see related sounds and copy the page link, stable ID, Markdown or WAV URL. For example, [Stepwell](https://nipunbatra.github.io/cuebank/?sound=stepwell) has the ID `stepwell`. The [combined index](https://nipunbatra.github.io/cuebank/library.json) and [CSV](https://nipunbatra.github.io/cuebank/library.csv) include the ID, type, duration, tags, source page, absolute download URLs, byte counts and SHA-256 checksums for every file.

### Local project command

The standalone Python 3 script `scripts/cuebank` works offline from a local checkout. Symlink the executable into your PATH to use it from any directory. The command refuses to overwrite existing files.

```sh
cuebank search tabla
cuebank search --type score --json
cuebank get stepwell whip -o assets/audio
cuebank get cedar --format mp3 -o previews
```


[The JSON catalog](https://nipunbatra.github.io/cuebank/catalog.json) lists titles, duration in seconds, categories, search terms and whether to loop the WAV. Resolve the WAV and MP3 paths relative to the catalog URL. To keep a project independent of future library updates, download the media you use.

## Run locally

With Node 24 and npm installed, run `npm ci`, then `npm run dev`. The terminal prints the local URL. Run `npm run build` and `npm run preview` to test the static site. GitHub Actions checks the catalog and publishes the static site on pushes to main. The score and video kit archives live in [Releases](https://github.com/nipunbatra/cuebank/releases) to keep duplicate WAVs out of Pages. The earlier score ZIP path opens a download page.

## Publishing archives

With NumPy and ffmpeg available, run `python3 scripts/video_kits.py dist-archives` to rebuild the six ZIPs, preview mixes and cue sheets from the edited tracks in the repository. Run `python3 scripts/pack_scores.py dist-archives/Cuebank-Scores.zip` for the music collection, then `python3 scripts/pack_library.py dist-archives` for the offline library. Keep these archives outside the Pages artifact and Git. When releasing new packs, update the versioned release links in the site, kit index generator, legacy download page and README. Verify each release asset against the local ZIP.

## Audio pipeline

The edited files in `public/audio/` are the masters used by the site. Regenerate the index, waveform peaks and ZIP with `python3 scripts/master.py` using NumPy. To rebuild the 24-second montage, run `python3 scripts/reel.py` first with ffmpeg installed. The source recordings are kept separately. Only run `python3 scripts/master.py <source-directory>` when intentionally remastering from the original stereo WAVs.

For a new effect, add its edited WAV and MP3 to `public/audio/`, add a matching ID, title, category and search terms to `scripts/catalog.csv`, then rebuild the index. The browser mixer expects 48 kHz PCM16 stereo WAV files with a standard 44-byte header.

The long effects and music have their own edit settings in `scripts/longform.py`. Run it without arguments to rebuild the score index and preview from the edited WAVs. Run `python3 scripts/verify.py` to check both sets. Run `python3 scripts/reference.py` after updating either set and before verification to refresh both combined indexes.
