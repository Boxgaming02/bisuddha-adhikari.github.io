/* NEB Study Hub — Main Application Logic
 * No AI APIs, no API keys, no window.claude, no backend.
 * All data stays in browser localStorage.
 */
(function () {
  "use strict";

  const {
    BOOKS,
    SUBJECT_LIST,
    LANGUAGES,
    ANSWER_STYLES,
    QUICK_STARTERS,
    STARTER_FLASHCARDS
  } = window.NEB_DATA;

  const { buildStudyPlan, fmtH, toDateString } = window.NEB_PLANNER;

  const STORAGE_KEY = "neb_study_hub_state_v1";
  const CHAPTERS_KEY = "chapters"; // preserved verbatim from study-assistant.html

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const prefersDark = () =>
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const uid = () =>
    "card-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);

  function defaultState() {
    return {
      prefs: {
        theme: null, // null = follow system preference
        videoPaused: prefersReducedMotion(),
        activeTab: "p-ask",
        grade: "12",
        lang: "en-US", // default English, changeable anytime
        answerStyle: "quick"
      },
      planner: {
        subjects: [],
        daily: 2,
        wdays: [1, 2, 3, 4, 5], // Mon-Fri checked, Sat-Sun off
        start: ""
      },
      flashcards: {
        cards: STARTER_FLASHCARDS.map(c => ({ ...c })),
        known: 0
      }
    };
  }

  let state = defaultState();
  let ticks = {}; // stored under legacy key 'chapters' as { [sub + chapter]: boolean }

  function loadAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          const def = defaultState();
          state = {
            prefs: { ...def.prefs, ...(parsed.prefs || {}) },
            planner: {
              subjects: Array.isArray(parsed.planner && parsed.planner.subjects)
                ? parsed.planner.subjects
                : [],
              daily: Number(parsed.planner && parsed.planner.daily) > 0
                ? Number(parsed.planner.daily)
                : 2,
              wdays: Array.isArray(parsed.planner && parsed.planner.wdays)
                ? parsed.planner.wdays.map(Number)
                : [1, 2, 3, 4, 5],
              start: (parsed.planner && typeof parsed.planner.start === "string")
                ? parsed.planner.start
                : ""
            },
            flashcards: {
              cards: Array.isArray(parsed.flashcards && parsed.flashcards.cards)
                ? parsed.flashcards.cards
                : def.flashcards.cards,
              known: Math.max(0, Number(parsed.flashcards && parsed.flashcards.known) || 0)
            }
          };
        }
      }
    } catch {
      state = defaultState();
    }

    try {
      const rawTicks = localStorage.getItem(CHAPTERS_KEY);
      const parsedTicks = rawTicks ? JSON.parse(rawTicks) : {};
      ticks = parsedTicks && typeof parsedTicks === "object" ? parsedTicks : {};
    } catch {
      ticks = {};
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  function saveTicks() {
    try {
      localStorage.setItem(CHAPTERS_KEY, JSON.stringify(ticks));
      return true;
    } catch {
      return false;
    }
  }

  /* ===== Toast helper ===== */
  let toastTimer = null;
  let toastUndoHandler = null;
  function showToast(text, undoFn = null) {
    const toast = $("#toast");
    const undoBtn = $("#toastUndo");
    $("#toastText").textContent = text;
    toastUndoHandler = undoFn;
    undoBtn.hidden = !undoFn;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
      toastUndoHandler = null;
    }, undoFn ? 5000 : 2800);
  }
  $("#toastUndo").onclick = () => {
    if (toastUndoHandler) {
      const fn = toastUndoHandler;
      toastUndoHandler = null;
      fn();
    }
    $("#toast").hidden = true;
    clearTimeout(toastTimer);
  };

  /* ===== Theme & Ocean Video ===== */
  function effectiveTheme() {
    if (state.prefs.theme === "dark" || state.prefs.theme === "light") {
      return state.prefs.theme;
    }
    return prefersDark() ? "dark" : "light";
  }

  function applyTheme() {
    const theme = effectiveTheme();
    document.documentElement.setAttribute("data-theme", theme);
    const isDark = theme === "dark";
    $("#themeToggle").setAttribute("aria-pressed", String(isDark));
    $("#themeIcon").innerHTML = isDark ? "&#9728;" : "&#9790;";
    $("#themeLabel").textContent = isDark ? "Light mode" : "Dark mode";
  }

  $("#themeToggle").onclick = () => {
    state.prefs.theme = effectiveTheme() === "dark" ? "light" : "dark";
    saveState();
    applyTheme();
  };

  if (window.matchMedia) {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) {
      mq.addEventListener("change", () => {
        if (!state.prefs.theme) applyTheme();
      });
    }
  }

  const oceanVideo = $("#oceanVideo");
  function applyVideoState() {
    const paused = !!state.prefs.videoPaused;
    document.body.classList.toggle("ocean-paused", paused);
    $("#videoToggle").setAttribute("aria-pressed", String(paused));
    $("#videoIcon").innerHTML = paused ? "&#9654;" : "&#10074;&#10074;";
    $("#videoLabel").textContent = paused ? "Play ocean" : "Pause ocean";

    if (oceanVideo && !prefersReducedMotion()) {
      if (paused) {
        oceanVideo.pause();
      } else {
        const p = oceanVideo.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
    }
  }

  if (oceanVideo) {
    oceanVideo.addEventListener("canplay", () => {
      oceanVideo.classList.add("is-ready");
    });
    oceanVideo.addEventListener("error", () => {
      oceanVideo.classList.remove("is-ready");
    });
  }

  $("#videoToggle").onclick = () => {
    state.prefs.videoPaused = !state.prefs.videoPaused;
    saveState();
    applyVideoState();
  };

  /* ===== Tabs ===== */
  function setActiveTab(panelId, focusPanel = false) {
    const valid = ["p-ask", "p-plan", "p-cards", "p-chapters"];
    const target = valid.includes(panelId) ? panelId : "p-ask";
    $$(".tab").forEach(btn => {
      const active = btn.dataset.panel === target;
      btn.setAttribute("aria-selected", String(active));
      btn.tabIndex = active ? 0 : -1;
    });
    $$(".panel").forEach(panel => {
      panel.hidden = panel.id !== target;
    });
    state.prefs.activeTab = target;
    saveState();
    if (focusPanel) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  $$(".tab").forEach((btn, i, list) => {
    btn.onclick = () => setActiveTab(btn.dataset.panel);
    btn.onkeydown = e => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        const next = list[(i + 1) % list.length];
        next.focus();
        setActiveTab(next.dataset.panel);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const prev = list[(i - 1 + list.length) % list.length];
        prev.focus();
        setActiveTab(prev.dataset.panel);
      }
    };
  });

  /* ===== Populate Shared Datalist ===== */
  const subjectSuggestions = $("#subjectSuggestions");
  SUBJECT_LIST.forEach(sub => {
    const opt = document.createElement("option");
    opt.value = sub;
    subjectSuggestions.append(opt);
  });

  /* ===== 1. Question Helper ===== */
  const askGrade = $("#askGrade");
  const askLang = $("#askLang");
  const askSubject = $("#askSubject");
  const askSubjectCustom = $("#askSubjectCustom");
  const askChapter = $("#askChapter");
  const askChapterCustom = $("#askChapterCustom");
  const askStyle = $("#askStyle");
  const askQ = $("#askQ");
  const promptOut = $("#promptOut");
  const promptMeta = $("#promptMeta");
  const copyMsg = $("#copyMsg");

  function initQuestionHelperOptions() {
    // Subject dropdown
    askSubject.textContent = "";
    const anySub = document.createElement("option");
    anySub.value = "";
    anySub.textContent = "Not specified";
    askSubject.append(anySub);

    SUBJECT_LIST.forEach(sub => {
      const opt = document.createElement("option");
      opt.value = sub;
      opt.textContent = sub;
      askSubject.append(opt);
    });

    const other = document.createElement("option");
    other.value = "__custom__";
    other.textContent = "Other / custom subject…";
    askSubject.append(other);

    // Answer style dropdown
    askStyle.textContent = "";
    Object.entries(ANSWER_STYLES).forEach(([key, meta]) => {
      const opt = document.createElement("option");
      opt.value = key;
      opt.textContent = meta.label;
      askStyle.append(opt);
    });

    // Starter chips
    const chipWrap = $("#starterChips");
    chipWrap.textContent = "";
    QUICK_STARTERS.forEach(st => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = st.label;
      b.onclick = () => {
        const cur = askQ.value.trim();
        askQ.value = cur ? `${st.text}${cur}` : st.text;
        askQ.focus();
        updatePrompt();
      };
      chipWrap.append(b);
    });
  }

  function syncChapterPicker(preserveValue = "") {
    const grade = askGrade.value;
    const subVal = askSubject.value;
    const isCustomSub = subVal === "__custom__";
    askSubjectCustom.hidden = !isCustomSub;

    const hasBookChapters = grade === "12" && !!BOOKS[subVal];
    askChapter.hidden = !hasBookChapters;
    askChapterCustom.hidden = hasBookChapters;

    if (hasBookChapters) {
      askChapter.textContent = "";
      const anyCh = document.createElement("option");
      anyCh.value = "";
      anyCh.textContent = "Any / not specified";
      askChapter.append(anyCh);
      BOOKS[subVal].forEach(ch => {
        const opt = document.createElement("option");
        opt.value = ch;
        opt.textContent = ch;
        askChapter.append(opt);
      });
      if (preserveValue && BOOKS[subVal].includes(preserveValue)) {
        askChapter.value = preserveValue;
      }
    }
  }

  function getSelectedSubjectText() {
    if (askSubject.value === "__custom__") {
      return askSubjectCustom.value.trim() || "Not specified";
    }
    return askSubject.value || "Not specified";
  }

  function getSelectedChapterText() {
    if (!askChapter.hidden) {
      return askChapter.value || "Not specified";
    }
    return askChapterCustom.value.trim() || "Not specified";
  }

  function buildPromptText() {
    const grade = askGrade.value || "12";
    const langKey = askLang.value || "en-US";
    const langInfo = LANGUAGES[langKey] || LANGUAGES["en-US"];
    const styleInfo = ANSWER_STYLES[askStyle.value] || ANSWER_STYLES.quick;
    const subject = getSelectedSubjectText();
    const chapter = getSelectedChapterText();
    const question = askQ.value.trim();

    const lines = [
      `You are a patient, easy-to-understand study tutor for students in Nepal following the NEB (National Examinations Board) syllabus (Grade 11 and Grade 12, with Grade 12 as the main focus).`,
      ``,
      `Curriculum: NEB Grade ${grade}`,
      `Subject: ${subject}`,
      `Chapter: ${chapter}`,
      `Preferred language: ${langInfo.name}. ${langInfo.scriptNote}`,
      `Note: I may write my question in English, Nepali, or Hindi. Stay aligned with the NEB Grade ${grade} syllabus and clearly mention if a concept goes beyond it.`,
      ``,
      `Answer style (${styleInfo.label}):`,
      `${styleInfo.instruction}`,
      ``,
      `Student question:`,
      question || "[Type or speak your question above]"
    ];
    return lines.join("\n");
  }

  function updatePrompt() {
    const text = buildPromptText();
    promptOut.textContent = text;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    promptMeta.textContent = `${words} words · ${LANGUAGES[askLang.value].short}`;
  }

  askGrade.onchange = () => {
    state.prefs.grade = askGrade.value;
    saveState();
    syncChapterPicker();
    updatePrompt();
  };

  askLang.onchange = () => {
    state.prefs.lang = askLang.value;
    saveState();
    copyMsg.textContent = "";
    updatePrompt();
  };

  askSubject.onchange = () => {
    syncChapterPicker();
    updatePrompt();
  };

  askSubjectCustom.oninput = updatePrompt;
  askChapter.onchange = updatePrompt;
  askChapterCustom.oninput = updatePrompt;
  askStyle.onchange = () => {
    state.prefs.answerStyle = askStyle.value;
    saveState();
    updatePrompt();
  };
  askQ.oninput = () => {
    copyMsg.textContent = "";
    updatePrompt();
  };

  $("#askClear").onclick = () => {
    askQ.value = "";
    askChapterCustom.value = "";
    if (!askChapter.hidden) askChapter.value = "";
    copyMsg.textContent = "";
    $("#micMsg").textContent = "";
    updatePrompt();
    askQ.focus();
  };

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // fall through to textarea fallback
      }
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  $("#copyPrompt").onclick = async () => {
    const text = buildPromptText();
    const ok = await copyText(text);
    if (ok) {
      copyMsg.textContent = "Prompt copied! Paste it into any AI app.";
      copyMsg.className = "status-note ok-text";
      const btn = $("#copyPrompt");
      const old = btn.textContent;
      btn.textContent = "Copied!";
      setTimeout(() => { btn.textContent = old; }, 1600);
    } else {
      copyMsg.textContent = "Could not auto-copy. Select the prompt text above and copy manually.";
      copyMsg.className = "status-note warn-text";
    }
  };

  // Voice input (Web Speech API) — fills question box only, never calls AI
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micBtn = $("#micBtn");
  const micMsg = $("#micMsg");
  if (SR) {
    micBtn.hidden = false;
    let rec = null;
    let listening = false;
    micBtn.onclick = () => {
      if (listening) {
        if (rec) rec.stop();
        return;
      }
      try {
        rec = new SR();
        rec.lang = askLang.value;
        rec.interimResults = false;
        rec.maxAlternatives = 1;
        rec.onresult = e => {
          const transcript = Array.from(e.results)
            .map(r => r[0].transcript)
            .join(" ")
            .trim();
          if (transcript) {
            const existing = askQ.value.trim();
            askQ.value = existing ? `${existing} ${transcript}` : transcript;
            updatePrompt();
            micMsg.textContent = `Heard (${LANGUAGES[askLang.value].short}): added to your question.`;
          }
        };
        rec.onerror = e => {
          if (["not-allowed", "audio-capture", "service-not-allowed"].includes(e.error)) {
            micMsg.textContent = "Microphone access is unavailable here. Please type your question instead.";
            micBtn.hidden = true;
          } else {
            micMsg.textContent = "Didn’t catch that. Try again or type your question.";
          }
        };
        rec.onend = () => {
          listening = false;
          micBtn.textContent = "Speak question";
        };
        listening = true;
        micBtn.textContent = "Stop listening";
        micMsg.textContent = `Listening in ${LANGUAGES[askLang.value].short}…`;
        rec.start();
      } catch {
        listening = false;
        micBtn.textContent = "Speak question";
        micMsg.textContent = "Voice input could not start here. Please type your question instead.";
      }
    };
  }

  /* ===== 2. Study Planner ===== */
  const rowsWrap = $("#rows");
  const dailyInput = $("#daily");
  const startInput = $("#start");
  const planMsg = $("#planMsg");
  const planSummary = $("#planSummary");
  const planWarnings = $("#planWarnings");
  const planOut = $("#planOut");

  function addPlannerRow(s = {}) {
    const row = document.createElement("div");
    row.className = "plan-row";

    const nameIn = document.createElement("input");
    nameIn.className = "n";
    nameIn.type = "text";
    nameIn.placeholder = "Subject (e.g. Physics)";
    nameIn.setAttribute("list", "subjectSuggestions");
    nameIn.setAttribute("aria-label", "Subject");
    nameIn.value = s.name || "";

    const dateIn = document.createElement("input");
    dateIn.className = "d";
    dateIn.type = "date";
    dateIn.setAttribute("aria-label", "Exam date");
    dateIn.value = s.exam || "";

    const hoursIn = document.createElement("input");
    hoursIn.className = "h";
    hoursIn.type = "number";
    hoursIn.min = "0.5";
    hoursIn.step = "0.5";
    hoursIn.placeholder = "Hours";
    hoursIn.setAttribute("aria-label", "Hours needed");
    hoursIn.value = s.hours !== undefined && s.hours !== "" ? s.hours : "";

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn-secondary remove-btn";
    removeBtn.setAttribute("aria-label", "Remove subject");
    removeBtn.textContent = "×";
    removeBtn.onclick = () => {
      row.remove();
      if (!$$("#rows .plan-row").length) addPlannerRow();
      persistPlannerInputs();
    };

    [nameIn, dateIn, hoursIn].forEach(el => {
      el.addEventListener("change", persistPlannerInputs);
    });

    row.append(nameIn, dateIn, hoursIn, removeBtn);
    rowsWrap.append(row);
  }

  function readPlannerRows() {
    const subs = [];
    let hasPartial = false;
    $$("#rows .plan-row").forEach(row => {
      const name = row.querySelector(".n").value.trim();
      const exam = row.querySelector(".d").value;
      const raw = row.querySelector(".h").value;
      const hours = parseFloat(raw);
      if (!name && !exam && !raw) return;
      if (!name || !exam || !(hours > 0)) {
        hasPartial = true;
        return;
      }
      subs.push({ name, exam, hours });
    });
    return { subs, hasPartial };
  }

  function getSelectedWeekdays() {
    return $$("#wd input:checked").map(i => Number(i.value));
  }

  function persistPlannerInputs() {
    const allRows = $$("#rows .plan-row")
      .map(row => ({
        name: row.querySelector(".n").value.trim(),
        exam: row.querySelector(".d").value,
        hours: row.querySelector(".h").value
      }))
      .filter(r => r.name || r.exam || r.hours);
    state.planner.subjects = allRows;
    state.planner.daily = parseFloat(dailyInput.value) || 2;
    state.planner.wdays = getSelectedWeekdays();
    state.planner.start = startInput.value || "";
    saveState();
  }

  function renderPlannerFromState(autoBuild = false) {
    rowsWrap.textContent = "";
    const saved = state.planner.subjects;
    if (saved.length) {
      saved.forEach(s => addPlannerRow(s));
    } else {
      addPlannerRow();
      addPlannerRow();
    }
    dailyInput.value = state.planner.daily || 2;
    startInput.value = state.planner.start || "";
    $$("#wd input").forEach(cb => {
      cb.checked = state.planner.wdays.includes(Number(cb.value));
    });

    if (autoBuild) {
      const { subs, hasPartial } = readPlannerRows();
      if (subs.length && !hasPartial) {
        runPlanner(false);
      } else {
        planSummary.hidden = true;
        planWarnings.textContent = "";
        planOut.textContent = "";
      }
    }
  }

  function runPlanner(saveFirst = true) {
    planMsg.textContent = "";
    planWarnings.textContent = "";
    planOut.textContent = "";
    planSummary.hidden = true;

    const { subs, hasPartial } = readPlannerRows();
    if (hasPartial) {
      planMsg.textContent = "Fill in the name, exam date and hours for each subject, or remove the row.";
      return;
    }
    const daily = parseFloat(dailyInput.value);
    const wdays = getSelectedWeekdays();
    const start = startInput.value;

    if (saveFirst) {
      persistPlannerInputs();
    }

    const plan = buildStudyPlan({ subs, daily, wdays, start });
    if (!plan.ok) {
      planMsg.textContent = plan.error;
      return;
    }

    // Summary strip
    const unfitHours = Math.round(plan.unscheduled.reduce((sum, u) => sum + u.left, 0) * 100) / 100;
    planSummary.textContent = "";
    const stats = [
      { label: "Total needed", value: fmtH(plan.totalRequested), warn: false },
      { label: "Scheduled", value: fmtH(plan.totalPlanned), warn: false },
      { label: "Study days", value: String(plan.days.length), warn: false },
      { label: "Won’t fit", value: fmtH(unfitHours), warn: unfitHours > 0.05 }
    ];
    stats.forEach(st => {
      const tile = document.createElement("div");
      tile.className = "stat-tile" + (st.warn ? " is-warn" : "");
      const lbl = document.createElement("span");
      lbl.className = "stat-label";
      lbl.textContent = st.label;
      const val = document.createElement("span");
      val.className = "stat-val";
      val.textContent = st.value;
      tile.append(lbl, val);
      planSummary.append(tile);
    });
    planSummary.hidden = false;

    // Warnings
    plan.warnings.forEach(msg => {
      const div = document.createElement("div");
      div.className = "warning-banner";
      div.textContent = msg;
      planWarnings.append(div);
    });

    // Day-by-day timetable
    const fmtDate = new Intl.DateTimeFormat(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
    plan.days.forEach(day => {
      const sec = document.createElement("section");
      sec.className = "day-card";

      const head = document.createElement("div");
      head.className = "day-card-head";
      const h = document.createElement("h3");
      h.textContent = fmtDate.format(day.date);
      const total = document.createElement("span");
      total.className = "muted small";
      total.textContent = `${fmtH(day.totalHours)} total`;
      head.append(h, total);
      sec.append(head);

      day.entries.forEach(entry => {
        const item = document.createElement("div");
        item.className = "day-item";
        const row = document.createElement("div");
        row.className = "day-item-row";
        const nm = document.createElement("span");
        nm.textContent = entry.name;
        const hrs = document.createElement("span");
        hrs.textContent = fmtH(entry.hours);
        row.append(nm, hrs);

        const track = document.createElement("div");
        track.className = "progress-track";
        const fill = document.createElement("div");
        fill.className = "progress-fill";
        fill.style.width = `${entry.pctOfDaily}%`;
        track.append(fill);

        item.append(row, track);
        sec.append(item);
      });

      planOut.append(sec);
    });

    if (!plan.days.length && !plan.warnings.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "Nothing to schedule.";
      planOut.append(empty);
    }
  }

  $("#addRow").onclick = () => addPlannerRow();
  $("#clearPlan").onclick = () => {
    const prev = state.planner.subjects.slice();
    state.planner.subjects = [];
    saveState();
    renderPlannerFromState(false);
    planSummary.hidden = true;
    planWarnings.textContent = "";
    planOut.textContent = "";
    planMsg.textContent = "";
    if (prev.length) {
      showToast("Cleared planner subjects.", () => {
        state.planner.subjects = prev;
        saveState();
        renderPlannerFromState(true);
      });
    }
  };
  dailyInput.addEventListener("change", persistPlannerInputs);
  startInput.addEventListener("change", persistPlannerInputs);
  $$("#wd input").forEach(cb => cb.addEventListener("change", persistPlannerInputs));
  $("#build").onclick = () => runPlanner(true);

  /* ===== 3. Flashcards ===== */
  let reviewQueue = [];
  let reviewIdx = 0;
  let showingAnswer = false;
  let editingCardId = null;

  const fcFilterGrade = $("#fcFilterGrade");
  const fcFilterSubject = $("#fcFilterSubject");
  const fcFilterDeck = $("#fcFilterDeck");
  const fcSearch = $("#fcSearch");
  const flashBtn = $("#flash");
  const flashSide = $("#flashSide");
  const flashText = $("#flashText");
  const flashHint = $("#flashHint");
  const cardCount = $("#cardCount");
  const cardTags = $("#cardTags");
  const cardBtns = $("#cardBtns");
  const knownCount = $("#knownCount");
  const reviewMsg = $("#reviewMsg");

  function syncFlashcardFilterOptions() {
    const cards = state.flashcards.cards;
    const prevSub = fcFilterSubject.value || "all";
    const prevDeck = fcFilterDeck.value || "all";

    const subjects = [...new Set(cards.map(c => c.subject).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    fcFilterSubject.textContent = "";
    const allSub = document.createElement("option");
    allSub.value = "all";
    allSub.textContent = "All subjects";
    fcFilterSubject.append(allSub);
    subjects.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s;
      opt.textContent = s;
      fcFilterSubject.append(opt);
    });
    fcFilterSubject.value = subjects.includes(prevSub) ? prevSub : "all";

    const decks = [...new Set(cards.map(c => c.deck).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    fcFilterDeck.textContent = "";
    const allDeck = document.createElement("option");
    allDeck.value = "all";
    allDeck.textContent = "All decks";
    fcFilterDeck.append(allDeck);
    decks.forEach(d => {
      const opt = document.createElement("option");
      opt.value = d;
      opt.textContent = d;
      fcFilterDeck.append(opt);
    });
    fcFilterDeck.value = decks.includes(prevDeck) ? prevDeck : "all";
  }

  function getFilteredCards() {
    const g = fcFilterGrade.value;
    const s = fcFilterSubject.value;
    const d = fcFilterDeck.value;
    const q = fcSearch.value.trim().toLowerCase();

    return state.flashcards.cards.filter(c => {
      if (g !== "all" && String(c.grade) !== g) return false;
      if (s !== "all" && c.subject !== s) return false;
      if (d !== "all" && (c.deck || "") !== d) return false;
      if (q) {
        const hay = `${c.front} ${c.back} ${c.subject} ${c.deck || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function rebuildReviewQueue(keepOrder = false) {
    const filtered = getFilteredCards();
    if (keepOrder && reviewQueue.length) {
      const allowed = new Set(filtered.map(c => c.id));
      reviewQueue = reviewQueue.filter(id => allowed.has(id));
      filtered.forEach(c => {
        if (!reviewQueue.includes(c.id)) reviewQueue.push(c.id);
      });
    } else {
      reviewQueue = filtered.map(c => c.id);
      reviewIdx = 0;
    }
    if (reviewIdx >= reviewQueue.length) reviewIdx = 0;
    showingAnswer = false;
    renderCurrentCard();
    renderFlashcardList(filtered);
  }

  function renderCurrentCard() {
    knownCount.textContent = String(state.flashcards.known);
    const id = reviewQueue[reviewIdx];
    const card = state.flashcards.cards.find(c => c.id === id);

    cardTags.textContent = "";
    if (!card) {
      cardCount.textContent = "0 cards in this view";
      cardBtns.hidden = true;
      flashBtn.classList.remove("is-back");
      flashSide.textContent = "NO CARDS";
      flashText.textContent = state.flashcards.cards.length
        ? "No flashcards match your filter. Try clearing the search or filter."
        : "Add your first flashcard below to start reviewing.";
      flashHint.textContent = "";
      flashBtn.setAttribute("aria-label", "No flashcards to flip");
      return;
    }

    cardBtns.hidden = false;
    cardCount.textContent = `Card ${reviewIdx + 1} of ${reviewQueue.length}`;

    [
      `Grade ${card.grade}`,
      card.subject,
      card.deck ? card.deck : null
    ]
      .filter(Boolean)
      .forEach(label => {
        const span = document.createElement("span");
        span.className = "tag-badge";
        span.textContent = label;
        cardTags.append(span);
      });

    flashBtn.classList.toggle("is-back", showingAnswer);
    flashSide.textContent = showingAnswer ? "ANSWER" : "QUESTION";
    flashText.textContent = showingAnswer ? card.back : card.front;
    flashHint.textContent = showingAnswer ? "Tap to see question" : "Tap to reveal answer";
    flashBtn.setAttribute("aria-label", showingAnswer ? "Flip card to show question" : "Flip card to show answer");
  }

  function flipCard() {
    if (!reviewQueue.length) return;
    showingAnswer = !showingAnswer;
    renderCurrentCard();
  }

  flashBtn.onclick = flipCard;
  $("#prevCard").onclick = () => {
    if (!reviewQueue.length) return;
    reviewIdx = (reviewIdx - 1 + reviewQueue.length) % reviewQueue.length;
    showingAnswer = false;
    reviewMsg.textContent = "";
    renderCurrentCard();
  };
  $("#nextCardBtn").onclick = () => {
    if (!reviewQueue.length) return;
    reviewIdx = (reviewIdx + 1) % reviewQueue.length;
    showingAnswer = false;
    reviewMsg.textContent = "";
    renderCurrentCard();
  };
  $("#shuffleCards").onclick = () => {
    if (reviewQueue.length < 2) return;
    for (let i = reviewQueue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [reviewQueue[i], reviewQueue[j]] = [reviewQueue[j], reviewQueue[i]];
    }
    reviewIdx = 0;
    showingAnswer = false;
    reviewMsg.textContent = "Deck shuffled.";
    renderCurrentCard();
  };
  $("#knewBtn").onclick = () => {
    if (!reviewQueue.length) return;
    state.flashcards.known++;
    saveState();
    reviewIdx = (reviewIdx + 1) % reviewQueue.length;
    showingAnswer = false;
    reviewMsg.textContent = "Marked as Got it!";
    renderCurrentCard();
  };
  $("#againBtn").onclick = () => {
    if (!reviewQueue.length) return;
    // Move current card closer to the end so it comes back for review
    const [cur] = reviewQueue.splice(reviewIdx, 1);
    const reinsertAt = Math.min(reviewQueue.length, reviewIdx + 2);
    reviewQueue.splice(reinsertAt, 0, cur);
    if (reviewIdx >= reviewQueue.length) reviewIdx = 0;
    showingAnswer = false;
    reviewMsg.textContent = "Saved to review again soon.";
    renderCurrentCard();
  };
  $("#resetKnown").onclick = () => {
    state.flashcards.known = 0;
    saveState();
    knownCount.textContent = "0";
    reviewMsg.textContent = "“Got it” count reset.";
  };

  [fcFilterGrade, fcFilterSubject, fcFilterDeck].forEach(el => {
    el.onchange = () => rebuildReviewQueue(false);
  });
  fcSearch.oninput = () => rebuildReviewQueue(false);

  function renderFlashcardList(filtered) {
    const list = $("#fcList");
    $("#fcListCount").textContent = String(filtered.length);
    list.textContent = "";

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No cards in this list yet.";
      list.append(empty);
      return;
    }

    filtered.forEach(card => {
      const item = document.createElement("article");
      item.className = "fc-item";

      const body = document.createElement("div");
      body.className = "fc-item-body";

      const tags = document.createElement("div");
      tags.className = "card-tags";
      [`Grade ${card.grade}`, card.subject, card.deck].filter(Boolean).forEach(t => {
        const b = document.createElement("span");
        b.className = "tag-badge";
        b.textContent = t;
        tags.append(b);
      });

      const q = document.createElement("p");
      q.className = "fc-item-q";
      q.textContent = card.front;

      const a = document.createElement("p");
      a.className = "fc-item-a";
      a.textContent = card.back;

      body.append(tags, q, a);

      const actions = document.createElement("div");
      actions.className = "fc-item-actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn-secondary";
      editBtn.textContent = "Edit";
      editBtn.onclick = () => startEditCard(card);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn-danger-ghost";
      delBtn.textContent = "Delete";
      delBtn.onclick = () => deleteCard(card.id);

      actions.append(editBtn, delBtn);
      item.append(body, actions);
      list.append(item);
    });
  }

  function startEditCard(card) {
    editingCardId = card.id;
    $("#fcFormTitle").textContent = "Edit flashcard";
    $("#fcGrade").value = String(card.grade);
    $("#fcSubject").value = card.subject;
    $("#fcDeck").value = card.deck || "";
    $("#fcFront").value = card.front;
    $("#fcBack").value = card.back;
    $("#fcSaveBtn").textContent = "Save changes";
    $("#fcCancelEdit").hidden = false;
    $("#fcFormMsg").textContent = "";
    $("#fcFront").focus();
    $("#fcForm").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function resetCardForm() {
    editingCardId = null;
    $("#fcFormTitle").textContent = "Add a new flashcard";
    $("#fcSaveBtn").textContent = "Add flashcard";
    $("#fcCancelEdit").hidden = true;
    $("#fcFront").value = "";
    $("#fcBack").value = "";
    $("#fcDeck").value = "";
  }

  $("#fcCancelEdit").onclick = () => {
    resetCardForm();
    $("#fcFormMsg").textContent = "Edit cancelled.";
  };

  function deleteCard(id) {
    const idx = state.flashcards.cards.findIndex(c => c.id === id);
    if (idx === -1) return;
    const [removed] = state.flashcards.cards.splice(idx, 1);
    saveState();
    if (editingCardId === id) resetCardForm();
    syncFlashcardFilterOptions();
    rebuildReviewQueue(true);
    showToast("Flashcard deleted.", () => {
      state.flashcards.cards.splice(Math.min(idx, state.flashcards.cards.length), 0, removed);
      saveState();
      syncFlashcardFilterOptions();
      rebuildReviewQueue(true);
    });
  }

  $("#fcForm").onsubmit = e => {
    e.preventDefault();
    const grade = $("#fcGrade").value;
    const subject = $("#fcSubject").value.trim();
    const deck = $("#fcDeck").value.trim();
    const front = $("#fcFront").value.trim();
    const back = $("#fcBack").value.trim();
    const msg = $("#fcFormMsg");

    if (!subject || !front || !back) {
      msg.textContent = "Please fill in subject, question (front), and answer (back).";
      msg.className = "status-note warn-text";
      return;
    }

    if (editingCardId) {
      const target = state.flashcards.cards.find(c => c.id === editingCardId);
      if (target) {
        target.grade = grade;
        target.subject = subject;
        target.deck = deck;
        target.front = front;
        target.back = back;
      }
      saveState();
      resetCardForm();
      msg.textContent = "Flashcard updated.";
      msg.className = "status-note ok-text";
    } else {
      const newCard = { id: uid(), grade, subject, deck, front, back };
      state.flashcards.cards.unshift(newCard);
      saveState();
      resetCardForm();
      msg.textContent = "Flashcard added!";
      msg.className = "status-note ok-text";
    }

    syncFlashcardFilterOptions();
    rebuildReviewQueue(false);
  };

  /* ===== 4. Chapter Checklist ===== */
  let activeChapterSubject = "All";
  const chGrade = $("#chGrade");
  const chGradeNote = $("#chGradeNote");
  const chSearch = $("#chSearch");
  const chaptersWrap = $("#chapters");

  const TOTAL_CHAPTERS = SUBJECT_LIST.reduce((sum, s) => sum + BOOKS[s].length, 0);

  function initChapterChips() {
    const wrap = $("#chSubjectChips");
    wrap.textContent = "";
    ["All", ...SUBJECT_LIST].forEach(sub => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "chip" + (sub === activeChapterSubject ? " is-active" : "");
      btn.textContent = sub;
      btn.onclick = () => {
        activeChapterSubject = sub;
        $$("#chSubjectChips .chip").forEach(c =>
          c.classList.toggle("is-active", c.textContent === sub)
        );
        renderChapters(sub !== "All");
      };
      wrap.append(btn);
    });
  }

  function updateOverallProgress() {
    let done = 0;
    SUBJECT_LIST.forEach(sub => {
      done += BOOKS[sub].filter(c => !!ticks[sub + c]).length;
    });
    const pct = TOTAL_CHAPTERS ? Math.round((done / TOTAL_CHAPTERS) * 100) : 0;
    $("#overallStat").textContent = `${done} / ${TOTAL_CHAPTERS} completed (${pct}%)`;
    $("#overallFill").style.width = `${pct}%`;
    $("#overallBarWrap").setAttribute("aria-valuenow", String(pct));
  }

  function renderChapters(forceOpen = false) {
    const q = chSearch.value.trim().toLowerCase();
    const openStates = {};
    $$(".subject-box", chaptersWrap).forEach(d => {
      openStates[d.dataset.subject] = d.open;
    });

    chaptersWrap.textContent = "";
    const subjectsToShow = activeChapterSubject === "All"
      ? SUBJECT_LIST
      : [activeChapterSubject];

    let visibleCount = 0;

    subjectsToShow.forEach((sub, idx) => {
      const allItems = BOOKS[sub];
      const matches = q
        ? allItems.filter(c => c.toLowerCase().includes(q) || sub.toLowerCase().includes(q))
        : allItems;

      if (!matches.length) return;
      visibleCount += matches.length;

      const det = document.createElement("details");
      det.className = "subject-box";
      det.dataset.subject = sub;
      if (forceOpen || q || activeChapterSubject !== "All" || openStates[sub] === true || (Object.keys(openStates).length === 0 && idx === 0)) {
        det.open = true;
      }

      const sum = document.createElement("summary");
      const top = document.createElement("div");
      top.className = "summary-top";

      const title = document.createElement("span");
      title.className = "summary-title";
      const chev = document.createElement("span");
      chev.className = "chev";
      chev.setAttribute("aria-hidden", "true");
      chev.textContent = "▶";
      const nameNode = document.createElement("span");
      nameNode.textContent = sub;
      title.append(chev, nameNode);

      const countSpan = document.createElement("span");
      countSpan.className = "summary-count";

      const track = document.createElement("div");
      track.className = "progress-track";
      const fill = document.createElement("div");
      fill.className = "progress-fill";
      track.append(fill);

      const refreshSubProgress = () => {
        const done = allItems.filter(c => !!ticks[sub + c]).length;
        const pct = allItems.length ? Math.round((done / allItems.length) * 100) : 0;
        countSpan.textContent = `${done}/${allItems.length} (${pct}%)`;
        fill.style.width = `${pct}%`;
      };

      top.append(title, countSpan);
      sum.append(top, track);
      det.append(sum);

      const list = document.createElement("div");
      list.className = "chapter-list";

      matches.forEach(chapter => {
        const row = document.createElement("div");
        row.className = "chapter-row";

        const label = document.createElement("label");
        label.className = "chapter-label" + (ticks[sub + chapter] ? " is-done" : "");

        const box = document.createElement("input");
        box.type = "checkbox";
        box.checked = !!ticks[sub + chapter];
        box.onchange = () => {
          ticks[sub + chapter] = box.checked;
          label.classList.toggle("is-done", box.checked);
          refreshSubProgress();
          updateOverallProgress();
          saveTicks();
        };

        const textSpan = document.createElement("span");
        textSpan.textContent = chapter;
        label.append(box, textSpan);

        const askBtn = document.createElement("button");
        askBtn.type = "button";
        askBtn.className = "ask-ch-btn";
        askBtn.textContent = "Ask";
        askBtn.title = `Open Question Helper for ${chapter}`;
        askBtn.setAttribute("aria-label", `Open Question Helper for ${sub}: ${chapter}`);
        askBtn.onclick = () => {
          askGrade.value = "12";
          state.prefs.grade = "12";
          askSubject.value = sub;
          syncChapterPicker(chapter);
          saveState();
          updatePrompt();
          setActiveTab("p-ask", true);
          askQ.focus();
        };

        row.append(label, askBtn);
        list.append(row);
      });

      refreshSubProgress();
      det.append(list);
      chaptersWrap.append(det);
    });

    if (!visibleCount) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = `No chapters match “${chSearch.value.trim()}”.`;
      chaptersWrap.append(empty);
    }

    updateOverallProgress();
  }

  chGrade.onchange = () => {
    chGradeNote.hidden = chGrade.value !== "11";
  };
  $("#switchTo12").onclick = () => {
    chGrade.value = "12";
    chGradeNote.hidden = true;
  };
  chSearch.oninput = () => renderChapters(false);
  $("#expandAll").onclick = () => {
    $$(".subject-box", chaptersWrap).forEach(d => { d.open = true; });
  };
  $("#collapseAll").onclick = () => {
    $$(".subject-box", chaptersWrap).forEach(d => { d.open = false; });
  };

  /* ===== Backup: Export / Import / Reset ===== */
  const backupMsg = $("#backupMsg");

  $("#exportData").onclick = () => {
    const payload = {
      app: "NEB Study Hub",
      version: 1,
      exportedAt: new Date().toISOString(),
      state,
      chapters: ticks
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `neb-study-hub-backup-${toDateString(new Date())}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    backupMsg.textContent = "Backup exported as JSON.";
    backupMsg.className = "status-note ok-text";
  };

  $("#importFile").onchange = async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || (!parsed.state && !parsed.chapters)) {
        throw new Error("Invalid backup file format");
      }
      if (parsed.state && typeof parsed.state === "object") {
        const def = defaultState();
        state = {
          prefs: { ...def.prefs, ...(parsed.state.prefs || {}) },
          planner: { ...def.planner, ...(parsed.state.planner || {}) },
          flashcards: {
            cards: Array.isArray(parsed.state.flashcards && parsed.state.flashcards.cards)
              ? parsed.state.flashcards.cards
              : def.flashcards.cards,
            known: Math.max(0, Number(parsed.state.flashcards && parsed.state.flashcards.known) || 0)
          }
        };
        saveState();
      }
      if (parsed.chapters && typeof parsed.chapters === "object") {
        ticks = parsed.chapters;
        saveTicks();
      }
      applyAllUI();
      backupMsg.textContent = "Backup imported successfully!";
      backupMsg.className = "status-note ok-text";
      showToast("Backup restored.");
    } catch {
      backupMsg.textContent = "Could not import that file. Choose a valid NEB Study Hub JSON backup.";
      backupMsg.className = "status-note warn-text";
    }
  };

  $("#resetAllBtn").onclick = () => {
    $("#resetConfirm").hidden = false;
  };
  $("#confirmResetNo").onclick = () => {
    $("#resetConfirm").hidden = true;
  };
  $("#confirmResetYes").onclick = () => {
    $("#resetConfirm").hidden = true;
    state = defaultState();
    ticks = {};
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(CHAPTERS_KEY);
    } catch {}
    applyAllUI();
    backupMsg.textContent = "All saved data was reset to defaults.";
    backupMsg.className = "status-note ok-text";
    showToast("All data reset.");
  };

  /* ===== Hydrate Everything ===== */
  function applyAllUI() {
    applyTheme();
    applyVideoState();

    askGrade.value = state.prefs.grade === "11" ? "11" : "12";
    askLang.value = LANGUAGES[state.prefs.lang] ? state.prefs.lang : "en-US";
    askStyle.value = ANSWER_STYLES[state.prefs.answerStyle] ? state.prefs.answerStyle : "quick";
    syncChapterPicker();
    updatePrompt();

    renderPlannerFromState(true);

    syncFlashcardFilterOptions();
    rebuildReviewQueue(false);

    renderChapters(false);

    setActiveTab(state.prefs.activeTab || "p-ask", false);
  }

  loadAll();
  initQuestionHelperOptions();
  initChapterChips();
  applyAllUI();
})();
