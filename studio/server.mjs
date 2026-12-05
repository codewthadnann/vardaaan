import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import {
  STYLES,
  getStyle,
  scriptToWords,
  buildStoryboard,
  generateComposition,
} from "./generator.mjs";

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PROJECTS_DIR = path.join(ROOT, "projects");
const PUBLIC_DIR = path.join(__dirname, "public");
const SKILLS_DIR = path.join(ROOT, "skills");
const PORT = Number(process.env.PORT || 4173);

fs.mkdirSync(PROJECTS_DIR, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ttf": "font/ttf",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".wav": "audio/wav",
  ".mp3": "audio/mpeg",
};

const JOBS = new Map();

function slugify(name) {
  return (
    String(name || "studio-reel")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "studio-reel"
  );
}

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readBody(req, limitBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on("data", (c) => {
      total += c.length;
      if (total > limitBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function readJson(req) {
  const buf = await readBody(req);
  if (!buf.length) return {};
  return JSON.parse(buf.toString("utf-8"));
}

function serveFile(req, res, filePath) {
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || "application/octet-stream";
  const stat = fs.statSync(filePath);
  const range = req.headers.range;

  if (range && (ext === ".mp4" || ext === ".mov" || ext === ".wav" || ext === ".mp3")) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${stat.size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": contentType,
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    "Content-Type": contentType,
    "Content-Length": stat.size,
    "Accept-Ranges": "bytes",
  });
  fs.createReadStream(filePath).pipe(res);
}

async function whichCmd(cmd) {
  try {
    const { stdout } = await execFileAsync("which", [cmd]);
    return stdout.trim() || null;
  } catch {
    return null;
  }
}

async function probeMedia(filePath) {
  try {
    const { stdout } = await execFileAsync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration:stream=width,height,codec_type",
      "-of",
      "json",
      filePath,
    ]);
    const info = JSON.parse(stdout);
    const vStream = (info.streams || []).find((s) => s.codec_type === "video");
    return {
      duration: Number(parseFloat(info.format?.duration || 0).toFixed(2)),
      width: vStream?.width || null,
      height: vStream?.height || null,
    };
  } catch {
    return { duration: 0, width: null, height: null };
  }
}

function listProjects() {
  if (!fs.existsSync(PROJECTS_DIR)) return [];
  const entries = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true });
  const list = [];
  for (const ent of entries) {
    if (!ent.isDirectory() || ent.name.startsWith(".")) continue;
    const pDir = path.join(PROJECTS_DIR, ent.name);
    const editHtml = path.join(pDir, "edit", "index.html");
    const outDir = path.join(pDir, "out");
    const studioMetaPath = path.join(pDir, "studio.json");
    let meta = {};
    if (fs.existsSync(studioMetaPath)) {
      try {
        meta = JSON.parse(fs.readFileSync(studioMetaPath, "utf-8"));
      } catch {}
    }
    let mp4s = [];
    if (fs.existsSync(outDir)) {
      mp4s = fs
        .readdirSync(outDir)
        .filter((f) => f.endsWith(".mp4") && !f.startsWith("render_silent"))
        .map((f) => `/projects/${ent.name}/out/${encodeURIComponent(f)}`);
    }
    const stat = fs.statSync(pDir);
    list.push({
      id: ent.name,
      title: meta.title || ent.name,
      styleId: meta.styleId || "creator-explainer",
      aspect: meta.aspect || "9:16",
      duration: meta.duration || 0,
      hasEdit: fs.existsSync(editHtml),
      previewUrl: fs.existsSync(editHtml) ? `/projects/${ent.name}/edit/index.html` : null,
      mp4s,
      updatedAt: stat.mtimeMs,
    });
  }
  list.sort((a, b) => b.updatedAt - a.updatedAt);
  return list;
}

function runCmd(cmd, args, cwd, onLog) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, env: process.env });
    child.stdout.on("data", (d) => onLog(d.toString()));
    child.stderr.on("data", (d) => onLog(d.toString()));
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited with code ${code}`));
    });
    child.on("error", reject);
  });
}

async function handleApi(req, res, url) {
  const pathname = url.pathname;

  if (req.method === "GET" && pathname === "/api/health") {
    const [ffmpeg, hyperframes, whisper, python3, ollama] = await Promise.all([
      whichCmd("ffmpeg"),
      whichCmd("hyperframes"),
      whichCmd("whisper"),
      whichCmd("python3"),
      whichCmd("ollama"),
    ]);
    return sendJson(res, 200, {
      ok: true,
      tools: {
        ffmpeg: Boolean(ffmpeg),
        hyperframes: Boolean(hyperframes),
        whisper: Boolean(whisper),
        python3: Boolean(python3),
        ollama: Boolean(ollama),
      },
    });
  }

  if (req.method === "GET" && pathname === "/api/styles") {
    return sendJson(res, 200, { styles: STYLES });
  }

  if (req.method === "GET" && pathname === "/api/projects") {
    return sendJson(res, 200, { projects: listProjects() });
  }

  if (req.method === "GET" && pathname.startsWith("/api/projects/")) {
    const id = decodeURIComponent(pathname.slice("/api/projects/".length));
    if (id.includes("..") || id.includes("/")) return sendJson(res, 400, { error: "Invalid id" });
    const pDir = path.join(PROJECTS_DIR, id);
    if (!fs.existsSync(pDir)) return sendJson(res, 404, { error: "Project not found" });

    let meta = {};
    const metaPath = path.join(pDir, "studio.json");
    if (fs.existsSync(metaPath)) {
      try {
        meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
      } catch {}
    }

    let words = meta.words || [];
    for (const candidate of [
      path.join(pDir, "audio", "words.json"),
      path.join(pDir, "audio", "vo_full.words.json"),
    ]) {
      if (!words.length && fs.existsSync(candidate)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(candidate, "utf-8"));
          if (Array.isArray(parsed)) {
            words = parsed.map((w) => (Array.isArray(w) ? w : [w.text, w.start, w.end]));
          }
        } catch {}
      }
    }

    const outDir = path.join(pDir, "out");
    const mp4s = fs.existsSync(outDir)
      ? fs
          .readdirSync(outDir)
          .filter((f) => f.endsWith(".mp4"))
          .map((f) => ({ name: f, url: `/projects/${id}/out/${encodeURIComponent(f)}` }))
      : [];

    const sourceDir = path.join(pDir, "source");
    const sources = fs.existsSync(sourceDir)
      ? fs.readdirSync(sourceDir).map((f) => ({
          name: f,
          path: path.join(sourceDir, f),
          url: `/projects/${id}/source/${encodeURIComponent(f)}`,
        }))
      : [];

    return sendJson(res, 200, {
      id,
      meta,
      words,
      mp4s,
      sources,
      hasEdit: fs.existsSync(path.join(pDir, "edit", "index.html")),
      previewUrl: fs.existsSync(path.join(pDir, "edit", "index.html"))
        ? `/projects/${id}/edit/index.html`
        : null,
    });
  }

  if (req.method === "POST" && pathname === "/api/upload") {
    const projectId = slugify(url.searchParams.get("projectId") || `reel-${Date.now()}`);
    const filename = path.basename(url.searchParams.get("filename") || "clip.mp4").replace(/[^a-zA-Z0-9._-]/g, "_");
    const pDir = path.join(PROJECTS_DIR, projectId);
    const sourceDir = path.join(pDir, "source");
    fs.mkdirSync(sourceDir, { recursive: true });
    const destPath = path.join(sourceDir, filename);

    const buf = await readBody(req, 500 * 1024 * 1024);
    fs.writeFileSync(destPath, buf);
    const probe = await probeMedia(destPath);
    return sendJson(res, 200, {
      ok: true,
      projectId,
      filename,
      filePath: destPath,
      url: `/projects/${projectId}/source/${encodeURIComponent(filename)}`,
      probe,
    });
  }

  if (req.method === "POST" && pathname === "/api/transcribe") {
    const body = await readJson(req);
    const { filePath, projectId } = body;
    if (!filePath || !fs.existsSync(filePath)) {
      return sendJson(res, 400, { error: "Source file not found" });
    }
    const wordsScript = path.join(SKILLS_DIR, "vardaan-fx", "scripts", "words.py");
    try {
      const { stdout } = await execFileAsync("python3", [wordsScript, filePath, "--refine"], {
        cwd: ROOT,
        maxBuffer: 10 * 1024 * 1024,
      });
      const wordsJsonPath = filePath.replace(/\.[^.]+$/, "") + ".words.json";
      let words = [];
      if (fs.existsSync(wordsJsonPath)) {
        words = JSON.parse(fs.readFileSync(wordsJsonPath, "utf-8"));
      } else {
        const m = stdout.match(/const WORDS = (\[.*\]);/);
        if (m) words = JSON.parse(m[1]);
      }
      if (projectId) {
        const audioDir = path.join(PROJECTS_DIR, projectId, "audio");
        fs.mkdirSync(audioDir, { recursive: true });
        fs.writeFileSync(path.join(audioDir, "words.json"), JSON.stringify(words, null, 2));
      }
      return sendJson(res, 200, {
        ok: true,
        words,
        text: words.map((w) => w[0]).join(" "),
      });
    } catch (err) {
      return sendJson(res, 500, { error: err.stderr || err.message || "Transcription failed" });
    }
  }

  if (req.method === "POST" && pathname === "/api/tts") {
    const body = await readJson(req);
    const { script, projectId, voice = "Samantha" } = body;
    if (!script || !script.trim()) return sendJson(res, 400, { error: "Script is empty" });
    const id = slugify(projectId || `reel-${Date.now()}`);
    const audioDir = path.join(PROJECTS_DIR, id, "audio");
    fs.mkdirSync(audioDir, { recursive: true });
    const aiffPath = path.join(audioDir, "vo_raw.aiff");
    const wavPath = path.join(audioDir, "vo_full.wav");

    try {
      // Generate clean local speech via macOS say + ffmpeg 48kHz stereo WAV
      await execFileAsync("say", ["-v", voice, "-o", aiffPath, script]);
      await execFileAsync("ffmpeg", ["-y", "-i", aiffPath, "-ar", "48000", "-ac", "2", wavPath]);
      if (fs.existsSync(aiffPath)) fs.unlinkSync(aiffPath);
      const probe = await probeMedia(wavPath);
      return sendJson(res, 200, {
        ok: true,
        projectId: id,
        audioPath: wavPath,
        audioUrl: `/projects/${id}/audio/vo_full.wav`,
        duration: probe.duration,
      });
    } catch (err) {
      return sendJson(res, 500, { error: err.message || "TTS generation failed" });
    }
  }

  if (req.method === "POST" && pathname === "/api/plan") {
    const body = await readJson(req);
    const { script, words, prompt, styleId, duration } = body;
    const timedWords = words && words.length ? words : scriptToWords(script, duration);
    const beats = buildStoryboard({
      words: timedWords,
      prompt: prompt || "",
      styleId: styleId || "creator-explainer",
    });
    return sendJson(res, 200, { ok: true, words: timedWords, beats });
  }

  if (req.method === "POST" && pathname === "/api/generate") {
    const body = await readJson(req);
    const {
      projectId,
      title = "Vardaan Edit",
      styleId = "creator-explainer",
      aspect = "9:16",
      script = "",
      prompt = "",
      words: rawWords,
      beats: rawBeats,
      sourceFilePath = null,
      customAccent = null,
      customBg = null,
      showCaptions = true,
      showCards = true,
      showProgress = true,
      duration = null,
    } = body;

    const id = slugify(projectId || title || `reel-${Date.now()}`);
    const pDir = path.join(PROJECTS_DIR, id);
    const editDir = path.join(pDir, "edit");
    const audioDir = path.join(pDir, "audio");
    const outDir = path.join(pDir, "out");
    fs.mkdirSync(editDir, { recursive: true });
    fs.mkdirSync(audioDir, { recursive: true });
    fs.mkdirSync(outDir, { recursive: true });

    const words = rawWords && rawWords.length ? rawWords : scriptToWords(script, duration);
    const beats =
      rawBeats && rawBeats.length
        ? rawBeats
        : buildStoryboard({ words, prompt, styleId, hasVideo: Boolean(sourceFilePath) });

    const comp = generateComposition({
      title,
      styleId,
      aspect,
      words,
      beats,
      videoFile: sourceFilePath ? path.basename(sourceFilePath) : null,
      customAccent,
      customBg,
      showCaptions,
      showCards,
      showProgress,
    });

    // Scaffold assets with new_project.py if motionkit.js not yet in editDir
    if (!fs.existsSync(path.join(editDir, "motionkit.js"))) {
      const newProjScript = path.join(SKILLS_DIR, "vardaan-fx", "scripts", "new_project.py");
      const args = [newProjScript, editDir, "--aspect", aspect, "--duration", String(comp.duration), "--title", title];
      await execFileAsync("python3", args, { cwd: ROOT });
    }

    if (sourceFilePath && fs.existsSync(sourceFilePath)) {
      const destVid = path.join(editDir, path.basename(sourceFilePath));
      if (!fs.existsSync(destVid)) {
        fs.copyFileSync(sourceFilePath, destVid);
      }
    }

    fs.writeFileSync(path.join(editDir, "index.html"), comp.html, "utf-8");
    fs.writeFileSync(path.join(audioDir, "cues.json"), JSON.stringify(comp.cues, null, 2), "utf-8");
    fs.writeFileSync(path.join(audioDir, "words.json"), JSON.stringify(words, null, 2), "utf-8");

    const studioMeta = {
      id,
      title,
      styleId,
      aspect,
      script,
      prompt,
      words,
      beats,
      sourceFilePath,
      customAccent,
      customBg,
      showCaptions,
      showCards,
      showProgress,
      duration: comp.duration,
      updatedAt: Date.now(),
    };
    fs.writeFileSync(path.join(pDir, "studio.json"), JSON.stringify(studioMeta, null, 2), "utf-8");

    let checkOutput = "";
    try {
      const { stdout, stderr } = await execFileAsync("hyperframes", ["check", editDir], { cwd: ROOT });
      checkOutput = (stdout + "\n" + stderr).trim();
    } catch (e) {
      checkOutput = (e.stdout || "") + "\n" + (e.stderr || e.message);
    }

    return sendJson(res, 200, {
      ok: true,
      projectId: id,
      duration: comp.duration,
      previewUrl: `/projects/${id}/edit/index.html?t=${Date.now()}`,
      beats,
      words,
      cues: comp.cues,
      checkOutput,
    });
  }

  if (req.method === "POST" && pathname === "/api/render") {
    const body = await readJson(req);
    const { projectId, withAudio = true, target = "social" } = body;
    const id = slugify(projectId);
    const pDir = path.join(PROJECTS_DIR, id);
    const editDir = path.join(pDir, "edit");
    const audioDir = path.join(pDir, "audio");
    const outDir = path.join(pDir, "out");
    if (!fs.existsSync(path.join(editDir, "index.html"))) {
      return sendJson(res, 400, { error: "Generate the composition first before rendering." });
    }

    const jobId = `job-${Date.now()}`;
    const job = {
      id: jobId,
      projectId: id,
      status: "running",
      logs: [],
      outputUrl: null,
      qaOutput: "",
      error: null,
    };
    JOBS.set(jobId, job);
    const log = (msg) => {
      job.logs.push(msg);
      if (job.logs.length > 400) job.logs.shift();
    };

    (async () => {
      try {
        let meta = {};
        if (fs.existsSync(path.join(pDir, "studio.json"))) {
          meta = JSON.parse(fs.readFileSync(path.join(pDir, "studio.json"), "utf-8"));
        }
        const style = getStyle(meta.styleId || "creator-explainer");
        const dur = meta.duration || 10;
        const silentMp4 = path.join(outDir, "render_silent.mp4");
        const finalMp4 = path.join(outDir, `${id}_Final.mp4`);

        log(`[1/4] Rendering HyperFrames composition (${dur}s)...\n`);
        await runCmd("hyperframes", ["render", editDir, "--output", silentMp4], ROOT, log);

        let mixAudio = null;
        if (withAudio) {
          log(`\n[2/4] Generating SFX + Music bed (${style.mood}, ${style.bpm} BPM)...\n`);
          const cuesPath = path.join(audioDir, "cues.json");
          const sfxScript = path.join(SKILLS_DIR, "vardaan-sound", "scripts", "sfx_music.py");
          const mixScript = path.join(SKILLS_DIR, "vardaan-sound", "scripts", "mix.py");
          if (fs.existsSync(cuesPath)) {
            await runCmd(
              "python3",
              [sfxScript, "--cues", cuesPath, "--dur", String(dur), "--out", audioDir, "--bpm", String(style.bpm), "--mood", style.mood],
              ROOT,
              log
            );
            const voWav = path.join(audioDir, "vo_full.wav");
            const sfxWav = path.join(audioDir, "sfx.wav");
            const musWav = path.join(audioDir, "music_raw.wav");
            const mixWav = path.join(audioDir, "mix.wav");
            const mixArgs = [
              mixScript,
              "--sfx",
              sfxWav,
              "--music",
              musWav,
              "--dur",
              String(dur),
              "--out",
              mixWav,
            ];
            if (fs.existsSync(voWav)) {
              mixArgs.push("--voice", voWav);
            } else if (meta.sourceFilePath && fs.existsSync(meta.sourceFilePath)) {
              const extractedVo = path.join(audioDir, "src_voice.wav");
              await runCmd("ffmpeg", ["-y", "-i", meta.sourceFilePath, "-vn", "-ar", "48000", "-ac", "2", extractedVo], ROOT, log);
              mixArgs.push("--voice", extractedVo);
            }
            await runCmd("python3", mixArgs, ROOT, log);
            if (fs.existsSync(mixWav)) mixAudio = mixWav;
          }
        }

        log(`\n[3/4] Finalizing Premiere-safe MP4 (${target})...\n`);
        const finalizeScript = path.join(SKILLS_DIR, "vardaan-fx", "scripts", "finalize.py");
        const finArgs = [finalizeScript, "--video", silentMp4, "--out", finalMp4, "--target", target];
        if (mixAudio) finArgs.push("--audio", mixAudio);
        await runCmd("python3", finArgs, ROOT, log);

        log(`\n[4/4] Running Vardaan QA...\n`);
        const qaScript = path.join(SKILLS_DIR, "vardaan-qa", "scripts", "qa.py");
        const qaLogs = [];
        try {
          await runCmd("python3", [qaScript, finalMp4, "--at", "1.0,3.0"], ROOT, (m) => {
            qaLogs.push(m);
            log(m);
          });
        } catch (qaErr) {
          log(`QA note: ${qaErr.message}\n`);
        }

        job.qaOutput = qaLogs.join("");
        job.outputUrl = `/projects/${id}/out/${encodeURIComponent(path.basename(finalMp4))}?t=${Date.now()}`;
        job.status = "done";
        log(`\nDONE -> ${finalMp4}\n`);
      } catch (err) {
        job.status = "error";
        job.error = err.message;
        log(`\nERROR: ${err.message}\n`);
      }
    })();

    return sendJson(res, 200, { ok: true, jobId });
  }

  if (req.method === "GET" && pathname.startsWith("/api/jobs/")) {
    const jobId = pathname.slice("/api/jobs/".length);
    const job = JOBS.get(jobId);
    if (!job) return sendJson(res, 404, { error: "Job not found" });
    return sendJson(res, 200, {
      id: job.id,
      status: job.status,
      logs: job.logs.join(""),
      outputUrl: job.outputUrl,
      qaOutput: job.qaOutput,
      error: job.error,
    });
  }

  return sendJson(res, 404, { error: "API route not found" });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }
    if (url.pathname.startsWith("/projects/")) {
      const rel = decodeURIComponent(url.pathname.slice("/projects/".length));
      if (rel.includes("..")) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      serveFile(req, res, path.join(PROJECTS_DIR, rel));
      return;
    }

    let reqPath = url.pathname === "/" ? "/index.html" : url.pathname;
    if (reqPath.includes("..")) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    serveFile(req, res, path.join(PUBLIC_DIR, reqPath));
  } catch (err) {
    console.error(err);
    sendJson(res, 500, { error: err.message });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Vardaan Studio running at http://127.0.0.1:${PORT}`);
});
