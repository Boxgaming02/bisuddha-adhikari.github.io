/* NEB Study Hub — Study Planner Engine
 * Reuses the greedy planner logic from study-assistant.html:
 * each 0.5h (or smaller remaining) slot goes to the subject with the
 * highest (hours left / days until exam).
 *
 * Works both as a browser global (window.NEB_PLANNER) and as a Node module.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.NEB_PLANNER = api;
  }
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  const EPS = 0.001;
  const UNFIT_THRESHOLD = 0.05;
  const CHUNK_HOURS = 0.5;

  function toDate(s) {
    if (s instanceof Date) {
      return new Date(s.getFullYear(), s.getMonth(), s.getDate());
    }
    const [y, m, d] = String(s).split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function toDateString(d) {
    const dt = toDate(d);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const day = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function dayDiff(a, b) {
    return Math.round((b - a) / 86400000);
  }

  function fmtH(v) {
    const rounded = Math.round(v * 10) / 10;
    return `${rounded} h`;
  }

  function isValidDateString(s) {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const [y, m, d] = s.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }

  function validatePlannerInput({ subs, daily, wdays, start }) {
    if (!Array.isArray(subs) || !subs.length) {
      return { ok: false, error: "Add at least one subject." };
    }
    for (const s of subs) {
      const name = (s && typeof s.name === "string") ? s.name.trim() : "";
      const exam = s && s.exam;
      const hours = Number(s && s.hours);
      if (!name || !isValidDateString(exam) || !(hours > 0)) {
        return {
          ok: false,
          error: "Fill in the name, exam date and hours for each subject, or remove the row."
        };
      }
    }
    const dNum = Number(daily);
    if (!(dNum > 0)) {
      return { ok: false, error: "Set daily study hours greater than 0." };
    }
    if (!Array.isArray(wdays) || !wdays.length) {
      return { ok: false, error: "Select at least one study day." };
    }
    if (start && !isValidDateString(start)) {
      return { ok: false, error: "Choose a valid start date or leave it blank for today." };
    }
    return { ok: true, error: "" };
  }

  function buildStudyPlan({ subs, daily, wdays, start }) {
    const validation = validatePlannerInput({ subs, daily, wdays, start });
    if (!validation.ok) {
      return {
        ok: false,
        error: validation.error,
        days: [],
        unscheduled: [],
        warnings: [],
        totalRequested: 0,
        totalPlanned: 0
      };
    }

    const dailyHours = Number(daily);
    const activeDays = wdays.map(Number);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startDate = start ? toDate(start) : today;

    // Greedy planner: each study slot goes to the subject with the most hours left per day until its exam.
    const items = subs.map((s, index) => ({
      id: `${index}-${s.name.trim()}`,
      name: s.name.trim(),
      examStr: s.exam,
      exam: toDate(s.exam),
      requested: Number(s.hours),
      left: Number(s.hours)
    }));

    const last = Math.max(...items.map(s => s.exam.getTime()));
    const days = [];
    let totalPlanned = 0;

    for (let d = new Date(startDate); d.getTime() < last; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
      if (!activeDays.includes(d.getDay())) continue;
      let room = dailyHours;
      const got = new Map();

      while (room > EPS) {
        let best = null;
        let bestUrgent = false;
        let bestScore = -1;
        for (const s of items) {
          if (s.left <= EPS || s.exam <= d) continue;
          const daysLeft = dayDiff(d, s.exam);
          const isFinalDay = daysLeft === 1;
          const score = s.left / daysLeft;
          if (
            (isFinalDay && !bestUrgent) ||
            (isFinalDay === bestUrgent && score > bestScore)
          ) {
            bestUrgent = isFinalDay;
            bestScore = score;
            best = s;
          }
        }
        if (!best) break;
        const chunk = Math.min(CHUNK_HOURS, room, best.left);
        best.left -= chunk;
        room -= chunk;
        totalPlanned += chunk;
        got.set(best, (got.get(best) || 0) + chunk);
      }

      if (got.size) {
        const entries = [];
        let dayTotal = 0;
        for (const [s, hrs] of got) {
          const cleanHrs = Math.round(hrs * 100) / 100;
          entries.push({
            name: s.name,
            exam: s.examStr,
            hours: cleanHrs,
            pctOfDaily: Math.min(100, Math.round((cleanHrs / dailyHours) * 100))
          });
          dayTotal += cleanHrs;
        }
        days.push({
          date: new Date(d),
          dateStr: toDateString(d),
          totalHours: Math.round(dayTotal * 100) / 100,
          entries
        });
      }
    }

    const totalRequested = Math.round(items.reduce((sum, s) => sum + s.requested, 0) * 100) / 100;
    const unscheduled = items
      .filter(s => s.left > UNFIT_THRESHOLD)
      .map(s => {
        const isPastOrToday = s.exam <= startDate;
        const leftClean = Math.round(s.left * 100) / 100;
        const message = isPastOrToday
          ? `${s.name}: exam date (${s.examStr}) is on or before the start date, so ${fmtH(leftClean)} could not be scheduled.`
          : `${s.name}: about ${fmtH(leftClean)} won’t fit before the exam (${s.examStr}). Add study days, raise daily hours, or move the exam date.`;
        return {
          name: s.name,
          exam: s.examStr,
          left: leftClean,
          isPastOrToday,
          message
        };
      });

    return {
      ok: true,
      error: "",
      startDate,
      dailyHours,
      days,
      unscheduled,
      warnings: unscheduled.map(u => u.message),
      totalRequested,
      totalPlanned: Math.round(totalPlanned * 100) / 100
    };
  }

  return {
    toDate,
    toDateString,
    dayDiff,
    fmtH,
    isValidDateString,
    validatePlannerInput,
    buildStudyPlan
  };
});
