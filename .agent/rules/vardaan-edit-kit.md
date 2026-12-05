# Vardaan Edit Kit — Automatic Video Production System

Whenever the user provides a script, topic, voiceover, or video brief in this workspace:

1. **Entry Point (`vardaan-edit` → `vardaan-director`)**:
   - Inspect `skills/vardaan-edit/SKILL.md` and `skills/vardaan-director/SKILL.md` and follow the Director pipeline:
     `Analyse brief → Select specialised skills → Select style → Develop voiceover & storyboard → Generate visual assets → Build motion (HyperFrames + MotionKit/CreatorFX) → Add voiceover & kinetic captions → Sound design (vardaan-sound) → Finalize (finalize.py) → Quality Assurance (vardaan-qa) → Final MP4`.
2. **Automatic Style & Brand Selection (`vardaan-theme`)**:
   - Client/brand work uses ONLY that client's brand kit, colours, fonts, and official logos. Never mix brands or invent logos/stats.
   - Educational/scientific explainers → Motion Graphics Explainer / Vox Explainer style with clear, conversational explainer voiceover.
   - SaaS/product promos → `vardaan-saas`; Reference recreations → `vardaan-video-clone`.
3. **Captions & Grain Safety**:
   - Use `MK.captions` (serif italic lead words + bold key word) in the title-safe zone, matched to the video's theme colours. Never use boxed karaoke subtitles.
   - **Never** call `MK.grain("#root", ...)` — only apply `MK.grain` to a dedicated `.grain` overlay div, never `#root`.
4. **Audio & QA (`vardaan-sound`, `vardaan-qa`)**:
   - Mix voiceover to `-14 LUFS`, audible music bed (`-23 LUFS` sidechain-ducked), and frame-synced SFX (`sfx_music.py`).
   - Run `skills/vardaan-fx/scripts/finalize.py` and `skills/vardaan-qa/scripts/qa.py` before delivery.
