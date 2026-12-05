const state = {
  projectId: null,
  projectTitle: "Untitled Reel",
  styleId: "creator-explainer",
  aspect: "9:16",
  words: [],
  beats: [],
  sourceFilePath: null,
  duration: 10,
  playing: false,
  playStartedAt: 0,
  playOffset: 0,
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

async function api(path, options = {}) {
  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
}

function slugTitle(title) {
  return String(title || "untitled-reel")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || "untitled-reel";
}

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function setStatus(message, kind = "") {
  const status = $("#status-toast");
  status.textContent = message;
  status.className = `status-toast ${kind}`.trim();
  status.hidden = false;
  clearTimeout(setStatus.timer);
  setStatus.timer = setTimeout(() => {
    status.hidden = true;
  }, kind === "error" ? 7000 : 3600);
}

async function loadHealth() {
  try {
    const data = await api("/api/health");
    const tools = data.tools || {};
    $("#health").innerHTML = Object.entries(tools)
      .map(([name, ok]) => `<span class="health-item ${ok ? "ok" : "missing"}">${ok ? "●" : "○"} ${name}</span>`)
      .join("");
  } catch (err) {
    setStatus(err.message, "error");
  }
}

async function loadStyles() {
  const data = await api("/api/styles");
  $("#style-grid").innerHTML = data.styles
    .map(
      (style) => `
        <button class="style-card ${style.id === state.styleId ? "active" : ""}" data-style="${style.id}" title="${esc(style.description)}">
          <span class="style-icon" style="background:${esc(style.accent)}20;color:${esc(style.accent)}">${style.name.slice(0, 2).toUpperCase()}</span>
          <span class="style-copy">
            <strong>${esc(style.name)}</strong>
            <small>${esc(style.badge)}</small>
          </span>
        </button>`
    )
    .join("");
  $$(".style-card").forEach((button) => {
    button.addEventListener("click", () => {
      $$(".style-card").forEach((card) => card.classList.remove("active"));
      button.classList.add("active");
      state.styleId = button.dataset.style;
    });
  });
}

async function loadProjects() {
  const data = await api("/api/projects");
  const list = $("#project-list");
  if (!data.projects.length) {
    list.innerHTML = `<div class="empty-list">No projects yet</div>`;
    return;
  }
  list.innerHTML = data.projects
    .map(
      (project) => `
        <button class="project-item ${project.id === state.projectId ? "active" : ""}" data-project="${esc(project.id)}">
          <span>
            <strong>${esc(project.title)}</strong>
            <small>${esc(project.aspect)} · ${project.duration ? `${project.duration}s` : "new"}</small>
          </span>
          <span class="project-arrow">›</span>
        </button>`
    )
    .join("");
  $$(".project-item").forEach((item) => {
    item.addEventListener("click", () => openProject(item.dataset.project));
  });
}

async function openProject(projectId) {
  try {
    const data = await api(`/api/projects/${encodeURIComponent(projectId)}`);
    state.projectId = projectId;
    state.projectTitle = data.meta.title || projectId;
    state.styleId = data.meta.styleId || "creator-explainer";
    state.aspect = data.meta.aspect || "9:16";
    state.words = data.words || [];
    state.beats = data.meta.beats || [];
    state.sourceFilePath = data.meta.sourceFilePath || null;
    state.duration = data.meta.duration || 10;
    $("#project-title").value = state.projectTitle;
    $("#aspect-select").value = state.aspect;
    $("#script-input").value = data.meta.script || "";
    $("#prompt-input").value = data.meta.prompt || "";
    renderWords();
    renderBeats();
    await loadStyles();
    await loadProjects();
    if (data.previewUrl) loadPreview(data.previewUrl);
  } catch (err) {
    setStatus(err.message, "error");
  }
}

function newProject() {
  state.projectId = null;
  state.projectTitle = "Untitled Reel";
  state.styleId = "creator-explainer";
  state.aspect = "9:16";
  state.words = [];
  state.beats = [];
  state.sourceFilePath = null;
  state.duration = 10;
  $("#project-title").value = "Untitled Reel";
  $("#aspect-select").value = "9:16";
  $("#script-input").value = "";
  $("#prompt-input").value = "";
  $("#preview-frame").removeAttribute("src");
  $("#preview-empty").hidden = false;
  $("#scrubber").value = 0;
  $("#timecode").textContent = "0.00s / 0.00s";
  renderWords();
  renderBeats();
  loadStyles();
  loadProjects();
  setStatus("New project ready");
}

function selectTab(name) {
  $$(".tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === name));
  $$(".tab-panel").forEach((panel) => panel.classList.toggle("active", panel.id === `tab-${name}`));
}

async function planAndBuild() {
  const script = $("#script-input").value.trim();
  const prompt = $("#prompt-input").value.trim();
  if (!script) {
    setStatus("Paste a script or reel copy first", "error");
    selectTab("script");
    $("#script-input").focus();
    return;
  }

  const title = $("#project-title").value.trim() || "Untitled Reel";
  state.projectId = state.projectId || slugTitle(title);
  state.projectTitle = title;
  state.aspect = $("#aspect-select").value;
  setStatus("Planning storyboard...");

  try {
    const plan = await api("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        script,
        prompt,
        styleId: state.styleId,
        words: state.words,
        duration: state.duration,
      }),
    });
    state.words = plan.words;
    state.beats = plan.beats;
    renderWords();
    renderBeats();
    await generate();
  } catch (err) {
    setStatus(err.message, "error");
  }
}

async function generate() {
  setStatus("Generating edit...");
  try {
    const data = await api("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: state.projectId,
        title: $("#project-title").value.trim() || state.projectTitle,
        styleId: state.styleId,
        aspect: $("#aspect-select").value,
        script: $("#script-input").value.trim(),
        prompt: $("#prompt-input").value.trim(),
        words: state.words,
        beats: state.beats,
        sourceFilePath: state.sourceFilePath,
        customAccent: $("#custom-accent").value,
        showCaptions: $("#opt-captions").checked,
        showCards: $("#opt-cards").checked,
        showProgress: $("#opt-progress").checked,
      }),
    });
    state.projectId = data.projectId;
    state.duration = data.duration;
    state.words = data.words;
    state.beats = data.beats;
    renderWords();
    renderBeats();
    loadPreview(data.previewUrl);
    loadProjects();
    setStatus("Preview generated");
  } catch (err) {
    setStatus(err.message, "error");
  }
}

function loadPreview(url) {
  state.playing = false;
  state.playOffset = 0;
  $("#preview-empty").hidden = true;
  const frame = $("#preview-frame");
  frame.src = url;
  frame.onload = () => {
    try {
      frame.contentWindow.postMessage({ type: "seek", time: 0 }, "*");
    } catch {}
    $("#scrubber").max = state.duration;
    $("#timecode").textContent = `0.00s / ${state.duration.toFixed(2)}s`;
    resizePreview();
  };
}

function resizePreview() {
  const shell = $("#stage-frame-wrap");
  const frame = $("#preview-frame");
  const ratios = {
    "9:16": [1080, 1920],
    "16:9": [1920, 1080],
    "1:1": [1080, 1080],
    "4:5": [1080, 1350],
  };
  const [width, height] = ratios[state.aspect] || ratios["9:16"];
  shell.style.aspectRatio = `${width} / ${height}`;
  frame.style.width = `${width}px`;
  frame.style.height = `${height}px`;

  requestAnimationFrame(() => {
    const scale = Math.min(shell.clientWidth / width, shell.clientHeight / height);
    frame.style.transform = `scale(${scale})`;
  });
}

function renderWords() {
  $("#words-count").textContent = `${state.words.length} words`;
  $("#words-table").innerHTML = state.words.length
    ? state.words
        .map(
          ([word, start, end], index) => `
            <div class="word-row" data-word-index="${index}">
              <input class="word-text" value="${esc(word)}" aria-label="Word" />
              <input class="word-time" type="number" value="${Number(start).toFixed(2)}" step="0.01" aria-label="Start" />
              <input class="word-time" type="number" value="${Number(end).toFixed(2)}" step="0.01" aria-label="End" />
            </div>`
        )
        .join("")
    : `<div class="empty-list">Add or paste a script to generate transcript timings.</div>`;

  $$(".word-row").forEach((row) => {
    const index = Number(row.dataset.wordIndex);
    const inputs = row.querySelectorAll("input");
    inputs.forEach((input) => {
      input.addEventListener("change", () => {
        state.words[index] = [
          inputs[0].value,
          Number(inputs[1].value),
          Number(inputs[2].value),
        ];
      });
    });
  });
}

function renderBeats() {
  $("#beats-count").textContent = `${state.beats.length} beats`;
  $("#beats-list").innerHTML = state.beats.length
    ? state.beats
        .map(
          (beat, index) => `
            <article class="beat-card" data-beat-index="${index}">
              <div class="beat-head">
                <label>Beat ${index + 1}</label>
                <select class="beat-type">
                  ${["hook", "card", "stat", "callout", "cta"].map((type) => `<option ${beat.type === type ? "selected" : ""}>${type}</option>`).join("")}
                </select>
                <input class="beat-start" type="number" value="${Number(beat.start).toFixed(2)}" step="0.01" />
                <input class="beat-end" type="number" value="${Number(beat.end).toFixed(2)}" step="0.01" />
              </div>
              <input class="beat-hero" value="${esc(beat.hero)}" aria-label="Headline" />
              <textarea class="beat-line" rows="2" aria-label="Caption">${esc(beat.line)}</textarea>
              <div class="beat-foot">
                <input class="beat-sfx" value="${esc(beat.sfx)}" aria-label="SFX" />
                <label class="check-inline"><input class="beat-zoom" type="checkbox" ${beat.zoom ? "checked" : ""} /> Camera zoom</label>
              </div>
            </article>`
        )
        .join("")
    : `<div class="empty-list">Storyboard beats will appear after planning.</div>`;

  $$(".beat-card").forEach((card) => {
    const index = Number(card.dataset.beatIndex);
    card.querySelectorAll("input, select, textarea").forEach((input) => {
      input.addEventListener("change", () => {
        const beat = state.beats[index];
        beat.type = card.querySelector(".beat-type").value;
        beat.start = Number(card.querySelector(".beat-start").value);
        beat.end = Number(card.querySelector(".beat-end").value);
        beat.hero = card.querySelector(".beat-hero").value;
        beat.line = card.querySelector(".beat-line").value;
        beat.sfx = card.querySelector(".beat-sfx").value;
        beat.zoom = card.querySelector(".beat-zoom").checked;
      });
    });
  });
}

async function startUpload(file) {
  if (!file) return;
  const title = $("#project-title").value.trim() || "Untitled Reel";
  state.projectId = state.projectId || slugTitle(title);
  $("#upload-status").innerHTML = `<strong>Uploading ${esc(file.name)}...</strong>`;
  const url = `/api/upload?projectId=${encodeURIComponent(state.projectId)}&filename=${encodeURIComponent(file.name)}`;
  const response = await fetch(url, { method: "POST", body: file });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Upload failed");
  state.sourceFilePath = data.filePath;
  $("#upload-status").innerHTML = `<strong>${esc(file.name)}</strong><span>${data.probe.width || "?"}×${data.probe.height || "?"} · ${data.probe.duration || "?"}s</span>`;
  $("#upload-actions").hidden = false;
  setStatus("Media uploaded");
  return data;
}

async function transcribe() {
  if (!state.sourceFilePath) return;
  setStatus("Transcribing media...");
  try {
    const data = await api("/api/transcribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ filePath: state.sourceFilePath, projectId: state.projectId }),
    });
    state.words = data.words;
    if (data.text) $("#script-input").value = data.text;
    renderWords();
    setStatus("Transcript complete");
  } catch (err) {
    setStatus(err.message, "error");
  }
}

async function generateTTS() {
  const script = $("#script-input").value.trim();
  if (!script) {
    setStatus("Paste a script before generating voiceover", "error");
    return;
  }
  state.projectId = state.projectId || slugTitle($("#project-title").value || "Untitled Reel");
  setStatus("Generating local voiceover...");
  try {
    const data = await api("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ script, projectId: state.projectId }),
    });
    state.duration = data.duration;
    setStatus(`Voiceover generated · ${data.duration.toFixed(1)}s`);
  } catch (err) {
    setStatus(err.message, "error");
  }
}

function frameTimeline() {
  try {
    const frame = $("#preview-frame");
    const timeline = frame.contentWindow?.__timelines?.main;
    if (!timeline) return null;
    return timeline;
  } catch {
    return null;
  }
}

function seekPreview(time) {
  state.playOffset = Number(time);
  $("#timecode").textContent = `${state.playOffset.toFixed(2)}s / ${state.duration.toFixed(2)}s`;
  const timeline = frameTimeline();
  if (timeline) timeline.seek(state.playOffset);
  const frame = $("#preview-frame");
  frame.contentWindow?.postMessage({ type: "seek", time: state.playOffset }, "*");
}

function playPreview() {
  const timeline = frameTimeline();
  if (timeline) {
    if (state.playing) {
      timeline.pause();
      state.playing = false;
      $("#btn-play").textContent = "Play";
      return;
    }
    state.playing = true;
    state.playStartedAt = performance.now();
    state.playOffset = Number($("#scrubber").value);
    timeline.seek(state.playOffset);
    timeline.play();
  } else {
    if (state.playing) {
      state.playing = false;
      $("#btn-play").textContent = "Play";
      return;
    }
    state.playing = true;
    state.playStartedAt = performance.now();
  }
  $("#btn-play").textContent = "Pause";

  clearInterval(playPreview.timer);
  playPreview.timer = setInterval(() => {
    if (!state.playing) return;
    const elapsed = (performance.now() - state.playStartedAt) / 1000;
    const time = frameTimeline()?.time() ?? state.playOffset + elapsed;
    const next = Math.min(time, state.duration);
    $("#scrubber").value = next;
    $("#timecode").textContent = `${next.toFixed(2)}s / ${state.duration.toFixed(2)}s`;
    if (next >= state.duration) {
      state.playing = false;
      $("#btn-play").textContent = "Play";
      clearInterval(playPreview.timer);
    }
  }, 60);
}

async function startRender() {
  if (!state.projectId) {
    setStatus("Generate a preview before rendering", "error");
    return;
  }
  selectTab("render");
  $("#render-logs").textContent = "Starting render...\n";
  $("#final-video-card").hidden = true;
  try {
    const data = await api("/api/render", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: state.projectId,
        withAudio: $("#opt-audio").checked,
        target: $("#render-target").value,
      }),
    });
    pollJob(data.jobId);
  } catch (err) {
    $("#render-logs").textContent = `ERROR: ${err.message}`;
  }
}

async function pollJob(jobId) {
  const timer = setInterval(async () => {
    try {
      const data = await api(`/api/jobs/${encodeURIComponent(jobId)}`);
      $("#render-logs").textContent = data.logs || "Rendering...";
      if (data.status === "done") {
        clearInterval(timer);
        const player = $("#final-video-player");
        const download = $("#download-mp4");
        player.src = data.outputUrl;
        download.href = data.outputUrl;
        $("#final-video-card").hidden = false;
        setStatus("Final video ready");
      } else if (data.status === "error") {
        clearInterval(timer);
        setStatus(data.error || "Render failed", "error");
      }
    } catch (err) {
      clearInterval(timer);
      setStatus(err.message, "error");
    }
  }, 1000);
}

function setupEvents() {
  $$(".tab").forEach((tab) => tab.addEventListener("click", () => selectTab(tab.dataset.tab)));
  $("#btn-new-project").addEventListener("click", newProject);
  $("#btn-plan-build").addEventListener("click", planAndBuild);
  $("#btn-generate").addEventListener("click", planAndBuild);
  $("#btn-apply-words").addEventListener("click", () => {
    generate();
  });
  $("#btn-apply-beats").addEventListener("click", () => {
    generate();
  });
  $("#btn-tts").addEventListener("click", generateTTS);
  $("#btn-transcribe").addEventListener("click", transcribe);
  $("#btn-render").addEventListener("click", startRender);
  $("#btn-render-final").addEventListener("click", startRender);
  $("#btn-play").addEventListener("click", playPreview);
  $("#btn-restart").addEventListener("click", () => seekPreview(0));
  $("#scrubber").addEventListener("input", (event) => seekPreview(event.target.value));

  const upload = $("#upload-zone");
  const input = $("#file-input");
  upload.addEventListener("click", () => input.click());
  upload.addEventListener("dragover", (event) => {
    event.preventDefault();
    upload.classList.add("drag");
  });
  upload.addEventListener("dragleave", () => upload.classList.remove("drag"));
  upload.addEventListener("drop", (event) => {
    event.preventDefault();
    upload.classList.remove("drag");
    startUpload(event.dataTransfer.files[0]).catch((err) => setStatus(err.message, "error"));
  });
  input.addEventListener("change", () => {
    startUpload(input.files[0]).catch((err) => setStatus(err.message, "error"));
  });

  $("#project-title").addEventListener("change", (event) => {
    state.projectTitle = event.target.value;
  });
  $("#aspect-select").addEventListener("change", (event) => {
    state.aspect = event.target.value;
    resizePreview();
  });
  $("#script-input").addEventListener("input", (event) => {
    const count = event.target.value.trim() ? event.target.value.trim().split(/\s+/).length : 0;
    $("#script-count").textContent = `${count} ${count === 1 ? "word" : "words"}`;
  });
  window.addEventListener("resize", resizePreview);
}

setupEvents();
loadHealth();
loadStyles();
loadProjects();
renderWords();
renderBeats();
