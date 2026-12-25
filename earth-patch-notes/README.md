# Earth Patch Notes (working title)

Short documentaries about real, strange moments. Ten finished episodes and the small toolkit that made them.

| | Film | Captions |
|---|---|---|
| 1 | `episodes/01-sweden/exports/sweden-final.mp4` | `sweden.srt` |
| 2 | `episodes/02-samoa/exports/samoa-final.mp4` | `samoa.srt` |
| 3 | `episodes/03-beavers/exports/beavers-final.mp4` | `beavers.srt` |
| 4 | `episodes/04-brainrot/exports/brainrot-final.mp4` | `brainrot.srt` |
| 5 | `episodes/05-drum/exports/drum-final.mp4` | `drum.srt` |
| 6 | `episodes/06-santa/exports/santa-final.mp4` | `santa.srt` |
| 7 | `episodes/07-huss/exports/huss-final.mp4` | `huss.srt` |
| 8 | `episodes/08-jupiter/exports/jupiter-final.mp4` | `jupiter.srt` |
| 9 | `episodes/09-mogging/exports/mogging-final.mp4` | `mogging.srt` |
| 10 | `episodes/10-complete-history/exports/complete-history-of-brainrot-final.mp4` (9 minutes, landscape) | `complete-history-of-brainrot.srt` |
| 11 | `episodes/11-famous-kids/exports/famous-kids-final.mp4` (9 minutes, landscape) | `famous-kids.srt` |
| 12 | `episodes/12-ai-slop/exports/ai-slop-final.mp4` (8 minutes, landscape) | `ai-slop.srt` |
| 14 | `episodes/14-medieval-ai/exports/medieval-ai-final.mp4` (8 minutes, landscape) | `medieval-ai.srt` |
| 15 | `episodes/15-medieval-rich/exports/medieval-rich-final.mp4` (8 minutes, landscape) | `medieval-rich.srt` |
| 16 | `episodes/16-ms-rachel/exports/ms-rachel-final.mp4` (9 minutes, landscape) | `ms-rachel.srt` |
| 17 | `episodes/17-ms-rachel-short/exports/ms-rachel-short-final.mp4` (50 seconds, a Short cut from 16) | `ms-rachel-short.srt` |
| 18 | `episodes/18-danny-go/exports/danny-go-final.mp4` (8 and a half minutes, landscape) | `danny-go.srt` |
| 19 | `episodes/19-danny-go-short/exports/danny-go-short-final.mp4` (50 seconds, a Short cut from 18) | `danny-go-short.srt` |
| 20 | `episodes/20-ms-rachel-santa/exports/ms-rachel-santa-final.mp4` (42 seconds, a Short cut from 16) | `ms-rachel-santa.srt` |
| 21 | `episodes/21-ms-rachel-musical/exports/ms-rachel-musical-final.mp4` (48 seconds, a Short cut from 16) | `ms-rachel-musical.srt` |
| 22 | `episodes/22-salish-mall/exports/salish-mall-final.mp4` (39 seconds, a Short cut from 11) | `salish-mall.srt` |
| 23 | `episodes/23-ms-rachel-netflix/exports/ms-rachel-netflix-final.mp4` (34 seconds, a Short cut from 16) | `ms-rachel-netflix.srt` |
| 24 | `episodes/24-danny-go-teachers/exports/danny-go-teachers-final.mp4` (43 seconds, a Short cut from 18) | `danny-go-teachers.srt` |
| 25 | `episodes/25-hole/exports/hole-final.mp4` (46 seconds, a stand-alone Short) | `hole.srt` |
| 26 | `episodes/26-salish/exports/salish-final.mp4` (8 min 34 s, 16:9, the fourth creator film: 20 things about Salish Matter) | `salish.srt` |
| 27 | `episodes/27-salish-sundays/exports/salish-sundays-final.mp4` (28 seconds, a Short cut from 26) | `salish-sundays.srt` |
| 28 | `episodes/28-jack-hartmann/exports/jack-hartmann-final.mp4` (8 min 9 s, 16:9, the fifth creator film: 20 things about Jack Hartmann) | `jack-hartmann.srt` |
| 29 | `episodes/29-jack-hartmann-plan/exports/jack-hartmann-plan-final.mp4` (37 seconds, a Short cut from 28) | `jack-hartmann-plan.srt` |

## Making the next episode

    pip install numpy pillow scipy opencv-python-headless      # plus ffmpeg on PATH

1. **Research.** Copy the `sources.md` table. Every line of narration and every number on screen gets a row.
2. **Script.** Write `voice.txt`. Blank lines are the edit points. Tags such as `[dry]` steer the reading.
3. **Record.** `python3 -m epn.voice episodes/03-name 1 2` makes two takes and prints what a transcriber hears.
   Other voices go in `cast.py` and are placed with `Script(cast=...)`; see episode 4.
4. **Art.** List prompts in `art.py`, run it, then look at everything with `python3 -m epn.contact out.png files...`
5. **Film.** In `film.py`, cut on words, not seconds: `T(4, 'stop')` is the moment "stop" is said in paragraph 4. Change the take and the film re-cuts itself. `python3 film.py stills sheet.png` checks frames in seconds; `draft` and `final` render.
6. **Sound.** `sounds.py` lists effects. `mix.py` writes the score on the same cues.
7. **Thumbnail.** Key art in `episodes/thumb_art.py`, lettering in `episodes/thumbs.py`. Choose the format with [`THUMBNAILS.md`](THUMBNAILS.md) first.
8. **Check.** `python3 episodes/qa.py 03-name` tests the exported MP4: format, loudness, whether speech survives the mix, caption timing, safe area, and that episode's own facts. It also fails if shortening a breath cut out spoken words, which can happen before a number. The fix is `keep=[('than', 'two')]` in that film's `Script`.

**Shorts cut from a long film** cost nothing: `epn.splice.Splice` reuses the long film's recordings and art (see episodes 17 and 19 to 21). In Shorts about real creators, don't spend lines or labels on saying that the person isn't shown. Just don't show them.

Generations are cached by their exact settings, so rerunning is free. Every purchase is written to the episode's `ledger.jsonl`. `budget.json` holds the spending limits and the clients stop when they are reached.

`budget.json` looks like this: `{"pixellab_usd_floor": 5.00, "elevenlabs_chars_ceiling": 20000}`. PixelLab stops when the balance falls to the floor; ElevenLabs stops when usage reaches the ceiling.

The films, audio, starter pilot, rights notes, costs and publishing drafts are deliberately not in this public repository. They are in the full project zip.

Keys are never stored here. Locally, set `PIXELLAB_API_KEY` and `ELEVENLABS_API_KEY` in your shell.

## Making a long, landscape film

Copy `episodes/11-famous-kids`. Its shared parts now live in `epn/wide.py` (set pieces) and `epn/band.py` (mixing desk and period bands). Setting `EPN_WIDE=1` before importing `epn.stage` gives a 640 x 360 world and a 1920 x 1080 film. Each chapter is a folder with its own `voice.txt` and takes, plus a module (`c1.py`...) with its own cuts; `film.py` joins them, `mix.py` scores them room by room, and `common.py` holds the shared set pieces. `python3 film.py chapter 3 sheet.png` checks one chapter in seconds. Run `python3 mix.py` before `python3 film.py final`. An interrupted render picks up where it stopped. To fix a few seconds of a finished film, `python3 -m epn.patch episodes/10-complete-history 334 337` re-renders only that stretch.

## Cutting a Short from a long film

Copy `episodes/13-nastya`. `epn/splice.py` finds each line of `voice.txt` in the long film's finished takes and joins them, so nothing is recorded or paid for twice. `crop()` in its `film.py` turns the landscape paintings into portrait at exactly twice the size.

## Layout

    epn/        stage (picture), silly (brainrot gags and overlays), score (music and mix), voice, eleven, pixel, carto, net
    episodes/   one folder per film
    fonts/      open-licence lettering
    starter/    the supplied pilot, untouched

See `RIGHTS.md` before publishing anything.

## Words on thumbnails
- YouTube's grid shows only the middle of a Shorts thumbnail (about 2:3), so the top and bottom are lost, and a three-dot menu covers the top right. `head()` in `episodes/thumbs.py` keeps the words inside the part that shows, and running it writes `thumbs-as-youtube-crops-them.png` to check.
- On landscape thumbnails, keep the bottom right clear: the running time is printed there.
- Two to four words, as large as they will go. They should add to the title, which is printed right underneath, and never repeat it.
- Don't cover a face.
