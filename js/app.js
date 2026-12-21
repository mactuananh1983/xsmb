/* XSMB Nghiên Cứu — app iPhone (PWA)
 * Dữ liệu: data/xsmb.json (kèm sẵn, máy chủ cập nhật hằng ngày) + bổ sung từ Internet.
 * Dự đoán: động cơ 16 thuật toán (js/engine.js, cùng động cơ với bản mobile cũ).
 */
(function () {
  "use strict";
  const E = window.XSMBEngine;
  const $ = (s, r = document) => r.querySelector(s);
  const LS_EXTRA = "xsmb_extra_v1";
  const LS_TRACK = "xsmb_track_v1";
  const LS_PRED = "xsmb_pred_v1";
  const LS_UI = "xsmb_ui_v1";
  const CSV_URL = "https://raw.githubusercontent.com/khiemdoan/vietnam-lottery-xsmb-analysis/main/data/xsmb.csv";
  const CSV_URL2 = "https://cdn.jsdelivr.net/gh/khiemdoan/vietnam-lottery-xsmb-analysis@main/data/xsmb.csv";
  const WIDTHS = [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3, 3, 3, 2, 2, 2, 2];
  const STATIONS = E.XSMB_STATIONS_BY_WEEKDAY;
  const DAYNAMES = E.WEEKDAY_NAMES_VN;
  const P_LO = E.THEORETICAL_LOTO_PROB;
  const P_DE = E.THEORETICAL_SPECIAL_PROB;
  const N2 = E.ALL_NUMBERS_2D;

  const S = {
    draws: [], // đã mở rộng, sắp xếp theo ngày
    byDate: new Map(),
    meta: { updated: null, source: "" },
    idx: null, // chỉ số thống kê
    pred: null, // {lo, de, key}
    ui: Object.assign(
      { view: "home", resDate: null, stMode: "lo", stWin: 100, stMetric: "freq", prMode: "lo", prModel: "ens", prShowAll: false, dtMode: "lo" },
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
  // Kỳ mới nhất "lẽ ra đã có": sau 18:40 là hôm nay, trước đó là hôm qua.
  function expectedLatest() {
    const n = vnNow();
    return n.h * 60 + n.m >= 18 * 60 + 40 ? n.iso : addDays(n.iso, -1);
  }
  let toastT;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove("show"), 2600);
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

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
      } catch (e) { /* không có mạng hoặc chạy cục bộ */ }
      if (latestDate() < expectedLatest()) {
        for (const u of [CSV_URL, CSV_URL2]) {
          try {
            const r = await fetch(u + "?t=" + Date.now(), { cache: "no-store" });
            if (!r.ok) continue;
            added += mergeRows(parseCsv(await r.text(), latestDate()));
            S.meta.source = u.includes("jsdelivr") ? "jsDelivr" : "GitHub khiemdoan";
            break;
          } catch (e) { /* thử nguồn tiếp */ }
        }
      }
      saveExtra(S.bundledLatest || "0000");
      localStorage.setItem("xsmb_lastsync", new Date().toISOString());
      if (added) {
        toast(`Đã thêm ${added} kỳ mới, đến ${fmtD(latestDate())}`);
        S.pred = null;
        renderAll();
        computePredictionsSoon();
      } else if (manual) {
        toast(latestDate() >= expectedLatest() ? `Dữ liệu đã mới nhất (${fmtD(latestDate())})` : `Chưa có kết quả mới. Kết quả quay lúc 18:15–18:35.`);
      }
    } catch (e) {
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
    b.classList.toggle("spin", S.syncing);
    const ok = latestDate() >= expectedLatest();
    b.classList.toggle("ok", ok && !S.syncing);
    b.classList.toggle("stale", !ok && !S.syncing);
    $("#syncLabel").textContent = S.syncing ? "Đang tải" : fmtDs(latestDate());
  }

  /* ---------- Chỉ số thống kê ---------- */
  function buildIndex() {
    const n = S.draws.length;
    const loPos = Array.from({ length: 100 }, () => []); // vị trí các kỳ có lô
    const dePos = Array.from({ length: 100 }, () => []);
    const loCnt = []; // nháy mỗi kỳ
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
      n, loPos, dePos, loCnt,
      loGan: loPos.map(ganInfo),
      deGan: dePos.map(ganInfo),
    };
  }
  // Thống kê trong cửa sổ W kỳ gần nhất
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
    const head = new Array(10).fill(0), tail = new Array(10).fill(0);
    for (let k = 0; k < 100; k++) { head[Math.floor(k / 10)] += freq[k]; tail[k % 10] += freq[k]; }
    return { freq, gan, head, tail, span: n - from };
  }

  /* ---------- Dự đoán (16 thuật toán) ---------- */
  function predKey() {
    return `${latestDate()}|${S.draws.length}|v1`;
  }
  function slimPred(r) {
    return {
      target_date: r.target_date,
      target_station: r.target_station,
      target_day_name: r.target_day_name,
      baseline: r.baseline_prob,
      items: r.predictions.map((p) => ({
        n: p.number, p: p.probability, c: p.consensus_count, m: p.model_probs, ex: p.explanation, tr: p.trend_label,
      })),
    };
  }
  function enrichPred(pr) {
    // xếp hạng riêng từng thuật toán
    const byNum = {};
    pr.items.forEach((it, i) => { it.rank = i + 1; byNum[it.n] = it; });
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
  function loadPredCache() {
    try {
      const c = JSON.parse(localStorage.getItem(LS_PRED) || "null");
      if (c && c.key === predKey()) return { lo: enrichPred(c.lo), de: enrichPred(c.de), key: c.key };
    } catch (e) {}
    return null;
  }
  function computePredictions() {
    const lo = slimPred(E.generatePrediction(S.draws, "loto27"));
    const de = slimPred(E.generatePrediction(S.draws, "special"));
    try { localStorage.setItem(LS_PRED, JSON.stringify({ key: predKey(), lo, de })); } catch (e) {}
    S.pred = { lo: enrichPred(lo), de: enrichPred(de), key: predKey() };
    recordTracking();
  }
  let predTimer;
  function computePredictionsSoon() {
    clearTimeout(predTimer);
    predTimer = setTimeout(() => {
      const t = performance.now();
      try { computePredictions(); } catch (e) { console.error(e); toast("Lỗi tính dự đoán: " + e.message); }
      console.log("Dự đoán xong trong", Math.round(performance.now() - t), "ms");
      renderAll();
    }, 60);
  }

  /* ---------- Theo dõi trung thực trên máy ---------- */
  function recordTracking() {
    if (!S.pred) return;
    const tr = JSON.parse(localStorage.getItem(LS_TRACK) || "{}");
    const t = S.pred.lo.target_date;
    if (!tr[t]) {
      tr[t] = { lo: S.pred.lo.items.slice(0, 5).map((x) => x.n), de: S.pred.de.items.slice(0, 5).map((x) => x.n), at: new Date().toISOString() };
      localStorage.setItem(LS_TRACK, JSON.stringify(tr));
    }
  }
  function trackingRows() {
    const tr = JSON.parse(localStorage.getItem(LS_TRACK) || "{}");
    return Object.keys(tr).sort().reverse().map((d) => {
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

  function renderHome() {
    const v = $("#view-home");
    if (!S.draws.length) { v.innerHTML = `<div class="card"><div class="skeleton"></div></div>`; return; }
    const last = S.draws[S.draws.length - 1];
    const sp = last.prizes.special;
    const pr = S.pred;
    const tgt = pr ? pr.lo.target_date : addDays(last.date, 1);
    const loTop = pr ? pr.lo.items.slice(0, 5) : [];
    const deTop = pr ? pr.de.items.slice(0, 5) : [];
    const pick = (it, base, cls) => `<button class="pick ${cls}" data-n="${it.n}" data-m="${cls ? "de" : "lo"}"><span class="n">${it.n}</span><span class="p">${pct(it.p, cls ? 2 : 1)}</span></button>`;
    const loSet = new Set(loTop.map((x) => x.n));
    const both = deTop.filter((x) => loSet.has(x.n)).map((x) => x.n);

    // Gan đáng chú ý
    const g = S.idx.loGan.map((x, k) => ({ n: N2[k], cur: x.cur, max: x.max })).sort((a, b) => b.cur - a.cur).slice(0, 5);
    const dg = S.idx.deGan.map((x, k) => ({ n: N2[k], cur: x.cur, max: x.max })).sort((a, b) => b.cur - a.cur).slice(0, 5);

    const tr = trackingRows().filter((r) => r.done);
    const trLo = tr.reduce((s, r) => s + r.loHits.length, 0);
    const trDe = tr.filter((r) => r.deHit).length;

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
        ${pr ? `
          <div class="pick-label"><span>5 LÔ % cao nhất</span><span>chuẩn ngẫu nhiên ${pct(P_LO)}</span></div>
          <div class="picks">${loTop.map((it) => pick(it, P_LO, "")).join("")}</div>
          <div class="pick-label" style="margin-top:14px"><span>5 ĐỀ % cao nhất</span><span>chuẩn ngẫu nhiên ${pct(P_DE)}</span></div>
          <div class="picks">${deTop.map((it) => pick(it, P_DE, "de")).join("")}</div>
          ${both.length ? `<div class="note">Trùng cả lô và đề: <b>${both.join(", ")}</b></div>` : ""}
          <div class="note">Tổng hợp từ 16 thuật toán trên ${S.draws.length.toLocaleString("vi")} kỳ. Chạm vào số để xem % từng thuật toán, gan và tần suất. Các kiểm tra trước đây cho thấy các thuật toán chỉ nhỉnh hơn ngẫu nhiên rất ít, nên hãy xem đây là số liệu tham khảo.</div>
        ` : `<div class="skeleton"></div><div class="card-s" style="margin-top:8px">Đang chạy 16 thuật toán…</div>`}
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
        ${tr.length ? `
          <div class="kpis">
            <div class="kpi blue"><div class="k">Số kỳ đã chấm</div><div class="v">${tr.length}</div></div>
            <div class="kpi"><div class="k">Lô trúng TB/kỳ</div><div class="v">${(trLo / tr.length).toFixed(2)}</div><div class="d">ngẫu nhiên ≈ ${(5 * P_LO).toFixed(2)}</div></div>
            <div class="kpi red"><div class="k">Đề trúng</div><div class="v">${trDe}/${tr.length}</div><div class="d">ngẫu nhiên ≈ 5%</div></div>
          </div>` : ""}
        ${trackingRows().slice(0, 6).map((r) => `
          <div class="track"><span class="num">${fmtDs(r.date)}</span>
            <span class="small">Lô ${r.lo.map((x) => (r.done && r.loHits.includes(x) ? `<span class="hit">${x}</span>` : x)).join(" ")}<br>Đề ${r.de.map((x) => (r.deHit === x ? `<span class="hit">${x}</span>` : x)).join(" ")}</span>
            ${r.done ? `<span class="badge ${r.loHits.length || r.deHit ? "green" : ""}">${r.loHits.length} lô${r.deHit ? " + đề" : ""}</span>` : `<span class="badge blue">chờ</span>`}
          </div>`).join("") || `<div class="card-s">Chưa có kỳ nào. App tự ghi khi bạn mở mỗi ngày.</div>`}
      </div>`;
  }

  function resultTable(d) {
    const rows = [
      ["ĐB", [d.prizes.special], "res-db"], ["G1", [d.prizes.prize1]], ["G2", d.prizes.prize2], ["G3", d.prizes.prize3],
      ["G4", d.prizes.prize4], ["G5", d.prizes.prize5], ["G6", d.prizes.prize6], ["G7", d.prizes.prize7],
    ];
    return `<table class="res-table">${rows.map(([l, arr, cls]) => `<tr class="${cls || ""}"><td>${l}</td><td><div class="res-nums">${arr.map((x) => `<span data-n="${x.slice(-2)}">${x.slice(0, -2)}<b>${x.slice(-2)}</b></span>`).join("")}</div></td></tr>`).join("")}</table>`;
  }
  function lotoTable(d) {
    const heads = Array.from({ length: 10 }, () => []);
    for (const a of d.all_last2) heads[+a[0]].push(a);
    return `<div class="loto">${heads.map((arr, h) => `<div class="h">${h}</div><div class="t">${arr.sort().map((x) => chip(x, "sm" + (x === d.special_last2 ? " de" : ""))).join("") || `<span class="muted small">–</span>`}</div>`).join("")}</div>`;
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
        <ul class="list">${recent.map((x) => `<li><span class="grow small">${dayName(x.date)} ${fmtD(x.date)}</span><span class="small muted num">${x.prizes.special}</span>${chip(x.special_last2, "sm de")}</li>`).join("")}</ul>
      </div>`;
    const go = (j) => { S.ui.resDate = S.draws[j].date; saveUi(); renderResults(); };
    $("#resPrev").onclick = () => i > 0 && go(i - 1);
    $("#resNext").onclick = () => i < S.draws.length - 1 && go(i + 1);
    $("#resPick").onchange = (e) => {
      let t = e.target.value;
      // chọn ngày không quay (Tết) thì lấy kỳ gần nhất trước đó
      let j = S.draws.length - 1;
      while (j > 0 && S.draws[j].date > t) j--;
      go(j);
    };
  }

  function seg(id, opts, cur) {
    return `<div class="seg" id="${id}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(v) === String(cur) ? "on" : ""}">${l}</button>`).join("")}</div>`;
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
    const max = Math.max(...vals, 1), min = Math.min(...vals);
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
    const bars = (arr) => `<div class="bars">${arr.map((x, i) => `<div><em>${x}</em><i style="height:${((x / hmax) * 100).toFixed(1)}%;${isDe ? "background:var(--red)" : ""}"></i><span>${i}</span></div>`).join("")}</div>`;

    v.innerHTML = `
      <div class="controls">
        ${seg("stMode", [["lo", "Lô tô (27 giải)"], ["de", "Đề (2 số ĐB)"]], mode)}
        ${seg("stWin", [[30, "30 kỳ"], [100, "100 kỳ"], [365, "365 kỳ"], ["all", "Tất cả"]], W)}
      </div>
      <div class="card">
        <div class="card-h"><h2 class="card-t">Bản đồ 00–99</h2></div>
        ${seg("stMetric", [["freq", "Tần suất về"], ["gan", "Số kỳ gan"]], metric)}
        <div class="card-s" style="margin:8px 2px 10px">${metric === "freq" ? `Số lần về trong ${st.span} kỳ gần nhất · trung bình ${expF.toFixed(1)} lần/số` : "Số kỳ liên tiếp chưa về tính đến kỳ mới nhất"}</div>
        <div class="heat">${N2.map((n, k) => `<button data-n="${n}" style="${color(vals[k])}">${n}<small>${vals[k]}</small></button>`).join("")}</div>
        <div class="legend"><span>${min}</span><span class="bar" style="background:linear-gradient(90deg, rgba(${metric === "gan" ? "245,158,11" : isDe ? "225,29,72" : "14,165,233"},.1), rgba(${metric === "gan" ? "245,158,11" : isDe ? "225,29,72" : "14,165,233"},.9))"></span><span>${max}</span></div>
      </div>
      <div class="two">
        <div class="card"><h2 class="card-t" style="font-size:15px">Về nhiều nhất</h2>
          <ul class="list">${topF.map((x) => `<li>${chip(x.n, "sm" + (isDe ? " de" : ""))}<span class="grow"></span><span class="val">${x.f}</span></li>`).join("")}</ul></div>
        <div class="card"><h2 class="card-t" style="font-size:15px">Về ít nhất</h2>
          <ul class="list">${lowF.map((x) => `<li>${chip(x.n, "sm" + (isDe ? " de" : ""))}<span class="grow"></span><span class="val">${x.f}</span></li>`).join("")}</ul></div>
      </div>
      <div class="card"><div class="card-h"><h2 class="card-t">Gan lâu nhất</h2><span class="card-s">hiện tại / kỷ lục 2022–nay</span></div>
        <ul class="list">${topG.map((x, i) => `<li><span class="rank">${i + 1}</span>${chip(x.n, "sm" + (isDe ? " de" : ""))}<div class="grow">${meter(x.g / (x.mg || 1), "amber")}</div><span class="val">${x.g}<span class="sub"> / ${x.mg}</span></span></li>`).join("")}</ul></div>
      <div class="card"><h2 class="card-t">Đầu số</h2>${bars(st.head)}</div>
      <div class="card"><h2 class="card-t">Đuôi số</h2>${bars(st.tail)}</div>`;
    bindSeg("stMode", "stMode", renderStats);
    bindSeg("stWin", "stWin", renderStats);
    bindSeg("stMetric", "stMetric", renderStats);
  }

  function renderPredict() {
    const v = $("#view-predict");
    if (!S.pred) { v.innerHTML = `<div class="card"><div class="skeleton"></div><div class="card-s" style="margin-top:8px">Đang chạy 16 thuật toán…</div></div>`; return; }
    const { prMode: mode, prModel: model } = S.ui;
    const pr = mode === "de" ? S.pred.de : S.pred.lo;
    const isDe = mode === "de";
    const base = isDe ? P_DE : P_LO;
    const items = model === "ens" ? pr.items : pr.modelRank[model]._top.map((n) => pr.byNum[n]);
    const getP = (it) => (model === "ens" ? it.p : it.m[model]);
    const maxP = getP(items[0]) || 1;
    const shown = S.ui.prShowAll ? items : items.slice(0, 30);
    const meta = model === "ens" ? null : E.MODEL_METADATA[model];
    const gans = isDe ? S.idx.deGan : S.idx.loGan;
    v.innerHTML = `
      <div class="controls">
        ${seg("prMode", [["lo", "Lô tô"], ["de", "Đề"]], mode)}
        <select class="select" id="prModel">
          <option value="ens" ${model === "ens" ? "selected" : ""}>Tổng hợp 16 thuật toán</option>
          ${E.MODEL_KEYS.map((k) => `<option value="${k}" ${model === k ? "selected" : ""}>${esc(E.MODEL_METADATA[k].name)}</option>`).join("")}
        </select>
      </div>
      <div class="card">
        <div class="card-h"><div><h2 class="card-t">${model === "ens" ? "Bảng xếp hạng 100 số" : esc(meta.name)}</h2>
          <div class="card-s">Kỳ ${fmtD(pr.target_date)} · ${esc(pr.target_station)} · chuẩn ${pct(base, isDe ? 2 : 1)}</div></div></div>
        ${meta ? `<div class="note" style="margin:0 0 10px">${esc(meta.desc)} <span class="badge">${esc(meta.school)}</span></div>` : ""}
        <ul class="list">${shown.map((it, i) => {
          const p = getP(it);
          return `<li data-n="${it.n}"><span class="rank">${i + 1}</span>${chip(it.n, "sm" + (isDe ? " de" : " hot"))}
            <div class="grow">${meter(p / maxP, isDe ? "red" : "")}<div class="sub">${model === "ens" ? `${it.c}/16 đồng thuận · ` : `tổng hợp #${it.rank} · `}gan ${gans[+it.n].cur}</div></div>
            <span class="val">${pct(p, isDe ? 2 : 1)}</span></li>`;
        }).join("")}</ul>
        ${S.ui.prShowAll ? "" : `<button class="btn ghost" id="prAll" style="margin-top:10px">Xem đủ 100 số</button>`}
      </div>
      <div class="card"><h2 class="card-t">Top 5 của từng thuật toán</h2><div class="card-s" style="margin-bottom:6px">${isDe ? "Đề" : "Lô"} · chạm tên để xem bảng riêng</div>
        <ul class="list">${E.MODEL_KEYS.map((k) => `<li><button class="grow small" style="text-align:left;font-weight:600" data-model="${k}">${esc(E.MODEL_METADATA[k].name)}</button>
          <span class="row" style="gap:4px">${pr.modelRank[k]._top.slice(0, 5).map((n) => chip(n, "sm")).join("")}</span></li>`).join("")}</ul></div>`;
    bindSeg("prMode", "prMode", renderPredict);
    $("#prModel").onchange = (e) => { S.ui.prModel = e.target.value; saveUi(); renderPredict(); };
    const all = $("#prAll");
    if (all) all.onclick = () => { S.ui.prShowAll = true; renderPredict(); };
    v.querySelectorAll("[data-model]").forEach((b) => (b.onclick = () => { S.ui.prModel = b.dataset.model; S.ui.prShowAll = false; saveUi(); renderPredict(); window.scrollTo({ top: 0, behavior: "smooth" }); }));
  }

  function renderMore() {
    const v = $("#view-more");
    const first = S.draws[0], last = S.draws[S.draws.length - 1];
    const extra = JSON.parse(localStorage.getItem(LS_EXTRA) || "[]").length;
    const lastSync = localStorage.getItem("xsmb_lastsync");
    const standalone = window.navigator.standalone || matchMedia("(display-mode: standalone)").matches;
    v.innerHTML = `
      <div class="card">
        <h2 class="card-t">Dữ liệu trên máy</h2>
        <div style="margin-top:8px">
          <div class="kv"><span>Số kỳ</span><span>${S.draws.length.toLocaleString("vi")}</span></div>
          <div class="kv"><span>Từ ngày</span><span>${first ? fmtD(first.date) : "--"}</span></div>
          <div class="kv"><span>Đến kỳ</span><span>${last ? `${dayName(last.date)} ${fmtD(last.date)}` : "--"}</span></div>
          <div class="kv"><span>Kỳ tải thêm trên máy</span><span>${extra}</span></div>
          <div class="kv"><span>Lần kiểm tra gần nhất</span><span>${lastSync ? new Date(lastSync).toLocaleString("vi") : "--"}</span></div>
          <div class="kv"><span>Trạng thái</span><span>${latestDate() >= expectedLatest() ? `<span class="badge green">Mới nhất</span>` : `<span class="badge red">Chưa có kỳ ${fmtDs(expectedLatest())}</span>`}</span></div>
        </div>
        <button class="btn" id="moreSync" style="margin-top:12px">Cập nhật kết quả mới</button>
        <div class="note">App tự kiểm tra kết quả mới mỗi lần mở và mỗi khi quay lại app sau 18:40. Nguồn: tệp dữ liệu của app (máy chủ cập nhật hằng ngày lúc khoảng 18:50 và 20:00) và kho dữ liệu XSMB công khai trên GitHub. Không cần mạng vẫn xem được toàn bộ dữ liệu đã có.</div>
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
        <h2 class="card-t">16 thuật toán</h2>
        <ul class="list" style="margin-top:6px">${E.MODEL_KEYS.map((k) => `<li style="display:block"><div class="small" style="font-weight:700">${esc(E.MODEL_METADATA[k].name)} <span class="badge">${esc(E.MODEL_METADATA[k].school)}</span></div><div class="sub" style="margin-top:2px">${esc(E.MODEL_METADATA[k].desc)}</div></li>`).join("")}</ul>
      </div>
      <div class="card">
        <h2 class="card-t">Lưu ý</h2>
        <div class="small" style="color:var(--text-2);margin-top:6px">Kết quả xổ số là ngẫu nhiên. Các con số % là ước tính thống kê từ dữ liệu quá khứ, không bảo đảm trúng. Các lần kiểm tra trên 4–5 năm dữ liệu cho thấy bộ thuật toán chỉ nhỉnh hơn chọn ngẫu nhiên rất ít. App dùng để xem kết quả và nghiên cứu số liệu.</div>
        <button class="btn ghost" id="moreReset" style="margin-top:12px">Xoá dữ liệu tạm và tải lại</button>
      </div>
      <div class="card-s" style="text-align:center;margin:10px 0">XSMB Nghiên Cứu · bản 1.0</div>`;
    $("#moreSync").onclick = () => syncOnline(true);
    $("#moreReset").onclick = async () => {
      if (!confirm("Xoá dữ liệu tạm (kỳ tải thêm, bộ nhớ dự đoán) và tải lại app? Lịch sử theo dõi vẫn được giữ.")) return;
      localStorage.removeItem(LS_EXTRA);
      localStorage.removeItem(LS_PRED);
      if (window.caches) for (const k of await caches.keys()) await caches.delete(k);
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
    const nT = ix.n;
    const loPos = ix.loPos[k], dePos = ix.dePos[k];
    const cntIn = (W) => { let c = 0, days = 0; for (let i = Math.max(0, nT - W); i < nT; i++) { const x = ix.loCnt[i][k]; c += x; if (x) days++; } return { c, days }; };
    const f30 = cntIn(30), f100 = cntIn(100), f365 = cntIn(365), fAll = cntIn(nT);
    const deIn = (W) => dePos.filter((i) => i >= nT - W).length;
    const lg = ix.loGan[k], dg = ix.deGan[k];
    const mode = S.ui.dtMode;
    const pr = S.pred ? (mode === "de" ? S.pred.de : S.pred.lo) : null;
    const it = pr ? pr.byNum[n] : null;
    const loIt = S.pred ? S.pred.lo.byNum[n] : null, deIt = S.pred ? S.pred.de.byNum[n] : null;
    const mirror = n[1] + n[0];
    const lastLo = loPos.slice(-12).reverse().map((i) => S.draws[i]);
    const lastDe = dePos.slice(-8).reverse().map((i) => S.draws[i]);
    const isDe = mode === "de";
    const mVals = it ? E.MODEL_KEYS.map((m) => it.m[m]) : [1];
    const maxM = Math.max(...mVals), minM = Math.min(...mVals);
    const rel = (x) => 0.12 + 0.88 * ((x - minM) / (maxM - minM || 1));
    // Khoảng cách trung bình giữa các lần về
    const avgGap = (pos) => (pos.length > 1 ? ((pos[pos.length - 1] - pos[0]) / (pos.length - 1)).toFixed(1) : "–");

    $("#sheetBody").innerHTML = `
      <div class="detail-head">
        <div class="detail-num">${n}</div>
        <div class="grow">
          <div style="font-size:20px;font-weight:800">Số ${n}</div>
          <div class="card-s">Lộn: <button class="link" data-n="${mirror}">${mirror}</button> · Đầu ${n[0]} · Đuôi ${n[1]} · Tổng ${(+n[0] + +n[1]) % 10}</div>
        </div>
        <button class="close-x" id="dtClose" aria-label="Đóng">✕</button>
      </div>

      ${S.pred ? `<div class="kpis" style="margin-top:14px">
        <div class="kpi blue"><div class="k">Lô kỳ ${fmtDs(S.pred.lo.target_date)}</div><div class="v">${pct(loIt.p)}</div><div class="d">hạng ${loIt.rank}/100 · chuẩn ${pct(P_LO)}</div></div>
        <div class="kpi red"><div class="k">Đề kỳ ${fmtDs(S.pred.de.target_date)}</div><div class="v">${pct(deIt.p, 2)}</div><div class="d">hạng ${deIt.rank}/100 · chuẩn 1%</div></div>
        <div class="kpi"><div class="k">Đồng thuận lô</div><div class="v">${loIt.c}/16</div><div class="d">${esc(loIt.tr || "")}</div></div>
      </div>` : ""}

      <div class="kpis" style="margin-top:8px">
        <div class="kpi amber"><div class="k">Gan lô</div><div class="v">${lg.cur}</div><div class="d">kỷ lục ${lg.max} kỳ</div></div>
        <div class="kpi amber"><div class="k">Gan đề</div><div class="v">${dg.cur}</div><div class="d">kỷ lục ${dg.max} kỳ</div></div>
        <div class="kpi"><div class="k">Chu kỳ lô TB</div><div class="v">${avgGap(loPos)}</div><div class="d">kỳ/lần</div></div>
      </div>

      <div class="card">
        <h2 class="card-t">Tần suất</h2>
        <table class="res-table" style="margin-top:6px">
          <tr><td style="width:auto">Khung</td><td class="small muted" style="text-align:right">Lô (nháy · ngày)</td><td class="small muted" style="text-align:right">Kỳ vọng</td><td class="small muted" style="text-align:right">Đề</td></tr>
          ${[["30 kỳ", f30, 30], ["100 kỳ", f100, 100], ["365 kỳ", f365, 365], [`Tất cả ${nT}`, fAll, nT]].map(([l, f, W]) => {
            const w = Math.min(W, nT);
            return `<tr><td style="width:auto;color:var(--text);font-weight:600">${l}</td><td style="text-align:right" class="num"><b>${f.c}</b> · ${f.days}</td><td style="text-align:right" class="num muted">${((w * 27) / 100).toFixed(1)}</td><td style="text-align:right" class="num"><b>${deIn(w)}</b></td></tr>`;
          }).join("")}
        </table>
      </div>

      ${it ? `<div class="card">
        <div class="card-h"><div><h2 class="card-t">% theo 16 thuật toán</h2><div class="card-s">Hạng = vị trí của số ${n} trong bảng của thuật toán đó</div></div></div>
        ${seg("dtMode", [["lo", "Lô"], ["de", "Đề"]], mode)}
        <div style="margin-top:8px">
          <div class="mrow" style="background:var(--card-2);border-radius:10px;padding:8px;border:0"><div><div class="name">Tổng hợp 16 thuật toán</div></div><div class="pct">${pct(it.p, isDe ? 2 : 1)}</div><div class="rk ${it.rank <= 10 ? "top" : ""}">#${it.rank}</div></div>
          ${E.MODEL_KEYS.map((m) => {
            const rk = pr.modelRank[m][n];
            return `<div class="mrow"><div><div class="name">${esc(E.MODEL_METADATA[m].name)}</div>${meter(rel(it.m[m]), isDe ? "red" : "")}</div><div class="pct">${pct(it.m[m], isDe ? 2 : 1)}</div><div class="rk ${rk <= 10 ? "top" : ""}">#${rk}</div></div>`;
          }).join("")}
        </div>
        ${it.ex ? `<div class="note">${esc(it.ex)}</div>` : ""}
      </div>` : ""}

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
  const TITLES = { home: "Hôm nay", results: "Kết quả", stats: "Thống kê", predict: "Thuật toán", more: "Dữ liệu" };
  function show(view) {
    S.ui.view = view;
    saveUi();
    document.querySelectorAll(".view").forEach((s) => s.classList.toggle("active", s.id === "view-" + view));
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.view === view));
    $("#hdrTitle").textContent = TITLES[view];
    renderView(view);
    window.scrollTo(0, 0);
  }
  function renderView(view) {
    ({ home: renderHome, results: renderResults, stats: renderStats, predict: renderPredict, more: renderMore })[view]();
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
        openDetail(el.dataset.n, el.dataset.m || (el.closest(".pick.de,.chip.de") || S.ui.stMode === "de" && el.closest("#view-stats") || S.ui.prMode === "de" && el.closest("#view-predict") ? "de" : "lo"));
      }
    });
    // vuốt xuống để đóng sheet
    let y0 = null;
    const sheet = $("#sheet"), body = $("#sheetBody");
    sheet.addEventListener("touchstart", (e) => { y0 = body.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    sheet.addEventListener("touchmove", (e) => {
      if (y0 === null) return;
      const dy = e.touches[0].clientY - y0;
      if (dy > 0) sheet.style.transform = `translateY(${dy}px)`;
    }, { passive: true });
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
    bindGlobal();
    show(S.ui.view || "home");
    let bundled = null;
    try {
      bundled = await loadBundled();
    } catch (e) {
      toast("Không đọc được dữ liệu kèm theo");
    }
    const extra = JSON.parse(localStorage.getItem(LS_EXTRA) || "[]");
    setDraws((bundled ? bundled.draws : []).concat(extra));
    S.bundledLatest = bundled ? bundled.latest : "0000";
    S.meta.updated = bundled && bundled.updated;
    S.pred = loadPredCache();
    renderAll();
    if (!S.pred) computePredictionsSoon();
    else recordTracking();
    if (latestDate() < expectedLatest()) syncOnline(false);
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }
  init();
})();
