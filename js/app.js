/* XSMB Nghiên Cứu — app iPhone (PWA)
 * Dữ liệu: data/xsmb.json (kèm sẵn, GitHub Actions cập nhật hằng ngày) + bổ sung trực tuyến.
 * Dự đoán: 16 thuật toán Lô + Động cơ Giải Đặc Biệt V5 (15 thuật toán & Siêu học máy Hedge+Borda) + Giải mã giấc mơ AI Gemini.
 */
(function () {
  "use strict";
  const E = window.XSMBEngine;
  const SX = window.XSMBSpecialXien;
  const DR = window.XSMBDreamDecoder;
  const $ = (s, r = document) => r.querySelector(s);
  const LS_EXTRA = "xsmb_extra_v1";
  const LS_TRACK = "xsmb_track_v1";
  const LS_PRED = "xsmb_pred_v6_2";
  const LS_UI = "xsmb_ui_v2";
  const CSV_URL = "https://raw.githubusercontent.com/khiemdoan/vietnam-lottery-xsmb-analysis/main/data/xsmb.csv";
  const CSV_URL2 = "https://cdn.jsdelivr.net/gh/khiemdoan/vietnam-lottery-xsmb-analysis@main/data/xsmb.csv";
  const WIDTHS = [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3, 3, 3, 2, 2, 2, 2];
  const STATIONS = E.XSMB_STATIONS_BY_WEEKDAY;
  const DAYNAMES = E.WEEKDAY_NAMES_VN;
  const P_LO = E.THEORETICAL_LOTO_PROB;
  const P_DE = E.THEORETICAL_SPECIAL_PROB;
  const N2 = E.ALL_NUMBERS_2D;

  const S = {
    draws: [],
    byDate: new Map(),
    meta: { updated: null, source: "" },
    idx: null,
    pred: null,
    spRep: null,
    dreamRes: null,
    dreamBusy: false,
    discoveredModels: [],
    ui: Object.assign(
      {
        view: "home",
        resDate: null,
        stMode: "lo",
        stWin: 100,
        stMetric: "freq",
        prMode: "lo",
        prModel: "ens",
        prShowAll: false,
        dtMode: "lo",
        spComb: "hedge_borda_v5",
        danTier: "dan_16",
        drmText: "",
        drmCat: "all",
        drmQ: "",
      },
      JSON.parse(localStorage.getItem(LS_UI) || "{}")
    ),
    syncing: false,
  };

  /* ---------- Tiện ích ---------- */
  const pad2 = (n) => String(n).padStart(2, "0");
  const fmtD = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "--");
  const fmtDs = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : "--");
  const pct = (p, d = 1) => (p * 100).toFixed(d) + "%";
  const pyWd = (iso) => (new Date(iso + "T00:00:00Z").getUTCDay() + 6) % 7;
  const dayName = (iso) => DAYNAMES[pyWd(iso)];
  const saveUi = () => localStorage.setItem(LS_UI, JSON.stringify(S.ui));
  function vnNow() {
    const d = new Date(Date.now() + 7 * 3600e3);
    return { iso: d.toISOString().slice(0, 10), h: d.getUTCHours(), m: d.getUTCMinutes() };
  }
  function addDays(iso, n) {
    const d = new Date(iso + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function expectedLatest() {
    const n = vnNow();
    return n.h * 60 + n.m >= 18 * 60 + 40 ? n.iso : addDays(n.iso, -1);
  }
  let toastT;
  function toast(msg, ms = 2800) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("show"), ms);
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  async function copyText(txt, label = "bộ số") {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(txt);
      } else {
        const ta = document.createElement("textarea");
        ta.value = txt;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      toast(`Đã chép ${label}: ${txt.slice(0, 48)}${txt.length > 48 ? "…" : ""}`);
    } catch (_e) {
      toast("Không thể sao chép tự động");
    }
  }

  /* ---------- Dữ liệu ---------- */
  function normNums(arr) {
    if (!arr || arr.length !== 27) return null;
    const out = [];
    for (let i = 0; i < 27; i++) {
      const s = String(arr[i]).replace(/\D/g, "");
      if (!s || s.length > WIDTHS[i]) return null;
      out.push(s.padStart(WIDTHS[i], "0"));
    }
    return out;
  }
  function expand(date, station, nums) {
    const prizes = {
      special: nums[0],
      prize1: nums[1],
      prize2: nums.slice(2, 4),
      prize3: nums.slice(4, 10),
      prize4: nums.slice(10, 14),
      prize5: nums.slice(14, 20),
      prize6: nums.slice(20, 23),
      prize7: nums.slice(23, 27),
      _flat107: nums.join(""),
    };
    const all = nums.map((x) => x.slice(-2));
    const counts = {};
    for (const a of all) counts[a] = (counts[a] || 0) + 1;
    const wd = pyWd(date);
    return {
      date,
      day_of_week: wd,
      day_name: DAYNAMES[wd],
      station: station || STATIONS[wd],
      prizes,
      nums,
      special_last2: nums[0].slice(-2),
      all_last2: all,
      unique_last2: Object.keys(counts).sort(),
      last2_counts: counts,
    };
  }
  function setDraws(rows) {
    const map = new Map();
    for (const r of rows) {
      const n = normNums(Array.isArray(r[2]) ? r[2] : String(r[2]).split(" "));
      if (n && /^\d{4}-\d{2}-\d{2}$/.test(r[0])) map.set(r[0], [r[0], r[1], n]);
    }
    const keys = [...map.keys()].sort();
    S.draws = keys.map((k) => expand(...map.get(k)));
    S.byDate = new Map(S.draws.map((d, i) => [d.date, i]));
    S.spRep = null;
    buildIndex();
  }
  function compactRows() {
    return S.draws.map((d) => [d.date, d.station, d.nums.join(" ")]);
  }
  function mergeRows(rows) {
    const have = new Set(S.draws.map((d) => d.date));
    const fresh = rows.filter((r) => !have.has(r[0]));
    if (!fresh.length) return 0;
    setDraws(compactRows().concat(fresh));
    return fresh.length;
  }
  function saveExtra(bundledLatest) {
    const extra = compactRows().filter((r) => r[0] > bundledLatest);
    localStorage.setItem(LS_EXTRA, JSON.stringify(extra));
  }

  async function loadBundled() {
    const res = await fetch("data/xsmb.json?t=" + Date.now(), { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res.json();
  }

  function parseCsv(text, since) {
    const rows = [];
    for (const line of text.split(/\r?\n/)) {
      const c = line.split(",");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(c[0]) || c[0] <= since) continue;
      const n = normNums(c.slice(1, 28));
      if (n) rows.push([c[0], STATIONS[pyWd(c[0])], n.join(" ")]);
    }
    return rows;
  }

  async function syncOnline(manual) {
    if (S.syncing) return;
    S.syncing = true;
    setSyncState();
    let added = 0;
    const before = latestDate();
    try {
      try {
        const js = await loadBundled();
        added += mergeRows(js.draws);
        S.meta.updated = js.updated;
        S.bundledLatest = js.latest;
      } catch (_e) {}
      if (latestDate() < expectedLatest()) {
        for (const u of [CSV_URL, CSV_URL2]) {
          try {
            const r = await fetch(u + "?t=" + Date.now(), { cache: "no-store" });
            if (!r.ok) continue;
            added += mergeRows(parseCsv(await r.text(), latestDate()));
            S.meta.source = u.includes("jsdelivr") ? "jsDelivr" : "GitHub khiemdoan";
            break;
          } catch (_e) {}
        }
      }
      saveExtra(S.bundledLatest || "0000");
      localStorage.setItem("xsmb_lastsync", new Date().toISOString());
      if (added) {
        toast(`Đã thêm ${added} kỳ mới, đến ${fmtD(latestDate())}`);
        S.pred = null;
        S.spRep = null;
        S.dreamRes = null;
        renderAll();
        computePredictionsSoon();
      } else if (manual) {
        toast(
          latestDate() >= expectedLatest()
            ? `Dữ liệu đã mới nhất (${fmtD(latestDate())})`
            : "Chưa có kết quả mới. Kết quả quay lúc 18:15–18:35."
        );
      }
    } catch (_e) {
      if (manual) toast("Không cập nhật được, kiểm tra kết nối mạng");
    } finally {
      S.syncing = false;
      setSyncState();
      if (before !== latestDate()) renderAll();
    }
  }

  const latestDate = () => (S.draws.length ? S.draws[S.draws.length - 1].date : "0000-00-00");

  function setSyncState() {
    const b = $("#syncBtn");
    if (!b) return;
    b.classList.toggle("spin", S.syncing);
    const ok = latestDate() >= expectedLatest();
    b.classList.toggle("ok", ok && !S.syncing);
    b.classList.toggle("stale", !ok && !S.syncing);
    $("#syncLabel").textContent = S.syncing ? "Đang tải" : fmtDs(latestDate());
  }

  /* ---------- Chỉ số thống kê ---------- */
  function buildIndex() {
    const n = S.draws.length;
    const loPos = Array.from({ length: 100 }, () => []);
    const dePos = Array.from({ length: 100 }, () => []);
    const loCnt = [];
    for (let i = 0; i < n; i++) {
      const d = S.draws[i];
      const c = new Uint8Array(100);
      for (const a of d.all_last2) c[+a]++;
      loCnt.push(c);
      for (let k = 0; k < 100; k++) if (c[k]) loPos[k].push(i);
      dePos[+d.special_last2].push(i);
    }
    const ganInfo = (pos) => {
      let mx = pos.length ? pos[0] : n;
      for (let j = 1; j < pos.length; j++) mx = Math.max(mx, pos[j] - pos[j - 1] - 1);
      const cur = pos.length ? n - 1 - pos[pos.length - 1] : n;
      return { cur, max: Math.max(mx, cur) };
    };
    S.idx = {
      n,
      loPos,
      dePos,
      loCnt,
      loGan: loPos.map(ganInfo),
      deGan: dePos.map(ganInfo),
    };
  }

  function windowStats(mode, W) {
    const { n, loCnt, loPos, dePos } = S.idx;
    const from = W === "all" ? 0 : Math.max(0, n - W);
    const freq = new Array(100).fill(0);
    if (mode === "lo") {
      for (let i = from; i < n; i++) for (let k = 0; k < 100; k++) freq[k] += loCnt[i][k];
    } else {
      for (let i = from; i < n; i++) freq[+S.draws[i].special_last2]++;
    }
    const pos = mode === "lo" ? loPos : dePos;
    const gan = pos.map((p) => (p.length ? n - 1 - p[p.length - 1] : n));
    const head = new Array(10).fill(0),
      tail = new Array(10).fill(0);
    for (let k = 0; k < 100; k++) {
      head[Math.floor(k / 10)] += freq[k];
      tail[k % 10] += freq[k];
    }
    return { freq, gan, head, tail, span: n - from };
  }

  /* ---------- Dự đoán (16 thuật toán Lô + 15 thuật toán Giải ĐB V5) ---------- */
  function activeSpComb() {
    return SX && SX.SPECIAL_COMBINER_METHODS[S.ui.spComb] ? S.ui.spComb : "hedge_borda_v5";
  }
  function predKey() {
    return `${latestDate()}|${S.draws.length}|v6_2|${activeSpComb()}`;
  }
  function slimPred(r) {
    return {
      target_date: r.target_date,
      target_station: r.target_station,
      target_day_name: r.target_day_name,
      baseline: r.baseline_prob,
      items: r.predictions.map((p) => ({
        n: p.number,
        p: p.probability,
        c: p.consensus_count,
        m: p.model_probs,
        ex: p.explanation,
        tr: p.trend_label,
      })),
    };
  }
  function slimToEngineRes(pr) {
    if (!pr) return null;
    const base = pr.baseline || 0.01;
    return {
      target_date: pr.target_date,
      target_station: pr.target_station,
      target_day_name: pr.target_day_name,
      baseline_prob: base,
      predictions: pr.items.map((it, idx) => ({
        number: it.n,
        rank: idx + 1,
        probability: it.p,
        lift_ratio: it.p / base,
        consensus_count: it.c,
        model_probs: it.m,
        explanation: it.ex,
        trend_label: it.tr,
      })),
    };
  }
  function enrichPred(pr) {
    const byNum = {};
    pr.items.forEach((it, i) => {
      it.rank = i + 1;
      byNum[it.n] = it;
    });
    const modelRank = {};
    for (const k of E.MODEL_KEYS) {
      const sorted = pr.items.slice().sort((a, b) => b.m[k] - a.m[k]);
      modelRank[k] = {};
      sorted.forEach((it, i) => (modelRank[k][it.n] = i + 1));
      modelRank[k]._top = sorted.map((it) => it.n);
    }
    pr.byNum = byNum;
    pr.modelRank = modelRank;
    return pr;
  }
  function ensureSpRep() {
    if (S.spRep) return S.spRep;
    if (!SX || !S.draws.length || !S.pred) return null;
    S.spRep = SX.buildUnifiedSpecialReport(S.draws, slimToEngineRes(S.pred.de), activeSpComb());
    return S.spRep;
  }
  function loadPredCache() {
    try {
      const c = JSON.parse(localStorage.getItem(LS_PRED) || "null");
      if (c && c.key === predKey()) {
        return { lo: enrichPred(c.lo), de: enrichPred(c.de), key: c.key };
      }
    } catch (_e) {}
    return null;
  }
  function computePredictions() {
    const spComb = activeSpComb();
    const loRaw = E.generatePrediction(S.draws, "loto27");
    const deRaw = E.generatePrediction(S.draws, "special", null, null, "meta_ridge_stacking", spComb);
    const lo = slimPred(loRaw);
    const de = slimPred(deRaw);
    try {
      localStorage.setItem(LS_PRED, JSON.stringify({ key: predKey(), lo, de }));
    } catch (_e) {}
    S.pred = { lo: enrichPred(lo), de: enrichPred(de), key: predKey() };
    S.spRep = SX ? SX.buildUnifiedSpecialReport(S.draws, deRaw, spComb) : null;
    if (S.dreamRes && DR && S.dreamRes.dream_text) {
      const prevAi = S.dreamRes.ai_response_text;
      const prevMdl = S.dreamRes.ai_model_used;
      S.dreamRes = DR.analyzeDreamOffline(S.dreamRes.dream_text, loRaw, S.spRep, null);
      if (prevAi) {
        S.dreamRes.ai_response_text = prevAi;
        S.dreamRes.ai_model_used = prevMdl;
      }
    }
    recordTracking();
  }
  let predTimer;
  function computePredictionsSoon() {
    clearTimeout(predTimer);
    predTimer = setTimeout(() => {
      try {
        computePredictions();
      } catch (e) {
        console.error(e);
        toast("Lỗi tính dự đoán: " + e.message);
      }
      renderAll();
    }, 50);
  }

  /* ---------- Theo dõi trung thực trên máy ---------- */
  function recordTracking() {
    if (!S.pred) return;
    const tr = JSON.parse(localStorage.getItem(LS_TRACK) || "{}");
    const t = S.pred.lo.target_date;
    if (!tr[t]) {
      tr[t] = {
        lo: S.pred.lo.items.slice(0, 5).map((x) => x.n),
        de: S.pred.de.items.slice(0, 5).map((x) => x.n),
        at: new Date().toISOString(),
      };
      localStorage.setItem(LS_TRACK, JSON.stringify(tr));
    }
  }
  function trackingRows() {
    const tr = JSON.parse(localStorage.getItem(LS_TRACK) || "{}");
    return Object.keys(tr)
      .sort()
      .reverse()
      .map((d) => {
        const i = S.byDate.get(d);
        const r = { date: d, lo: tr[d].lo, de: tr[d].de, done: i !== undefined };
        if (r.done) {
          const dr = S.draws[i];
          r.loHits = r.lo.filter((x) => dr.last2_counts[x]);
          r.deHit = r.de.includes(dr.special_last2) ? dr.special_last2 : null;
          r.deVal = dr.special_last2;
        }
        return r;
      });
  }

  /* ---------- Hiển thị ---------- */
  const chip = (n, cls = "") => `<button class="chip ${cls}" data-n="${n}">${n}</button>`;
  const meter = (v, cls = "") => `<div class="meter ${cls}"><i style="width:${Math.max(2, Math.min(100, v * 100)).toFixed(1)}%"></i></div>`;

  function getDanTierSpec(rep, tier) {
    const map = {
      dan_16: { label: "Dàn 16 số Tối ưu EV", nums: rep.dan_16 || [], prob: rep.dan_16_prob_sum || 0.16, elim: false },
      dan_giao_thoa: { label: "Dàn 18 Giao Thoa (Chạm∩Tổng∩Bộ)", nums: rep.dan_giao_thoa || [], prob: rep.dan_giao_thoa_prob_sum || 0.18, elim: false },
      dan_10: { label: "Dàn 10 số Đột kích", nums: rep.dan_10 || [], prob: rep.dan_10_prob_sum || 0.10, elim: false },
      dan_20: { label: "Dàn 20 số (Nuôi Khung 3N)", nums: rep.dan_khung_3n || rep.dan_20 || [], prob: rep.dan_20_prob_sum || 0.20, elim: false },
      dan_36: { label: "Dàn 36 số Công Thủ", nums: (rep.dan_36 || []).slice().sort(), prob: rep.dan_36_prob_sum || 0.36, elim: false },
      loai_36: { label: "36 Số Vùng Chết Nên Tránh Đề", nums: rep.loai_36 || [], prob: null, elim: true },
    };
    return map[tier] || map.dan_16;
  }

  function renderHome() {
    const v = $("#view-home");
    if (!S.draws.length) {
      v.innerHTML = `<div class="card"><div class="skeleton"></div></div>`;
      return;
    }
    const last = S.draws[S.draws.length - 1];
    const sp = last.prizes.special;
    const pr = S.pred;
    const spRep = ensureSpRep();
    const tgt = pr ? pr.lo.target_date : addDays(last.date, 1);
    const loTop = pr ? pr.lo.items.slice(0, 5) : [];
    const deTop = pr ? pr.de.items.slice(0, 5) : [];
    const pick = (it, cls) =>
      `<button class="pick ${cls}" data-n="${it.n}" data-m="${cls ? "de" : "lo"}"><span class="n">${it.n}</span><span class="p">${pct(it.p, cls ? 2 : 1)}</span></button>`;
    const loSet = new Set(loTop.map((x) => x.n));
    const both = deTop.filter((x) => loSet.has(x.n)).map((x) => x.n);

    const g = S.idx.loGan.map((x, k) => ({ n: N2[k], cur: x.cur, max: x.max })).sort((a, b) => b.cur - a.cur).slice(0, 5);
    const dg = S.idx.deGan.map((x, k) => ({ n: N2[k], cur: x.cur, max: x.max })).sort((a, b) => b.cur - a.cur).slice(0, 5);

    const tr = trackingRows().filter((r) => r.done);
    const trLo = tr.reduce((s, r) => s + r.loHits.length, 0);
    const trDe = tr.filter((r) => r.deHit).length;

    const danSpec = spRep ? getDanTierSpec(spRep, S.ui.danTier) : null;
    const quickSamples = DR ? DR.QUICK_DREAM_SAMPLES.slice(0, 6) : [];

    v.innerHTML = `
      <div class="card hero">
        <div class="row between">
          <div class="card-s">Kết quả ${dayName(last.date)} ${fmtD(last.date)} · ${esc(last.station)}</div>
          <button class="link" style="color:#fff" data-go="results" data-date="${last.date}">Bảng đủ ›</button>
        </div>
        <div class="hero-db"><span class="muted small">ĐB</span><span class="big num">${sp.slice(0, 3)}<b>${sp.slice(3)}</b></span></div>
        <div class="card-s">Đề về <b style="color:#FDE68A">${last.special_last2}</b> · Lô về ${last.unique_last2.length} số</div>
        <div class="hero-chips">${last.unique_last2.map((x) => chip(x, "sm" + (x === last.special_last2 ? " de" : ""))).join("")}</div>
      </div>

      <div class="card">
        <div class="card-h">
          <div><h2 class="card-t">⭐ Số nổi bật</h2><div class="card-s">Kỳ ${dayName(tgt)} ${fmtD(tgt)} · Đài ${esc(pr ? pr.lo.target_station : STATIONS[pyWd(tgt)])}</div></div>
          <button class="link" data-go="predict">Xem 100 số ›</button>
        </div>
        ${
          pr
            ? `
          <div class="pick-label"><span>5 LÔ % cao nhất (16 thuật toán)</span><span>chuẩn ${pct(P_LO)}</span></div>
          <div class="picks">${loTop.map((it) => pick(it, "")).join("")}</div>
          <div class="pick-label" style="margin-top:14px"><span>5 ĐỀ V5 % cao nhất (15 thuật toán)</span><span>chuẩn ${pct(P_DE)}</span></div>
          <div class="picks">${deTop.map((it) => pick(it, "de")).join("")}</div>
          ${both.length ? `<div class="note">🔥 Giao thoa Lô & Đề: <b>${both.join(", ")}</b></div>` : ""}
        `
            : `<div class="skeleton"></div><div class="card-s" style="margin-top:8px">Đang chạy thuật toán…</div>`
        }
      </div>

      ${
        spRep && danSpec
          ? `
      <div class="card">
        <div class="card-h">
          <div>
            <h2 class="card-t">👑 Phễu Dàn Đề V5</h2>
            <div class="card-s">15 thuật toán + Siêu học máy thích nghi Hedge & Borda</div>
          </div>
          <button class="btn sm ghost" id="homeCopyDan">📋 Chép</button>
        </div>
        <div class="pill-row" id="homeDanTabs">
          ${[
            ["dan_16", "⭐ Dàn 16 EV"],
            ["dan_giao_thoa", "🔥 Giao Thoa 18"],
            ["dan_10", "🎯 Dàn 10"],
            ["dan_20", "📅 Dàn 20"],
            ["dan_36", "🛡️ Dàn 36"],
            ["loai_36", "🚫 Loại 36"],
          ]
            .map(([k, l]) => `<button class="pill ${S.ui.danTier === k ? "on" : ""}" data-dantier="${k}">${l}</button>`)
            .join("")}
        </div>
        <div class="card-s" style="margin-bottom:8px">
          <b>${esc(danSpec.label)}</b>${danSpec.prob !== null ? ` · Tổng XS <b style="color:var(--green)">${pct(danSpec.prob, 1)}</b>` : ""}
        </div>
        <div class="hero-chips" style="margin-top:0">
          ${danSpec.nums.map((n) => chip(n, "sm " + (danSpec.elim ? "elim" : "de"))).join("")}
        </div>
        <div class="note">
          Chạm mạnh: <b>${spRep.top_cham.slice(0, 3).map((x) => "Chạm " + x.digit).join(" · ")}</b> ·
          Tổng mạnh: <b>${spRep.top_tong.slice(0, 3).map((x) => "Tổng " + x.tong).join(" · ")}</b> ·
          Bộ dẫn đầu: <b>${spRep.top_bo.slice(0, 2).map((x) => "Bộ " + x.bo).join(" · ")}</b>
        </div>
      </div>`
          : ""
      }

      <div class="card dream-banner">
        <div class="card-h" style="margin-bottom:6px">
          <div>
            <h2 class="card-t">🌙 Giải mã giấc mơ & AI Gemini</h2>
            <div class="card-s">Tra Sổ Mơ Dân Gian + Đối chiếu Cầu Đề V5 & Google Gemini AI</div>
          </div>
          <button class="link" data-go="dream">Mở ngay ›</button>
        </div>
        <div class="pill-row" style="margin-bottom:4px">
          ${quickSamples.map(([lbl, idxTxt], idx) => `<button class="pill" data-homesample="${idx}">${esc(lbl)}</button>`).join("")}
        </div>
      </div>

      <div class="two">
        <div class="card">
          <h2 class="card-t" style="font-size:15px">Lô gan nhất</h2><div class="card-s">số kỳ chưa về</div>
          <ul class="list">${g.map((x) => `<li>${chip(x.n, "sm")}<span class="grow"></span><span class="val">${x.cur}<div class="sub">kỷ lục ${x.max}</div></span></li>`).join("")}</ul>
        </div>
        <div class="card">
          <h2 class="card-t" style="font-size:15px">Đề gan nhất</h2><div class="card-s">số kỳ chưa về</div>
          <ul class="list">${dg.map((x) => `<li>${chip(x.n, "sm de")}<span class="grow"></span><span class="val">${x.cur}<div class="sub">kỷ lục ${x.max}</div></span></li>`).join("")}</ul>
        </div>
      </div>

      <div class="card">
        <div class="card-h"><div><h2 class="card-t">Theo dõi trên máy này</h2><div class="card-s">Ghi lại 5 lô, 5 đề nổi bật trước mỗi kỳ, chấm khi có kết quả</div></div></div>
        ${
          tr.length
            ? `
          <div class="kpis">
            <div class="kpi blue"><div class="k">Số kỳ đã chấm</div><div class="v">${tr.length}</div></div>
            <div class="kpi"><div class="k">Lô trúng TB/kỳ</div><div class="v">${(trLo / tr.length).toFixed(2)}</div><div class="d">ngẫu nhiên ≈ ${(5 * P_LO).toFixed(2)}</div></div>
            <div class="kpi red"><div class="k">Đề trúng</div><div class="v">${trDe}/${tr.length}</div><div class="d">ngẫu nhiên ≈ 5%</div></div>
          </div>`
            : ""
        }
        ${
          trackingRows()
            .slice(0, 6)
            .map(
              (r) => `
          <div class="track"><span class="num">${fmtDs(r.date)}</span>
            <span class="small">Lô ${r.lo.map((x) => (r.done && r.loHits.includes(x) ? `<span class="hit">${x}</span>` : x)).join(" ")}<br>Đề ${r.de.map((x) => (r.deHit === x ? `<span class="hit">${x}</span>` : x)).join(" ")}</span>
            ${r.done ? `<span class="badge ${r.loHits.length || r.deHit ? "green" : ""}">${r.loHits.length} lô${r.deHit ? " + đề" : ""}</span>` : `<span class="badge blue">chờ</span>`}
          </div>`
            )
            .join("") || `<div class="card-s">Chưa có kỳ nào. App tự ghi khi bạn mở mỗi ngày.</div>`
        }
      </div>`;

    const danTabs = $("#homeDanTabs");
    if (danTabs) {
      danTabs.onclick = (e) => {
        const b = e.target.closest("button[data-dantier]");
        if (!b) return;
        S.ui.danTier = b.dataset.dantier;
        saveUi();
        renderHome();
      };
    }
    const btnCopyDan = $("#homeCopyDan");
    if (btnCopyDan && danSpec) {
      btnCopyDan.onclick = () => copyText(danSpec.nums.join(", "), danSpec.label);
    }
    v.querySelectorAll("[data-homesample]").forEach((b) => {
      b.onclick = () => {
        const pair = DR && DR.QUICK_DREAM_SAMPLES[+b.dataset.homesample];
        if (pair) {
          S.ui.drmText = pair[1];
          S.dreamRes = null;
          saveUi();
          show("dream");
        }
      };
    });
  }

  function resultTable(d) {
    const rows = [
      ["ĐB", [d.prizes.special], "res-db"],
      ["G1", [d.prizes.prize1]],
      ["G2", d.prizes.prize2],
      ["G3", d.prizes.prize3],
      ["G4", d.prizes.prize4],
      ["G5", d.prizes.prize5],
      ["G6", d.prizes.prize6],
      ["G7", d.prizes.prize7],
    ];
    return `<table class="res-table">${rows
      .map(
        ([l, arr, cls]) =>
          `<tr class="${cls || ""}"><td>${l}</td><td><div class="res-nums">${arr
            .map((x) => `<span data-n="${x.slice(-2)}">${x.slice(0, -2)}<b>${x.slice(-2)}</b></span>`)
            .join("")}</div></td></tr>`
      )
      .join("")}</table>`;
  }
  function lotoTable(d) {
    const heads = Array.from({ length: 10 }, () => []);
    for (const a of d.all_last2) heads[+a[0]].push(a);
    return `<div class="loto">${heads
      .map(
        (arr, h) =>
          `<div class="h">${h}</div><div class="t">${
            arr
              .sort()
              .map((x) => chip(x, "sm" + (x === d.special_last2 ? " de" : "")))
              .join("") || `<span class="muted small">–</span>`
          }</div>`
      )
      .join("")}</div>`;
  }
  function renderResults() {
    const v = $("#view-results");
    if (!S.draws.length) return;
    let i = S.byDate.has(S.ui.resDate) ? S.byDate.get(S.ui.resDate) : S.draws.length - 1;
    const d = S.draws[i];
    const recent = S.draws.slice(Math.max(0, i - 13), i + 1).reverse();
    v.innerHTML = `
      <div class="date-nav" style="margin-top:8px">
        <button class="arrow" id="resPrev" ${i === 0 ? "disabled" : ""} aria-label="Kỳ trước">‹</button>
        <label class="date-pill">${dayName(d.date)}, ${fmtD(d.date)}
          <input type="date" id="resPick" value="${d.date}" min="${S.draws[0].date}" max="${latestDate()}"></label>
        <button class="arrow" id="resNext" ${i === S.draws.length - 1 ? "disabled" : ""} aria-label="Kỳ sau">›</button>
      </div>
      <div class="card">
        <div class="card-h"><h2 class="card-t">Xổ số Miền Bắc</h2><span class="badge blue">${esc(d.station)}</span></div>
        ${resultTable(d)}
      </div>
      <div class="card">
        <div class="card-h"><h2 class="card-t">Bảng lô tô</h2><span class="card-s">Đầu → đuôi</span></div>
        ${lotoTable(d)}
      </div>
      <div class="card">
        <div class="card-h"><h2 class="card-t">Đề 14 kỳ gần</h2></div>
        <ul class="list">${recent
          .map(
            (x) =>
              `<li><span class="grow small">${dayName(x.date)} ${fmtD(x.date)}</span><span class="small muted num">${x.prizes.special}</span>${chip(x.special_last2, "sm de")}</li>`
          )
          .join("")}</ul>
      </div>`;
    const go = (j) => {
      S.ui.resDate = S.draws[j].date;
      saveUi();
      renderResults();
    };
    $("#resPrev").onclick = () => i > 0 && go(i - 1);
    $("#resNext").onclick = () => i < S.draws.length - 1 && go(i + 1);
    $("#resPick").onchange = (e) => {
      const t = e.target.value;
      let j = S.draws.length - 1;
      while (j > 0 && S.draws[j].date > t) j--;
      go(j);
    };
  }

  function seg(id, opts, cur) {
    return `<div class="seg" id="${id}">${opts
      .map(([v, l]) => `<button data-v="${v}" class="${String(v) === String(cur) ? "on" : ""}">${l}</button>`)
      .join("")}</div>`;
  }
  function bindSeg(id, key, rerender) {
    const el = $("#" + id);
    if (!el) return;
    el.onclick = (e) => {
      const b = e.target.closest("button[data-v]");
      if (!b) return;
      const raw = b.dataset.v;
      S.ui[key] = /^\d+$/.test(raw) ? +raw : raw;
      saveUi();
      rerender();
    };
  }

  function renderStats() {
    const v = $("#view-stats");
    if (!S.idx) return;
    const { stMode: mode, stWin: W, stMetric: metric } = S.ui;
    const st = windowStats(mode, W);
    const vals = metric === "freq" ? st.freq : st.gan;
    const max = Math.max(...vals, 1),
      min = Math.min(...vals);
    const isDe = mode === "de";
    const color = (x) => {
      const t = (x - min) / (max - min || 1);
      const base = metric === "gan" ? "245,158,11" : isDe ? "225,29,72" : "14,165,233";
      return `background:rgba(${base},${(0.08 + t * 0.82).toFixed(2)});color:${t > 0.55 ? "#fff" : "inherit"}`;
    };
    const ranked = N2.map((n, k) => ({ n, f: st.freq[k], g: st.gan[k], mg: (isDe ? S.idx.deGan : S.idx.loGan)[k].max }));
    const topF = ranked.slice().sort((a, b) => b.f - a.f).slice(0, 10);
    const lowF = ranked.slice().sort((a, b) => a.f - b.f).slice(0, 10);
    const topG = ranked.slice().sort((a, b) => b.g - a.g).slice(0, 10);
    const expF = isDe ? st.span / 100 : (st.span * 27) / 100;
    const hmax = Math.max(...st.head, ...st.tail, 1);
    const bars = (arr) =>
      `<div class="bars">${arr
        .map((x, i) => `<div><em>${x}</em><i style="height:${((x / hmax) * 100).toFixed(1)}%;${isDe ? "background:var(--red)" : ""}"></i><span>${i}</span></div>`)
        .join("")}</div>`;

    v.innerHTML = `
      <div class="controls">
        ${seg("stMode", [["lo", "Lô tô (27 giải)"], ["de", "Đề (2 số ĐB)"]], mode)}
        ${seg("stWin", [[30, "30 kỳ"], [100, "100 kỳ"], [365, "365 kỳ"], ["all", "Tất cả"]], W)}
      </div>
      <div class="card">
        <div class="card-h"><h2 class="card-t">Bản đồ 00–99</h2></div>
        ${seg("stMetric", [["freq", "Tần suất về"], ["gan", "Số kỳ gan"]], metric)}
        <div class="card-s" style="margin:8px 2px 10px">${
          metric === "freq"
            ? `Số lần về trong ${st.span} kỳ gần nhất · trung bình ${expF.toFixed(1)} lần/số`
            : "Số kỳ liên tiếp chưa về tính đến kỳ mới nhất"
        }</div>
        <div class="heat">${N2.map((n, k) => `<button data-n="${n}" style="${color(vals[k])}">${n}<small>${vals[k]}</small></button>`).join("")}</div>
        <div class="legend"><span>${min}</span><span class="bar" style="background:linear-gradient(90deg, rgba(${
          metric === "gan" ? "245,158,11" : isDe ? "225,29,72" : "14,165,233"
        },.1), rgba(${metric === "gan" ? "245,158,11" : isDe ? "225,29,72" : "14,165,233"},.9))"></span><span>${max}</span></div>
      </div>
      <div class="two">
        <div class="card"><h2 class="card-t" style="font-size:15px">Về nhiều nhất</h2>
          <ul class="list">${topF.map((x) => `<li>${chip(x.n, "sm" + (isDe ? " de" : ""))}<span class="grow"></span><span class="val">${x.f}</span></li>`).join("")}</ul></div>
        <div class="card"><h2 class="card-t" style="font-size:15px">Về ít nhất</h2>
          <ul class="list">${lowF.map((x) => `<li>${chip(x.n, "sm" + (isDe ? " de" : ""))}<span class="grow"></span><span class="val">${x.f}</span></li>`).join("")}</ul></div>
      </div>
      <div class="card"><div class="card-h"><h2 class="card-t">Gan lâu nhất</h2><span class="card-s">hiện tại / kỷ lục 2022–nay</span></div>
        <ul class="list">${topG
          .map(
            (x, i) =>
              `<li><span class="rank">${i + 1}</span>${chip(x.n, "sm" + (isDe ? " de" : ""))}<div class="grow">${meter(
                x.g / (x.mg || 1),
                "amber"
              )}</div><span class="val">${x.g}<span class="sub"> / ${x.mg}</span></span></li>`
          )
          .join("")}</ul></div>
      <div class="card"><h2 class="card-t">Đầu số</h2>${bars(st.head)}</div>
      <div class="card"><h2 class="card-t">Đuôi số</h2>${bars(st.tail)}</div>`;
    bindSeg("stMode", "stMode", renderStats);
    bindSeg("stWin", "stWin", renderStats);
    bindSeg("stMetric", "stMetric", renderStats);
  }

  function renderPredict() {
    const v = $("#view-predict");
    if (!S.pred) {
      v.innerHTML = `<div class="card"><div class="skeleton"></div><div class="card-s" style="margin-top:8px">Đang chạy thuật toán…</div></div>`;
      return;
    }
    const isDe = S.ui.prMode === "de";
    const spRep = isDe ? ensureSpRep() : null;
    const spMetaMap = (SX && SX.SPECIAL_DEEP_MODEL_META) || {};
    const spModelKeys = Object.keys(spMetaMap);

    let model = S.ui.prModel || "ens";
    if (isDe && spRep) {
      if (model !== "ens" && !spMetaMap[model]) model = "ens";
    } else {
      if (model !== "ens" && !E.MODEL_METADATA[model]) model = "ens";
    }

    const pr = isDe ? S.pred.de : S.pred.lo;
    const base = isDe ? P_DE : P_LO;
    const gans = isDe ? S.idx.deGan : S.idx.loGan;

    if (isDe && spRep) {
      const wMap = spRep.model_weights || {};
      let items;
      if (model === "ens") {
        items = spRep.ranked_100;
      } else {
        items = spRep.ranked_100.slice().sort((a, b) => (b.models[model] || 0) - (a.models[model] || 0));
      }
      const getP = (it) => (model === "ens" ? it.probability : it.models[model] || 0.01);
      const maxP = getP(items[0]) || 1;
      const shown = S.ui.prShowAll ? items : items.slice(0, 36);

      v.innerHTML = `
        <div class="controls">
          ${seg("prMode", [["lo", "Lô tô (16 mô hình)"], ["de", "Đề V5 (15 thuật toán)"]], "de")}
          <select class="select" id="prSpComb">
            ${Object.entries(SX.SPECIAL_COMBINER_METHODS)
              .map(([ck, cm]) => `<option value="${ck}" ${activeSpComb() === ck ? "selected" : ""}>🔗 ${esc(cm.short)}</option>`)
              .join("")}
          </select>
          <select class="select" id="prModel">
            <option value="ens" ${model === "ens" ? "selected" : ""}>👑 Tổng hợp 15 thuật toán Giải ĐB V5</option>
            ${spModelKeys
              .map((k) => `<option value="${k}" ${model === k ? "selected" : ""}>${esc(spMetaMap[k])} (${((wMap[k] || 0) * 100).toFixed(0)}%)</option>`)
              .join("")}
          </select>
        </div>

        <div class="card">
          <div class="card-h">
            <div>
              <h2 class="card-t">${model === "ens" ? "Top Giải Đặc Biệt V5" : esc(spMetaMap[model])}</h2>
              <div class="card-s">Kỳ ${fmtD(spRep.target_date)} · ${esc(spRep.target_station)} · chuẩn 1,00%</div>
            </div>
          </div>
          <ul class="list">${shown
            .map((it, i) => {
              const p = getP(it);
              const tags = (it.bridge_tags || []).slice(0, 3).join(", ");
              return `<li data-n="${it.number}" data-m="de"><span class="rank">${i + 1}</span>${chip(it.number, "sm de")}
                <div class="grow">${meter(p / maxP, "red")}<div class="sub">Bộ ${it.bo} · Tổng ${it.tong} · gan ${it.gan_db}${tags ? " · " + esc(tags) : ""}</div></div>
                <span class="val">${pct(p, 2)}</span></li>`;
            })
            .join("")}</ul>
          ${S.ui.prShowAll ? "" : `<button class="btn ghost" id="prAll" style="margin-top:10px">Xem đủ 100 số Đề</button>`}
        </div>

        <div class="card">
          <div class="card-h"><h2 class="card-t">🌉 Cầu Đề 107 chữ số đang thông</h2><span class="card-s">${spRep.active_bridges.length} cầu</span></div>
          <ul class="list">${spRep.active_bridges
            .map(
              (b) => `<li>
              <div class="grow"><div class="small" style="font-weight:700">${esc(b.bridge_type)} · <span style="color:var(--red)">${esc(b.predicted_value)}</span></div>
              <div class="sub">${esc(b.position_label)}</div></div>
              <span class="badge ${b.streak_days >= 2 ? "green" : ""}">${b.streak_days > 0 ? `Thông ${b.streak_days}k` : "Hồi"} (${b.recent_hits}/${b.recent_window})</span>
            </li>`
            )
            .join("")}</ul>
        </div>`;

      bindSeg("prMode", "prMode", () => {
        S.ui.prModel = "ens";
        S.ui.prShowAll = false;
        saveUi();
        renderPredict();
      });
      $("#prSpComb").onchange = (e) => {
        S.ui.spComb = e.target.value;
        saveUi();
        S.pred = null;
        S.spRep = null;
        renderPredict();
        computePredictionsSoon();
      };
      $("#prModel").onchange = (e) => {
        S.ui.prModel = e.target.value;
        saveUi();
        renderPredict();
      };
      const all = $("#prAll");
      if (all) all.onclick = () => { S.ui.prShowAll = true; renderPredict(); };
      return;
    }

    const items = model === "ens" ? pr.items : pr.modelRank[model]._top.map((n) => pr.byNum[n]);
    const getP = (it) => (model === "ens" ? it.p : it.m[model]);
    const maxP = getP(items[0]) || 1;
    const shown = S.ui.prShowAll ? items : items.slice(0, 30);
    const meta = model === "ens" ? null : E.MODEL_METADATA[model];

    v.innerHTML = `
      <div class="controls">
        ${seg("prMode", [["lo", "Lô tô (16 mô hình)"], ["de", "Đề V5 (15 thuật toán)"]], "lo")}
        <select class="select" id="prModel">
          <option value="ens" ${model === "ens" ? "selected" : ""}>Tổng hợp 16 thuật toán Lô</option>
          ${E.MODEL_KEYS.map((k) => `<option value="${k}" ${model === k ? "selected" : ""}>${esc(E.MODEL_METADATA[k].name)}</option>`).join("")}
        </select>
      </div>
      <div class="card">
        <div class="card-h"><div><h2 class="card-t">${model === "ens" ? "Bảng xếp hạng 100 số Lô" : esc(meta.name)}</h2>
          <div class="card-s">Kỳ ${fmtD(pr.target_date)} · ${esc(pr.target_station)} · chuẩn ${pct(base, 1)}</div></div></div>
        ${meta ? `<div class="note" style="margin:0 0 10px">${esc(meta.desc)} <span class="badge">${esc(meta.school)}</span></div>` : ""}
        <ul class="list">${shown
          .map((it, i) => {
            const p = getP(it);
            return `<li data-n="${it.n}"><span class="rank">${i + 1}</span>${chip(it.n, "sm hot")}
            <div class="grow">${meter(p / maxP, "")}<div class="sub">${model === "ens" ? `${it.c}/16 đồng thuận · ` : `tổng hợp #${it.rank} · `}gan ${gans[+it.n].cur}</div></div>
            <span class="val">${pct(p, 1)}</span></li>`;
          })
          .join("")}</ul>
        ${S.ui.prShowAll ? "" : `<button class="btn ghost" id="prAll" style="margin-top:10px">Xem đủ 100 số</button>`}
      </div>
      <div class="card"><h2 class="card-t">Top 5 của từng thuật toán</h2><div class="card-s" style="margin-bottom:6px">Chạm tên thuật toán để xem bảng riêng</div>
        <ul class="list">${E.MODEL_KEYS.map(
          (k) => `<li><button class="grow small" style="text-align:left;font-weight:600" data-model="${k}">${esc(E.MODEL_METADATA[k].name)}</button>
          <span class="row" style="gap:4px">${pr.modelRank[k]._top.slice(0, 5).map((n) => chip(n, "sm")).join("")}</span></li>`
        ).join("")}</ul></div>`;
    bindSeg("prMode", "prMode", () => {
      S.ui.prModel = "ens";
      S.ui.prShowAll = false;
      saveUi();
      renderPredict();
    });
    $("#prModel").onchange = (e) => {
      S.ui.prModel = e.target.value;
      saveUi();
      renderPredict();
    };
    const all = $("#prAll");
    if (all) all.onclick = () => { S.ui.prShowAll = true; renderPredict(); };
    v.querySelectorAll("[data-model]").forEach(
      (b) =>
        (b.onclick = () => {
          S.ui.prModel = b.dataset.model;
          S.ui.prShowAll = false;
          saveUi();
          renderPredict();
          window.scrollTo({ top: 0, behavior: "smooth" });
        })
    );
  }

  /* ---------- Giải Mã Giấc Mơ (Sổ Mơ Dân Gian + Cầu ĐB V5 + Google Gemini AI) ---------- */
  function runDreamOfflineAnalysis(customText) {
    if (!DR) return null;
    const txt = (customText !== undefined ? customText : S.ui.drmText || "").trim();
    if (!txt) return null;
    S.ui.drmText = txt;
    saveUi();
    const lotoRes = S.pred ? slimToEngineRes(S.pred.lo) : null;
    const spRep = ensureSpRep();
    S.dreamRes = DR.analyzeDreamOffline(txt, lotoRes, spRep, null);
    return S.dreamRes;
  }

  async function runDreamGeminiAnalysis() {
    if (!DR || S.dreamBusy) return;
    const inp = $("#drmInput");
    const txt = (inp ? inp.value : S.ui.drmText || "").trim();
    if (!txt) {
      toast("Hãy nhập nội dung giấc mơ trước khi giải mã!");
      if (inp) inp.focus();
      return;
    }
    runDreamOfflineAnalysis(txt);

    const keyInp = $("#drmApiKey");
    const mdlSel = $("#drmModelSel");
    const cfg = DR.loadDreamConfig();
    const apiKey = (keyInp ? keyInp.value : cfg.gemini_api_key || "").trim();
    const modelId = (mdlSel ? mdlSel.value : cfg.gemini_model) || DR.DEFAULT_GEMINI_MODEL;

    if (!apiKey) {
      renderDream();
      toast("Hãy dán Google Gemini API Key ở mục Cấu hình AI bên dưới để gọi AI Gemini (đã hiện kết quả Sổ Mơ & Cầu V5)!", 4200);
      const apiCard = $("#drmApiCard");
      if (apiCard) apiCard.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    DR.saveDreamApiSettings(apiKey, modelId);
    S.dreamBusy = true;
    renderDream();

    try {
      const lotoRes = S.pred ? slimToEngineRes(S.pred.lo) : null;
      const spRep = ensureSpRep();
      const res = await DR.decodeDreamWithGemini(apiKey, txt, modelId, lotoRes, spRep, null);
      S.dreamRes = res;
      if (res.ai_model_used && !S.discoveredModels.includes(res.ai_model_used)) {
        S.discoveredModels.unshift(res.ai_model_used);
      }
      DR.appendDreamHistory({
        time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
        dream_text: txt,
        bach_thu_de: res.bach_thu_de_mo,
      });
      toast(`✨ AI Gemini đã giải mã xong → Bạch thủ Đề Mơ: ${res.bach_thu_de_mo}`);
    } catch (err) {
      if (S.dreamRes) {
        S.dreamRes.ai_response_text = `⚠️ ${err.message || err}`;
        S.dreamRes.ai_model_used = "Lỗi kết nối";
      }
      toast(err.message || "Không thể gọi Gemini API", 4200);
    } finally {
      S.dreamBusy = false;
      renderDream();
    }
  }

  function renderDream() {
    const v = $("#view-dream");
    if (!v) return;
    if (!DR) {
      v.innerHTML = `<div class="card"><div class="card-s">Đang nạp mô-đun Giải mã giấc mơ…</div></div>`;
      return;
    }

    const cfg = DR.loadDreamConfig();
    if (!S.ui.drmText) {
      S.ui.drmText = DR.QUICK_DREAM_SAMPLES[0][1];
    }
    if (!S.dreamRes || S.dreamRes.dream_text !== S.ui.drmText.trim()) {
      const prevAi = S.dreamRes && S.dreamRes.dream_text === S.ui.drmText.trim() ? S.dreamRes.ai_response_text : "";
      const prevMdl = S.dreamRes && S.dreamRes.dream_text === S.ui.drmText.trim() ? S.dreamRes.ai_model_used : "";
      runDreamOfflineAnalysis(S.ui.drmText);
      if (prevAi && S.dreamRes) {
        S.dreamRes.ai_response_text = prevAi;
        S.dreamRes.ai_model_used = prevMdl;
      }
    }

    const res = S.dreamRes;
    const hasKey = (cfg.gemini_api_key || "").length >= 15;
    const modelOptions = Object.entries(DR.GEMINI_MODELS).map(([k, l]) => [k, l]);
    for (const dm of S.discoveredModels) {
      if (!DR.GEMINI_MODELS[dm]) modelOptions.push([dm, `✨ ${dm} (Từ API Key)`]);
    }
    if (cfg.gemini_model && !modelOptions.some(([k]) => k === cfg.gemini_model)) {
      modelOptions.push([cfg.gemini_model, `✨ ${cfg.gemini_model}`]);
    }

    const dictEntries = DR.searchDreamDictionary(S.ui.drmQ || "", S.ui.drmCat || "all", 35);
    const hist = cfg.history || [];

    v.innerHTML = `
      <div class="card dream-hero">
        <div class="row between" style="margin-bottom:8px">
          <div>
            <h2 class="card-t" style="color:#fff">🌙 Kể giấc mơ cần giải mã</h2>
            <div class="card-s">Tự động tách con số/biển số trong mơ & đối chiếu 15 thuật toán Đề V5</div>
          </div>
        </div>
        <textarea class="textarea-txt" id="drmInput" rows="3" placeholder="VD: Đêm qua tôi mơ thấy rắn vàng bò vào nhà và nhặt được tờ tiền đuôi 68...">${esc(S.ui.drmText)}</textarea>
        <div class="pill-row">
          ${DR.QUICK_DREAM_SAMPLES.map(([lbl], idx) => `<button class="pill" data-drmsample="${idx}">${esc(lbl)}</button>`).join("")}
        </div>
        ${
          hist.length
            ? `<div class="card-s" style="margin-bottom:8px">Gần đây: ${hist
                .slice(0, 3)
                .map((h, idx) => `<button class="pill" style="padding:3px 8px;font-size:11.5px" data-drmhist="${idx}">${esc(h.dream_text.slice(0, 22))}… (${esc(h.bach_thu_de)})</button>`)
                .join(" ")}</div>`
            : ""
        }
        <div class="btn-grid2">
          <button class="btn ghost" id="btnDrmOffline" style="background:rgba(255,255,255,.18);color:#fff;border-color:rgba(255,255,255,.32)">🔍 Tra Sổ Mơ & Cầu</button>
          <button class="btn purple" id="btnDrmAi" ${S.dreamBusy ? "disabled" : ""}>${S.dreamBusy ? "⏳ AI đang giải…" : "✨ Hỏi AI Gemini"}</button>
        </div>
      </div>

      ${
        res
          ? `
      <div class="card">
        <div class="card-h">
          <div>
            <h2 class="card-t">🎯 Chốt số giấc mơ hội tụ cầu</h2>
            <div class="card-s">Kỳ ${esc(res.target_date)} · Đài ${esc(res.target_station)}</div>
          </div>
          <button class="btn sm ghost" id="btnDrmCopy">📋 Chép</button>
        </div>

        <div class="kpis" style="margin-bottom:10px">
          <div class="kpi red"><div class="k">Bạch thủ Đề mơ</div><div class="v">${esc(res.bach_thu_de_mo)}</div><div class="d">ưu tiên vượt lọc 36</div></div>
          <div class="kpi red"><div class="k">Song thủ Đề</div><div class="v">${esc(res.song_thu_de_mo.join(" · "))}</div><div class="d">hội tụ Đề V5</div></div>
          <div class="kpi blue"><div class="k">Song thủ Lô</div><div class="v">${esc(res.song_thu_lo_mo.join(" · "))}</div><div class="d">16 thuật toán Lô</div></div>
        </div>

        <div class="card-s" style="margin-bottom:6px">Dàn mơ hội tụ (chạm vào số để xem phân giải chi tiết):</div>
        <div class="hero-chips" style="margin-top:0;margin-bottom:8px">
          ${res.dan_mo_hoi_tu.map((n, idx) => chip(n, idx === 0 ? "de" : "hot")).join("")}
        </div>
        <div class="card-s" style="margin-bottom:10px">3 Càng gợi ý: <b>${esc(res.ba_cang_goi_y.join(", "))}</b></div>

        <ul class="list">
          ${(res.ranked_candidates || [])
            .slice(0, 10)
            .map(
              (c) => `<li data-n="${c.number}" data-m="de">
              ${chip(c.number, "sm " + (c.in_loai_36 ? "elim" : c.de_rank <= 20 ? "de" : "hot"))}
              <div class="grow">
                <div class="small" style="font-weight:700">Điểm hội tụ: <span style="color:var(--${c.confluence_score >= 68 ? "green" : "accent-strong"})">${c.confluence_score}/100</span> · Đề #${c.de_rank} · Lô #${c.loto_rank}</div>
                <div class="sub">${esc(c.verdict_badge)}${c.bridge_tags.length ? " · " + esc(c.bridge_tags.join(", ")) : ""}</div>
              </div>
            </li>`
            )
            .join("")}
        </ul>
      </div>

      <div class="card">
        <div class="card-h">
          <h2 class="card-t">${
            res.ai_response_text
              ? `✨ Luận giải AI Gemini (${esc(res.ai_model_used)})`
              : "📖 Luận giải Sổ Mơ & Đối chiếu Đề V5"
          }</h2>
        </div>
        <div class="ai-prose">${esc(
          res.ai_response_text
            ? `${res.ai_response_text}\n\n────────────────────────\n${res.offline_summary_text}`
            : res.offline_summary_text
        )}</div>
      </div>`
          : ""
      }

      <div class="card" id="drmApiCard">
        <div class="card-h">
          <div>
            <h2 class="card-t">🤖 Kết nối Google Gemini API</h2>
            <div class="card-s">${
              hasKey
                ? `🟢 Đã lưu Key (${esc(cfg.gemini_api_key.slice(0, 6))}…${esc(cfg.gemini_api_key.slice(-4))}) trên iPhone`
                : "⚪ Chưa gắn Key — gắn Key miễn phí để AI Gemini trực tiếp trả lời"
            }</div>
          </div>
          <a class="link" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Lấy Key ↗</a>
        </div>
        <div class="row" style="margin-bottom:8px">
          <input class="input-txt grow" id="drmApiKey" type="password" placeholder="Dán Gemini API Key (AIza...)" value="${esc(cfg.gemini_api_key || "")}">
          <button class="btn sm ghost" id="btnDrmKeyVis" type="button">Hiện</button>
        </div>
        <select class="select" id="drmModelSel" style="margin-bottom:8px">
          ${modelOptions
            .map(([k, l]) => `<option value="${esc(k)}" ${cfg.gemini_model === k ? "selected" : ""}>${esc(l)}</option>`)
            .join("")}
        </select>
        <div class="btn-grid2">
          <button class="btn sm" id="btnDrmSaveKey" style="width:100%;height:40px">💾 Lưu Key</button>
          <button class="btn sm ghost" id="btnDrmTestKey" style="width:100%;height:40px">🔌 Kiểm tra API</button>
        </div>
        <div class="note">Khóa API chỉ lưu riêng tư trong bộ nhớ trình duyệt trên chiếc iPhone của bạn, tự động chọn mô hình còn hạn mức miễn phí (Flash-Lite / Flash / Gemma 3) chống lỗi hết quota.</div>
      </div>

      <div class="card">
        <div class="card-h">
          <div>
            <h2 class="card-t">📚 Cẩm nang Sổ Mơ Dân Gian</h2>
            <div class="card-s">${DR.DREAM_DICTIONARY.length} mục · chạm vào mục bất kỳ để giải ngay</div>
          </div>
        </div>
        <div class="controls" style="margin-bottom:8px">
          <select class="select" id="drmCatSel">
            ${Object.entries(DR.DREAM_CATEGORIES)
              .map(([ck, cl]) => `<option value="${ck}" ${S.ui.drmCat === ck ? "selected" : ""}>${esc(cl)}</option>`)
              .join("")}
          </select>
          <input class="input-txt" id="drmSearchInp" type="search" placeholder="🔎 Tìm giấc mơ (rắn, tiền, răng, cháy, 68)..." value="${esc(S.ui.drmQ || "")}">
        </div>
        <ul class="list" id="drmDictList">
          ${renderDreamDictRowsHtml(dictEntries)}
        </ul>
      </div>`;

    const inp = $("#drmInput");
    if (inp) {
      inp.oninput = (e) => {
        S.ui.drmText = e.target.value;
      };
    }
    v.querySelectorAll("[data-drmsample]").forEach((b) => {
      b.onclick = () => {
        const pair = DR.QUICK_DREAM_SAMPLES[+b.dataset.drmsample];
        if (pair) {
          runDreamOfflineAnalysis(pair[1]);
          renderDream();
        }
      };
    });
    v.querySelectorAll("[data-drmhist]").forEach((b) => {
      b.onclick = () => {
        const item = hist[+b.dataset.drmhist];
        if (item && item.dream_text) {
          runDreamOfflineAnalysis(item.dream_text);
          renderDream();
        }
      };
    });
    $("#btnDrmOffline").onclick = () => {
      const val = ($("#drmInput").value || "").trim();
      if (!val) {
        toast("Vui lòng nhập nội dung giấc mơ!");
        return;
      }
      runDreamOfflineAnalysis(val);
      renderDream();
      toast(`Đã đối chiếu Sổ Mơ & Cầu Đề V5 → BT Đề: ${S.dreamRes.bach_thu_de_mo}`);
    };
    $("#btnDrmAi").onclick = () => runDreamGeminiAnalysis();

    const btnCopy = $("#btnDrmCopy");
    if (btnCopy && res) {
      btnCopy.onclick = () =>
        copyText(
          `🌙 Giấc mơ (${res.target_date}): BT Đề ${res.bach_thu_de_mo} | ST Đề ${res.song_thu_de_mo.join("-")} | ST Lô ${res.song_thu_lo_mo.join("-")} | Dàn: ${res.dan_mo_hoi_tu.join(", ")} | 3C: ${res.ba_cang_goi_y.join(", ")}`,
          "chốt số giấc mơ"
        );
    }

    $("#btnDrmKeyVis").onclick = () => {
      const ki = $("#drmApiKey");
      const vis = ki.type === "password";
      ki.type = vis ? "text" : "password";
      $("#btnDrmKeyVis").textContent = vis ? "Ẩn" : "Hiện";
    };
    $("#btnDrmSaveKey").onclick = () => {
      const kVal = ($("#drmApiKey").value || "").trim();
      const mVal = $("#drmModelSel").value;
      DR.saveDreamApiSettings(kVal, mVal);
      renderDream();
      toast(kVal ? "✅ Đã lưu Gemini API Key trên iPhone!" : "Đã xoá Gemini API Key.");
    };
    $("#btnDrmTestKey").onclick = async () => {
      const kVal = ($("#drmApiKey").value || "").trim();
      const mVal = $("#drmModelSel").value;
      if (!kVal) {
        toast("Vui lòng dán Gemini API Key trước khi kiểm tra!");
        return;
      }
      const btn = $("#btnDrmTestKey");
      btn.disabled = true;
      btn.textContent = "⏳ Đang thử…";
      const rep = await DR.verifyGeminiApiKey(kVal, mVal);
      btn.disabled = false;
      btn.textContent = "🔌 Kiểm tra API";
      if (Array.isArray(rep.discoveredModels)) {
        for (const dm of rep.discoveredModels.slice(0, 10)) {
          if (!S.discoveredModels.includes(dm)) S.discoveredModels.push(dm);
        }
      }
      if (rep.ok) {
        DR.saveDreamApiSettings(kVal, mVal);
        renderDream();
      }
      toast(rep.message, 4200);
    };

    $("#drmCatSel").onchange = (e) => {
      S.ui.drmCat = e.target.value;
      saveUi();
      refreshDreamDictOnly();
    };
    $("#drmSearchInp").oninput = (e) => {
      S.ui.drmQ = e.target.value;
      refreshDreamDictOnly();
    };
    bindDreamDictClicks();
  }

  function renderDreamDictRowsHtml(entries) {
    if (!entries.length) {
      return `<li><span class="card-s">Không tìm thấy mục cố định — bạn hãy nhập trực tiếp lên ô trên và bấm <b>✨ Hỏi AI Gemini</b>!</span></li>`;
    }
    return entries
      .map(
        (e, idx) => `<li data-dicttitle="${esc(e.title)}" style="cursor:pointer">
        <div class="grow">
          <div class="small" style="font-weight:700">${esc(e.title)}</div>
          <div class="sub">${esc(e.meaning)}</div>
        </div>
        <div style="text-align:right;flex:none">
          <div class="small" style="font-weight:800;color:var(--red)">${esc(e.numbers_2d.join(", "))}</div>
          <div class="sub">3C: ${esc(e.numbers_3d.join(", "))}</div>
        </div>
      </li>`
      )
      .join("");
  }

  function refreshDreamDictOnly() {
    const ul = $("#drmDictList");
    if (!ul || !DR) return;
    const entries = DR.searchDreamDictionary(S.ui.drmQ || "", S.ui.drmCat || "all", 35);
    ul.innerHTML = renderDreamDictRowsHtml(entries);
    bindDreamDictClicks();
  }

  function bindDreamDictClicks() {
    const ul = $("#drmDictList");
    if (!ul) return;
    ul.querySelectorAll("li[data-dicttitle]").forEach((li) => {
      li.onclick = () => {
        const title = li.getAttribute("data-dicttitle");
        if (title) {
          runDreamOfflineAnalysis(title);
          renderDream();
          window.scrollTo({ top: 0, behavior: "smooth" });
          toast(`Đã chọn: ${title}`);
        }
      };
    });
  }

  function renderMore() {
    const v = $("#view-more");
    const first = S.draws[0],
      last = S.draws[S.draws.length - 1];
    const extra = JSON.parse(localStorage.getItem(LS_EXTRA) || "[]").length;
    const lastSync = localStorage.getItem("xsmb_lastsync");
    const standalone = window.navigator.standalone || matchMedia("(display-mode: standalone)").matches;
    const spMetaMap = (SX && SX.SPECIAL_DEEP_MODEL_META) || {};
    v.innerHTML = `
      <div class="card">
        <h2 class="card-t">Dữ liệu trên máy</h2>
        <div style="margin-top:8px">
          <div class="kv"><span>Số kỳ</span><span>${S.draws.length.toLocaleString("vi")}</span></div>
          <div class="kv"><span>Từ ngày</span><span>${first ? fmtD(first.date) : "--"}</span></div>
          <div class="kv"><span>Đến kỳ</span><span>${last ? `${dayName(last.date)} ${fmtD(last.date)}` : "--"}</span></div>
          <div class="kv"><span>Kỳ tải thêm trên máy</span><span>${extra}</span></div>
          <div class="kv"><span>Lần kiểm tra gần nhất</span><span>${lastSync ? new Date(lastSync).toLocaleString("vi") : "--"}</span></div>
          <div class="kv"><span>Trạng thái</span><span>${
            latestDate() >= expectedLatest()
              ? `<span class="badge green">Mới nhất</span>`
              : `<span class="badge red">Chưa có kỳ ${fmtDs(expectedLatest())}</span>`
          }</span></div>
        </div>
        <button class="btn" id="moreSync" style="margin-top:12px">Cập nhật kết quả mới</button>
        <div class="note">App tự kiểm tra kết quả mới mỗi lần mở và mỗi khi quay lại app sau 18:40. Nguồn: GitHub Actions cập nhật tự động hằng ngày lúc 18:50 & 20:00 + nguồn XSMB công khai. Không cần mạng vẫn tra cứu và giải mơ Sổ Mơ Offline bình thường.</div>
      </div>
      <div class="card install-tip ${standalone ? "" : "show"}">
        <h2 class="card-t">Cài lên màn hình chính iPhone</h2>
        <ol class="steps">
          <li>Mở trang này bằng <b>Safari</b>.</li>
          <li>Bấm nút <b>Chia sẻ</b> (hình vuông có mũi tên lên).</li>
          <li>Chọn <b>Thêm vào MH chính</b>, rồi bấm <b>Thêm</b>.</li>
        </ol>
      </div>
      <div class="card">
        <h2 class="card-t">15 thuật toán Giải Đặc Biệt V5</h2>
        <ul class="list" style="margin-top:6px">${Object.values(spMetaMap)
          .map((name) => `<li style="display:block"><div class="small" style="font-weight:700">${esc(name)}</div></li>`)
          .join("")}</ul>
      </div>
      <div class="card">
        <h2 class="card-t">16 thuật toán Lô tô 27 giải</h2>
        <ul class="list" style="margin-top:6px">${E.MODEL_KEYS.map(
          (k) =>
            `<li style="display:block"><div class="small" style="font-weight:700">${esc(E.MODEL_METADATA[k].name)} <span class="badge">${esc(
              E.MODEL_METADATA[k].school
            )}</span></div><div class="sub" style="margin-top:2px">${esc(E.MODEL_METADATA[k].desc)}</div></li>`
        ).join("")}</ul>
      </div>
      <div class="card">
        <h2 class="card-t">Lưu ý</h2>
        <div class="small" style="color:var(--text-2);margin-top:6px">Kết quả xổ số là ngẫu nhiên. Các con số % là ước tính thống kê đa mô hình từ dữ liệu lịch sử nhiều năm, dùng để xem kết quả và tham khảo nghiên cứu số liệu.</div>
        <button class="btn ghost" id="moreReset" style="margin-top:12px">Xoá bộ nhớ đệm và tải lại bản mới nhất</button>
      </div>
      <div class="card-s" style="text-align:center;margin:10px 0">XSMB Nghiên Cứu · bản 2.1 (Đề V5 & Giải Mơ AI Gemini)</div>`;
    $("#moreSync").onclick = () => syncOnline(true);
    $("#moreReset").onclick = async () => {
      if (!confirm("Xoá bộ nhớ đệm tạm và tải lại phiên bản mới nhất? (Khóa Gemini API & lịch sử theo dõi vẫn được giữ nguyên)")) return;
      localStorage.removeItem(LS_EXTRA);
      localStorage.removeItem(LS_PRED);
      if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
      if (navigator.serviceWorker) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const r of regs) await r.unregister();
      }
      location.reload();
    };
  }

  /* ---------- Chi tiết số (bottom sheet) ---------- */
  function openDetail(n, mode) {
    S.ui.dtMode = mode || S.ui.dtMode || "lo";
    renderDetail(n);
    $("#sheet").classList.add("open");
    $("#sheetBackdrop").classList.add("open");
    document.body.style.overflow = "hidden";
    $("#sheetBody").scrollTop = 0;
  }
  function closeDetail() {
    $("#sheet").classList.remove("open");
    $("#sheetBackdrop").classList.remove("open");
    document.body.style.overflow = "";
  }
  function renderDetail(n) {
    const k = +n;
    const ix = S.idx;
    if (!ix) return;
    const nT = ix.n;
    const loPos = ix.loPos[k],
      dePos = ix.dePos[k];
    const cntIn = (W) => {
      let c = 0,
        days = 0;
      for (let i = Math.max(0, nT - W); i < nT; i++) {
        const x = ix.loCnt[i][k];
        c += x;
        if (x) days++;
      }
      return { c, days };
    };
    const f30 = cntIn(30),
      f100 = cntIn(100),
      f365 = cntIn(365),
      fAll = cntIn(nT);
    const deIn = (W) => dePos.filter((i) => i >= nT - W).length;
    const lg = ix.loGan[k],
      dg = ix.deGan[k];
    const mode = S.ui.dtMode;
    const isDe = mode === "de";
    const spRep = ensureSpRep();
    const spItem = spRep ? spRep.ranked_100.find((x) => x.number === n) : null;
    const inLoai36 = spRep && (spRep.loai_36 || []).includes(n);

    const pr = S.pred ? (isDe ? S.pred.de : S.pred.lo) : null;
    const it = pr ? pr.byNum[n] : null;
    const loIt = S.pred ? S.pred.lo.byNum[n] : null,
      deIt = S.pred ? S.pred.de.byNum[n] : null;
    const mirror = n[1] + n[0];
    const lastLo = loPos.slice(-12).reverse().map((i) => S.draws[i]);
    const lastDe = dePos.slice(-8).reverse().map((i) => S.draws[i]);
    const avgGap = (pos) => (pos.length > 1 ? ((pos[pos.length - 1] - pos[0]) / (pos.length - 1)).toFixed(1) : "–");

    let modelBreakdownHtml = "";
    if (isDe && spItem && SX) {
      const spMeta = SX.SPECIAL_DEEP_MODEL_META;
      const spKeys = Object.keys(spMeta);
      const wMap = spRep.model_weights || {};
      const mVals = spKeys.map((mk) => spItem.models[mk] || 0.01);
      const maxM = Math.max(...mVals),
        minM = Math.min(...mVals);
      const rel = (x) => 0.12 + 0.88 * ((x - minM) / (maxM - minM || 1));
      modelBreakdownHtml = `
        <div class="mrow" style="background:var(--card-2);border-radius:10px;padding:8px;border:0">
          <div><div class="name">Tổng hợp 15 thuật toán Đề V5</div></div>
          <div class="pct">${pct(spItem.probability, 2)}</div>
          <div class="rk ${spItem.rank <= 10 ? "top" : ""}">#${spItem.rank}</div>
        </div>
        ${spKeys
          .map((mk) => {
            const pv = spItem.models[mk] || 0.01;
            const wPct = ((wMap[mk] || 0) * 100).toFixed(1);
            return `<div class="mrow">
              <div><div class="name">${esc(spMeta[mk])}</div>${meter(rel(pv), "red")}</div>
              <div class="pct">${pct(pv, 2)}</div>
              <div class="rk muted">${wPct}%</div>
            </div>`;
          })
          .join("")}`;
    } else if (it) {
      const mVals = E.MODEL_KEYS.map((m) => it.m[m]);
      const maxM = Math.max(...mVals),
        minM = Math.min(...mVals);
      const rel = (x) => 0.12 + 0.88 * ((x - minM) / (maxM - minM || 1));
      modelBreakdownHtml = `
        <div class="mrow" style="background:var(--card-2);border-radius:10px;padding:8px;border:0">
          <div><div class="name">Tổng hợp 16 thuật toán Lô</div></div>
          <div class="pct">${pct(it.p, 1)}</div>
          <div class="rk ${it.rank <= 10 ? "top" : ""}">#${it.rank}</div>
        </div>
        ${E.MODEL_KEYS.map((m) => {
          const rk = pr.modelRank[m][n];
          return `<div class="mrow"><div><div class="name">${esc(E.MODEL_METADATA[m].name)}</div>${meter(rel(it.m[m]), "")}</div><div class="pct">${pct(
            it.m[m],
            1
          )}</div><div class="rk ${rk <= 10 ? "top" : ""}">#${rk}</div></div>`;
        }).join("")}`;
    }

    $("#sheetBody").innerHTML = `
      <div class="detail-head">
        <div class="detail-num">${n}</div>
        <div class="grow">
          <div style="font-size:20px;font-weight:800">Số ${n} ${inLoai36 ? `<span class="badge red">Loại 36 ĐB</span>` : spItem && spItem.rank <= 16 ? `<span class="badge green">Dàn 16 EV</span>` : ""}</div>
          <div class="card-s">Lộn: <button class="link" data-n="${mirror}">${mirror}</button> · Đầu ${n[0]} · Đuôi ${n[1]} · Tổng ${(+n[0] + +n[1]) % 10}${spItem ? ` · Bộ ${spItem.bo}` : ""}</div>
          ${spItem && spItem.bridge_tags && spItem.bridge_tags.length ? `<div class="card-s" style="color:var(--accent-strong);font-weight:600">Cầu ĐB: ${esc(spItem.bridge_tags.join(" · "))}</div>` : ""}
        </div>
        <button class="close-x" id="dtClose" aria-label="Đóng">✕</button>
      </div>

      ${
        S.pred
          ? `<div class="kpis" style="margin-top:14px">
        <div class="kpi blue"><div class="k">Lô kỳ ${fmtDs(S.pred.lo.target_date)}</div><div class="v">${pct(loIt.p)}</div><div class="d">hạng ${loIt.rank}/100 · chuẩn ${pct(P_LO)}</div></div>
        <div class="kpi red"><div class="k">Đề V5 kỳ ${fmtDs(S.pred.de.target_date)}</div><div class="v">${pct(deIt.p, 2)}</div><div class="d">hạng ${deIt.rank}/100 · chuẩn 1%</div></div>
        <div class="kpi"><div class="k">Đồng thuận lô</div><div class="v">${loIt.c}/16</div><div class="d">${esc(loIt.tr || "")}</div></div>
      </div>`
          : ""
      }

      <div class="kpis" style="margin-top:8px">
        <div class="kpi amber"><div class="k">Gan lô</div><div class="v">${lg.cur}</div><div class="d">kỷ lục ${lg.max} kỳ</div></div>
        <div class="kpi amber"><div class="k">Gan đề</div><div class="v">${dg.cur}</div><div class="d">kỷ lục ${dg.max} kỳ</div></div>
        <div class="kpi"><div class="k">Chu kỳ lô TB</div><div class="v">${avgGap(loPos)}</div><div class="d">kỳ/lần</div></div>
      </div>

      <div class="card">
        <h2 class="card-t">Tần suất</h2>
        <table class="res-table" style="margin-top:6px">
          <tr><td style="width:auto">Khung</td><td class="small muted" style="text-align:right">Lô (nháy · ngày)</td><td class="small muted" style="text-align:right">Kỳ vọng</td><td class="small muted" style="text-align:right">Đề</td></tr>
          ${[
            ["30 kỳ", f30, 30],
            ["100 kỳ", f100, 100],
            ["365 kỳ", f365, 365],
            [`Tất cả ${nT}`, fAll, nT],
          ]
            .map(([l, f, W]) => {
              const w = Math.min(W, nT);
              return `<tr><td style="width:auto;color:var(--text);font-weight:600">${l}</td><td style="text-align:right" class="num"><b>${f.c}</b> · ${f.days}</td><td style="text-align:right" class="num muted">${(
                (w * 27) /
                100
              ).toFixed(1)}</td><td style="text-align:right" class="num"><b>${deIn(w)}</b></td></tr>`;
            })
            .join("")}
        </table>
      </div>

      ${
        it
          ? `<div class="card">
        <div class="card-h"><div><h2 class="card-t">${isDe ? "% theo 15 thuật toán Đề V5" : "% theo 16 thuật toán Lô"}</h2><div class="card-s">${
              isDe ? "Cột phải = trọng số thích nghi Hedge hiện tại" : `Hạng = vị trí của số ${n} trong từng thuật toán`
            }</div></div></div>
        ${seg("dtMode", [["lo", "Lô (16 mô hình)"], ["de", "Đề V5 (15 mô hình)"]], mode)}
        <div style="margin-top:8px">${modelBreakdownHtml}</div>
        ${!isDe && it.ex ? `<div class="note">${esc(it.ex)}</div>` : ""}
      </div>`
          : ""
      }

      <div class="card">
        <h2 class="card-t">Lần về gần đây</h2>
        <div class="card-s" style="margin:8px 0 6px">Lô (số nháy)</div>
        <div class="hist">${lastLo.map((d) => `<span class="${d.special_last2 === n ? "de" : ""}">${fmtD(d.date)}${d.last2_counts[n] > 1 ? ` ×${d.last2_counts[n]}` : ""}</span>`).join("") || `<span>Chưa về</span>`}</div>
        <div class="card-s" style="margin:12px 0 6px">Đề (giải ĐB)</div>
        <div class="hist">${lastDe.map((d) => `<span class="de">${fmtD(d.date)}</span>`).join("") || `<span>Chưa về đề từ 2022</span>`}</div>
      </div>`;
    $("#dtClose").onclick = closeDetail;
    bindSeg("dtMode", "dtMode", () => renderDetail(n));
  }

  /* ---------- Điều hướng ---------- */
  const TITLES = {
    home: "Hôm nay",
    results: "Kết quả",
    stats: "Thống kê",
    predict: "Thuật toán",
    dream: "Giải mã giấc mơ",
    more: "Dữ liệu",
  };
  const VIEWS = {
    home: renderHome,
    results: renderResults,
    stats: renderStats,
    predict: renderPredict,
    dream: renderDream,
    more: renderMore,
  };
  function show(view) {
    const target = VIEWS[view] ? view : "home";
    S.ui.view = target;
    saveUi();
    document.querySelectorAll(".view").forEach((s) => s.classList.toggle("active", s.id === "view-" + target));
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === target));
    $("#hdrTitle").textContent = TITLES[target];
    renderView(target);
    window.scrollTo(0, 0);
  }
  function renderView(view) {
    (VIEWS[view] || renderHome)();
  }
  function renderAll() {
    renderView(S.ui.view);
    setSyncState();
    const last = S.draws[S.draws.length - 1];
    if (last) $("#hdrSub").textContent = `XSMB · ${S.draws.length.toLocaleString("vi")} kỳ · đến ${fmtD(last.date)}`;
  }

  function bindGlobal() {
    $("#tabbar").onclick = (e) => {
      const t = e.target.closest(".tab");
      if (t) show(t.dataset.view);
    };
    $("#syncBtn").onclick = () => syncOnline(true);
    $("#sheetBackdrop").onclick = closeDetail;
    document.addEventListener("click", (e) => {
      const go = e.target.closest("[data-go]");
      if (go) {
        if (go.dataset.date) S.ui.resDate = go.dataset.date;
        show(go.dataset.go);
        return;
      }
      const el = e.target.closest("[data-n]");
      if (el && !e.target.closest("[data-model]")) {
        openDetail(
          el.dataset.n,
          el.dataset.m ||
            (el.closest(".pick.de,.chip.de") ||
            (S.ui.stMode === "de" && el.closest("#view-stats")) ||
            (S.ui.prMode === "de" && el.closest("#view-predict"))
              ? "de"
              : "lo")
        );
      }
    });
    let y0 = null;
    const sheet = $("#sheet"),
      body = $("#sheetBody");
    sheet.addEventListener(
      "touchstart",
      (e) => {
        y0 = body.scrollTop <= 0 ? e.touches[0].clientY : null;
      },
      { passive: true }
    );
    sheet.addEventListener(
      "touchmove",
      (e) => {
        if (y0 === null) return;
        const dy = e.touches[0].clientY - y0;
        if (dy > 0) sheet.style.transform = `translateY(${dy}px)`;
      },
      { passive: true }
    );
    sheet.addEventListener("touchend", (e) => {
      if (y0 === null) return;
      const dy = e.changedTouches[0].clientY - y0;
      sheet.style.transform = "";
      if (dy > 90) closeDetail();
      y0 = null;
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && latestDate() < expectedLatest()) syncOnline(false);
    });
    document.addEventListener("keydown", (e) => e.key === "Escape" && closeDetail());
  }

  async function init() {
    if (!VIEWS[S.ui.view]) S.ui.view = "home";
    bindGlobal();
    show(S.ui.view || "home");
    let bundled = null;
    try {
      bundled = await loadBundled();
    } catch (_e) {
      toast("Không đọc được dữ liệu kèm theo");
    }
    const extra = JSON.parse(localStorage.getItem(LS_EXTRA) || "[]");
    setDraws((bundled ? bundled.draws : []).concat(extra));
    S.bundledLatest = bundled ? bundled.latest : "0000";
    S.meta.updated = bundled && bundled.updated;
    S.pred = loadPredCache();
    renderAll();
    if (!S.pred) computePredictionsSoon();
    else {
      ensureSpRep();
      recordTracking();
    }
    if (latestDate() < expectedLatest()) syncOnline(false);
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      let hadController = Boolean(navigator.serviceWorker.controller);
      let refreshing = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (hadController && !refreshing) {
          refreshing = true;
          location.reload();
        }
      });
      navigator.serviceWorker
        .register("sw.js")
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }
  }
  init();
})();
