# Vardaan Edit Kit & Studio

> **Edit and generate professional videos using Claude Code or Antigravity** — Reels, YouTube edits, SaaS & product promos, Vox-style explainers, 2D/3D motion graphics, and paper-cutout animations, built with [HyperFrames](https://github.com/heygen-com/hyperframes), GSAP, and FFmpeg.

Made by **Sahil Sharma** (core kit, MIT). Extended with **Vardaan Studio** and showcase projects. Works on **macOS, Linux, and Windows**.

---

## Setup & Requirements

### Requirements
- **Claude Code** (Pro or Max plan) or **Antigravity**
- **Node.js 22+** — [nodejs.org](https://nodejs.org/) (required by HyperFrames)
- **FFmpeg 6.1+** — Mac: `brew install ffmpeg` or `npm i -g ffmpeg-static` · Windows: `winget install ffmpeg`
- **Python 3.9+** with `pillow` and `numpy` — `pip3 install -r requirements.txt`
- **Git** (required on Windows for Claude Code)

### Quick Install

```bash
# Mac / Linux
chmod +x setup.sh install.sh
./setup.sh --test
```

Or double-click `1. Install (Mac).command` / `1. Install (Windows).bat`, then `2. Self-test (Mac).command` / `2. Self-test (Windows).bat`.

For full step-by-step instructions, see **[SETUP.md](SETUP.md)** and **[START HERE.txt](START%20HERE.txt)**.

### Run Vardaan Studio (Web UI)

```bash
cd studio
npm start
# Open http://localhost:4173
```

---

## Vox Director Thumbnails & Showcase Videos

Located in [`skills/vardaan-vox-director/assets/thumbs/`](skills/vardaan-vox-director/assets/thumbs/):

| Football | Mexican | Money | Silicon Valley | Tang |
| :---: | :---: | :---: | :---: | :---: |
| ![Football](skills/vardaan-vox-director/assets/thumbs/football.jpg) | ![Mexican](skills/vardaan-vox-director/assets/thumbs/mexican.jpg) | ![Money](skills/vardaan-vox-director/assets/thumbs/money.jpg) | ![Silicon Valley](skills/vardaan-vox-director/assets/thumbs/silicon-valley.jpg) | ![Tang](skills/vardaan-vox-director/assets/thumbs/tang.jpg) |
| [showcase-football.mp4](skills/vardaan-vox-director/assets/showcase-football.mp4) | — | [showcase-money.mp4](skills/vardaan-vox-director/assets/showcase-money.mp4) | [showcase-silicon-valley.mp4](skills/vardaan-vox-director/assets/showcase-silicon-valley.mp4) | [showcase-tang.mp4](skills/vardaan-vox-director/assets/showcase-tang.mp4) |

---

## Generated Videos Showcase

All code-generated and motion-graphics `.mp4` outputs in this repository:

| Project | Style / Description | Video File |
|---|---|---|
| **Vardaan Reel** | Main Vardaan Edit Kit showcase reel | [VARDAN_Reel_Final.mp4](projects/vardaan-reel/VARDAN_Reel_Final.mp4) |
| **Vardaan Split Reel** | Split-screen motion reel | [VARDAN_SplitReel_Final.mp4](projects/vardaan-split-reel/VARDAN_SplitReel_Final.mp4) |
| **Adnan Explainer Reel** | Product/concept explainer reel | [Final_Adnan_Explainer_Reel.mp4](projects/adnan-explainer-reel/Final_Adnan_Explainer_Reel.mp4) |
| **Adnan Team Reel** | Team workflow motion reel | [Final_Adnan_Team_Reel.mp4](projects/adnan-team-reel/Final_Adnan_Team_Reel.mp4) |
| **Adnan Vox Intro** | Vox-style documentary intro | [Final_Adnan_Vox_Intro.mp4](projects/adnan-vox-intro/Final_Adnan_Vox_Intro.mp4) |
| **Kitna Jalega** | 2D motion & reel | [kitna_jalega_reel.mp4](projects/reel-06-kitna-jalega/out/kitna_jalega_reel.mp4) · [kitna_jalega_2d_reel.mp4](projects/reel-06-kitna-jalega/out/kitna_jalega_2d_reel.mp4) |
| **Tower Dump 2D** | 2D explainer reel | [tower_dump_2d_reel.mp4](projects/reel-07-ref/out/tower_dump_2d_reel.mp4) |
| **Integration Integrity Engine** | Technical SaaS motion reel | [integration_integrity_engine_reel.mp4](projects/reel-08-integration-integrity/out/integration_integrity_engine_reel.mp4) |
| **Integration Integrity v2** | 60fps & light theme variants | [integration_integrity_v2_60fps.mp4](projects/reel-09-iie-v2/out/integration_integrity_v2_60fps.mp4) · [integration_integrity_v2_light_reel.mp4](projects/reel-09-iie-v2/out/integration_integrity_v2_light_reel.mp4) |
| **Vidyothini Scientific Data** | Scientific data analysis promo | [Vidyothini_Scientific_Data_Analysis_Promo.mp4](projects/reel-10-vidyothini/out/Vidyothini_Scientific_Data_Analysis_Promo.mp4) |
| **Vidyothini 3D Motion** | 3D motion promo | [Vidyothini_3D_Motion_Promo.mp4](projects/reel-11-vidyothini-3d/out/Vidyothini_3D_Motion_Promo.mp4) |
| **Vidyothini Final Promo** | Full product promo | [Vidyothini_Final_Promo.mp4](projects/reel-12-vidyothini-final/out/Vidyothini_Final_Promo.mp4) |
| **Vidyothini Mograph** | Motion graphics edit | [Vidyothini_Mograph_Final.mp4](projects/reel-13-vidyothini-mograph/out/Vidyothini_Mograph_Final.mp4) |
| **Vidyothini Explainer** | Explainer & motion graphics | [Vidyothini_Explainer_Final.mp4](projects/reel-14-vidyothini-explainer/out/Vidyothini_Explainer_Final.mp4) · [Vidyothini_MotionGraphics_Reel.mp4](projects/reel-14-vidyothini-explainer/out/Vidyothini_MotionGraphics_Reel.mp4) |
| **Vidyothini Paper Cutout** | Stop-motion paper-cutout style | [Vidyothini_PaperCutout_Reel.mp4](projects/reel-15-vidyothini-papercutout/out/Vidyothini_PaperCutout_Reel.mp4) |
| **Vidyothini 2D Animated** | 2D animated characters reel | [Vidyothini_2D_Animated_Characters.mp4](projects/reel-16-vidyothini-2d-animated/out/Vidyothini_2D_Animated_Characters.mp4) |
| **Vidyothini 2D Fresh** | 2D fresh motion reel | [Final.mp4](projects/reel-17-vidyothini-2d-fresh/Final.mp4) |
| **Vidyothini Retro** | Retro aesthetic reel | [Final.mp4](projects/reel-18-vidyothini-retro/Final.mp4) |
| **Vidyothini 2D Scenes** | Multi-scene 2D reel | [Final.mp4](projects/reel-19-vidyothini-2d-scenes/Final.mp4) |
| **Self-Test Video** | 3-second pipeline verification output | [selftest_video.mp4](selftest_video.mp4) |

---

## The Core Kit

| Skill | What it does |
|---|---|
| `/vardaan-edit` | **Start here.** One command: checks your setup, picks the right skill, storyboards, builds, adds sound, runs QA |
| `/vardaan-director` | Full editing pipeline with 11 styles (Creator Explainer, SaaS, Motion Graphics, Vox, Ali Abdaal, Real Estate, Construction, Gadzhi, Bold Impact, Podcast, Finance) |
| `/vardaan-reels` | 9:16 Reels / TikTok / Shorts from talking-head footage |
| `/vardaan-youtube` | 16:9 YouTube edits: kinetic key words, smooth zooms, side cards, charts |
| `/vardaan-saas` | Product / SaaS / agency promos built from a prompt, no footage needed |
| `/vardaan-fx` | Build engine: MotionKit + CreatorFX effects, project scaffold, Premiere-safe export |
| `/vardaan-theme` | Colours and fonts: client's brand kit, your own, or designed from the footage |
| `/vardaan-sound` | SFX on the exact frame at -17 dB, soft music bed under voice, -14 LUFS mix |
| `/vardaan-qa` | Format, loudness, sync and frame checks before delivery |

## Extra Skills

| Skill | What it does |
|---|---|
| `/vardaan-product-launch-video`, `/vardaan-pr-to-video` | Launch videos from a website or a code change |
| `/vardaan-faceless-explainer`, `/vardaan-vox-director`, `/vardaan-slideshow` | Explainers from text, Vox-style docs, slide videos |
| `/vardaan-video-clone` | Copy the look of a reference video: `/vardaan-anime-cel`, `/vardaan-pixel-art`, `/vardaan-whiteboard`, `/vardaan-paper-cutout`, `/vardaan-crayon-storybook`, `/vardaan-painted-animation`, `/vardaan-blender-product-film` |
| `/vardaan-embedded-captions`, `/vardaan-captions-overlay`, `/vardaan-talking-head-recut` | Captions and talking-head recuts |
| `/vardaan-video-shotcraft`, `/vardaan-cut-the-curve`, `/vardaan-seam-craft`, `/vardaan-motion-doctrine`, `/vardaan-motion-graphics`, `/vardaan-oversized-cursor` | Camera moves, transitions and motion rules |
| `/vardaan-threejs-animation`, `/vardaan-particle-system`, `/vardaan-shader-glsl` | 3D, particles and shaders |
| `/vardaan-music-to-video`, `/vardaan-general-video`, `/vardaan-remotion-to-hyperframes`, `/vardaan-figma`, `/vardaan-ffmpeg`, `/vardaan-frontend-design` | Music videos, free-form builds, imports and tools |

---

## House Rules Built In
Kinetic typography only (no boxed captions), nothing on the face, every visual matches the words, smooth zooms instead of jump cuts, human typography, client work in the client's brand only, no invented numbers, free fonts and code-made audio so everything is safe to post.

## Also Works as a Claude Code Plugin
```text
/plugin marketplace add /path/to/vardaan
/plugin install vardaan-edit
```

## Credits
The core kit is by **Sahil Sharma** (MIT). The extra skills are open-source work by other creators, renamed and adapted for this kit. Their authors and licences are listed in [`CREDITS.md`](CREDITS.md) and the [`licenses`](licenses/) folder.
