# Setup & Requirements Guide

This guide covers everything needed to install and run **Vardaan Edit Kit** and **Vardaan Studio** on macOS, Linux, and Windows.

---

## System Requirements

| Requirement | Version / Details | Install Link / Command |
|---|---|---|
| **AI Coding Agent** | **Claude Code** (Pro or Max plan) or **Antigravity** | [claude.ai](https://claude.ai) |
| **Node.js** | **22.0+** (LTS recommended; required by HyperFrames) | [nodejs.org](https://nodejs.org/) |
| **FFmpeg** | **6.1+** (for video/audio encoding & mixing) | Mac: `brew install ffmpeg` or `npm i -g ffmpeg-static`<br>Windows: `winget install ffmpeg` |
| **Python** | **3.9+** with `pillow` and `numpy` | `pip3 install -r requirements.txt` |
| **Git** | Required on Windows for Claude Code | [git-scm.com](https://git-scm.com/) |

---

## Quick Setup

### macOS / Linux

1. **Clone the repository:**
   ```bash
   git clone https://github.com/codewthadnann/vardaaan.git
   cd vardaaan
   ```

2. **Run the one-command setup script:**
   ```bash
   chmod +x setup.sh install.sh
   ./setup.sh
   ```
   *(Pass `--test` to also run the 3-second end-to-end self-test: `./setup.sh --test`)*

   Alternatively, double-click **`1. Install (Mac).command`** in Finder, then **`2. Self-test (Mac).command`**.

3. **Verify everything works:**
   ```bash
   python3 selftest.py
   ```
   You should see `ALL PASSED` and a generated `selftest_video.mp4`.

### Windows

1. **Install prerequisites:**
   - Node.js 22+ from [nodejs.org](https://nodejs.org/)
   - Python 3.9+ from [python.org](https://www.python.org/) *(check "Add python.exe to PATH")*
   - FFmpeg via PowerShell: `winget install ffmpeg`
   - Git for Windows from [git-scm.com](https://git-scm.com/)
2. **Install Python dependencies:**
   ```powershell
   python -m pip install -r requirements.txt
   ```
3. **Install skills:**
   Double-click **`1. Install (Windows).bat`** (or run `powershell -ExecutionPolicy Bypass -File install.ps1`).
4. **Run self-test:**
   Double-click **`2. Self-test (Windows).bat`** (or run `python selftest.py`).

---

## Running Vardaan Studio (Web UI)

Vardaan Studio provides a local web interface for generating and previewing reels:

```bash
cd studio
npm start
```

Then open `http://localhost:4173` in your browser.

---

## Using the Skills in Claude Code / Antigravity

After installing, restart Claude Code and run any skill command, for example:

```text
/vardaan-edit make a 20 second launch video for my app "Flowly", 16:9
/vardaan-reels edit my clip as a 9:16 vertical reel
/vardaan-vox-director create a Vox-style explainer
/vardaan-saas build a dark neon SaaS promo
```

### Client Brand Kits

To configure a client's colors, fonts, and logo, copy `brands/_template/` to:
```text
~/.claude/motion-kit/brands/<client-name>/brand.json
```
See [`brands/README.md`](brands/README.md) for the schema.
