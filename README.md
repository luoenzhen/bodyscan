# Bodyscan 身体指南

A free 3D guide to your body, in English and Chinese. Live at <https://luoenzhen.github.io/bodyscan/>.

一份免费的中英双语 3D 身体指南，可安装、可离线使用。

## What is in it

- **Body** – a realistic 3D body with a scan bar that opens the skin at any height. Four views: pain, muscles, organs, bones. Every one of the 1,359 pieces has an English and a Chinese name.
- **Guides** – 18 pain areas with a warning-sign check, 21 muscles, 26 organs, 19 bone groups.
- **Exercise** – 59 moves (57 animated), 9 routines, a workout builder and a voice-guided timer.
- **First aid** – 15 cards that adapt to your region, and a CPR metronome.
- **My health** – pain diary, body numbers, emergency card. Stored only in the browser.
- **Quiz** – find body parts on the model, with names in either language.

It gives general information and does not diagnose. No doctor has reviewed the site as a whole.

## Run it

There is no build step. Serve the folder:

```sh
python3 -m http.server 8000
```

After changing any file, refresh the offline file list so installed copies update:

```sh
node tools/build-sw.mjs
```

## Where things are

| Path | What it holds |
|---|---|
| `js/data/` | All guide text, as `[English, 中文]` pairs |
| `js/body3d.js`, `js/tissue.js` | 3D engine; skin, muscle, bone and organ materials |
| `js/figure.js` | The animated exercise figures |
| `models/`, `textures/` | The 3D body, compressed with meshoptimizer |
| `tools/model/` | Scripts that built the 3D files. They expect local copies of the sources listed in `CREDITS.md`, so edit the paths first |

## Licence

The 3D model files and skin texture are CC BY-SA 4.0: credit the sources in [CREDITS.md](CREDITS.md) and share changes under the same terms. Fonts are under the SIL Open Font License. `vendor/` holds MIT-licensed libraries.
