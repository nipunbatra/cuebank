# Cuebank

[Browse the sound library](https://nipunbatra.github.io/cuebank/) · [Download 54 effects](https://nipunbatra.github.io/cuebank/Cuebank-Vol-01.zip)

[Browse eight instrumental scores](https://nipunbatra.github.io/cuebank/?tab=scores) · [Download all scores](https://nipunbatra.github.io/cuebank/Cuebank-Scores.zip) · [Cinematic effects](https://nipunbatra.github.io/cuebank/?category=Cinematic)

An original stereo sound collection for video, interactive demos and motion. Each sound has a 48 kHz, 16-bit stereo PCM WAV and an MP3 copy. The sounds were generated with OpenAI Sound and edited for this library. The [OpenAI Developers demo](https://x.com/OpenAIDevs/status/2135893530501685493/video/1) inspired several of the scenes. The pack contains no samples from the video.

- Search by name, material or action. Press `/` to focus search.
- Click any waveform to jump into the sound. Use the repeat control next to ambience tracks to hear the loop.
- Use the heart to save favorites in this browser. Select **+** to add up to six layers to the mixer, including one background score. Adjust the levels, offsets and ambience repeats, then export a WAV. Audio stays in the browser.
- Choose the download icon for WAV, MP3 or a direct WAV link. Use WAV for gapless loops.

## Scores for video

Choose **Scores** and listen to the 56-second reel. It plays seven seconds from each track in the featured order. For interviews and lectures, try Margin Notes and First Light. For experiments, try Vector Walk and Small Machines. High Country and Open Road work well over landscape shots and opening titles. The scores have a separate [JSON catalog](https://nipunbatra.github.io/cuebank/scores.json).

## Reuse in another project

[The JSON catalog](https://nipunbatra.github.io/cuebank/catalog.json) lists titles, duration in seconds, categories, search terms and whether to loop the WAV. Resolve the WAV and MP3 paths relative to the catalog URL. To keep a project independent of future library updates, download the media you use.

## Run locally

With Node 24 and npm installed, run `npm ci`, then `npm run dev`. The terminal prints the local URL. Run `npm run build` and `npm run preview` to test the static site. To serve the complete score ZIP locally, run `python3 scripts/pack_scores.py dist/Cuebank-Scores.zip` after building. GitHub Actions automatically builds this large file and publishes the built site on pushes to main.

## Audio pipeline

The edited files in `public/audio/` are the masters used by the site. Regenerate the index, waveform peaks and ZIP with `python3 scripts/master.py` using NumPy. To rebuild the 24-second montage, run `python3 scripts/reel.py` first with ffmpeg installed. The source recordings are kept separately. Only run `python3 scripts/master.py <source-directory>` when intentionally remastering from the original stereo WAVs.

For a new effect, add its edited WAV and MP3 to `public/audio/`, add a matching ID, title, category and search terms to `scripts/catalog.csv`, then rebuild the index. The browser mixer expects 48 kHz PCM16 stereo WAV files with a standard 44-byte header.

The long effects and music have their own edit settings in `scripts/longform.py`. Run it without arguments to rebuild the score index and preview from the edited WAVs. Run `python3 scripts/verify.py` to check both sets.
