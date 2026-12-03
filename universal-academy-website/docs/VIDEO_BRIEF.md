# Video brief: hero clips from the school's own photos

This brief is for the assistant that will generate the clips (ChatGPT / Sora).
Read all of it before you start.

## What this is

Universal Academy Dehradun is a real school. This repo is its demo website.
The landing page needs a short, sharp video behind the headline.
The school's own film is a soft 720p phone clip and looks poor at full screen.

Your job: turn the school's real photographs into short video clips.
Each clip is the same photograph with gentle, natural movement added.

## Hard rules

- Start every clip from the source photograph named below. Never generate a scene from text alone.
- Keep every building, colour, sign and detail as in the photograph. Add nothing. Remove nothing.
- No people, faces, vehicles or animals may be added.
- No text, captions, logos, watermarks or borders.
- No sound.
- If a result changes the building, invents a detail or looks fake, discard it and try again.
- If you cannot generate video here, say so and stop. Do not substitute anything else.

## Clips to make

| # | Source photograph | Save as | Needed |
|---|---|---|---|
| 1 | `public/media/campus-main.jpg` (3200 × 2400) | `public/media/video/hero-campus.mp4` | Yes |
| 2 | `public/media/library.jpg` (3200 × 2133) | `public/media/video/hero-library.mp4` | Optional |

Do not use any other photograph. The others show students, and generated video changes faces.

## Prompt for clip 1 (campus)

```
Animate this exact photograph into a 10 second video. Keep every building,
colour and detail exactly as in the photo; do not add, remove or change
anything. Very slow, steady camera push-in towards the school building.
Only natural movement: a light breeze in the trees and grass, soft clouds
drifting in the sky. No people, no vehicles, no text, no logos, no new
objects. Realistic, sharp, natural daylight. 16:9 landscape, no sound.
The last frame should look close to the first so the clip can loop.
```

## Prompt for clip 2 (library)

```
Animate this exact photograph into a 10 second video. Keep every shelf,
book, colour and detail exactly as in the photo; do not add, remove or
change anything. Very slow, steady sideways camera glide along the
bookshelf. Only natural movement: soft daylight shifting slightly through
the windows. No people, no text, no logos, no new objects. Realistic and
sharp. 16:9 landscape, no sound. The last frame should look close to the
first so the clip can loop.
```

## Output

| Setting | Value |
|---|---|
| Shape | 16:9 landscape |
| Size | 1920 × 1080 or larger (4K if available) |
| Length | 8 to 10 seconds |
| Format | MP4, H.264, no audio track |
| File size | Under 20 MB each |

The photographs are 4:3 and 3:2. Crop to 16:9 around the building; do not stretch.

## What you may change in this repo

- Add the MP4 files in `public/media/video/`. Nothing else in `public/`.
- Add a short section "Hero video clips" at the end of `docs/GENERATED_ASSETS.md`:
  the file, its source photograph, the tool used, the size and the length.
- Do not edit any code, styles or other docs.
- Do not commit, push or deploy.
- Never open or use `../_source/docs` (it holds private student records).
- Do not overwrite `campus-film.mp4` or `achievements-vertical.mp4`.

## When you finish

Report in a few lines:

- which clips you made, with size, length and file size;
- anything in a clip that differs from its photograph;
- anything you could not do.

The clips are then checked against the photographs and wired into the page by the site's developer.
