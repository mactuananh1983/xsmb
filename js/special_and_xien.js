/**
 * Mobile JS Port of Special Prize Deep Algorithms (12-signal Đề, Chạm, Tổng, Bộ, 107-Digit Bridges)
 * and Joint Co-Occurrence Optimizer for Xiên 2, Xiên 3, Xiên 4, Xiên Quây 3 & Xiên Quây 4.
 * Exact 1-to-1 mathematical parity with Python src/special_and_xien.py.
 */
(function (root) {
  "use strict";

  const P0_SINGLE_LOTO = 1.0 - Math.pow(0.99, 27);
  const P0_XIEN_2 = 1.0 - 2.0 * Math.pow(0.99, 27) + Math.pow(0.98, 27);
  const P0_XIEN_3 =
    1.0 -
    3.0 * Math.pow(0.99, 27) +
    3.0 * Math.pow(0.98, 27) -
    Math.pow(0.97, 27);
  const P0_XIEN_4 =
    1.0 -
    4.0 * Math.pow(0.99, 27) +
    6.0 * Math.pow(0.98, 27) -
    4.0 * Math.pow(0.97, 27) +
    Math.pow(0.96, 27);

  const P0_XIEN_QUAY_3_ANY = 3.0 * P0_XIEN_2 - 2.0 * P0_XIEN_3;
  const P0_XIEN_QUAY_4_ANY =
    6.0 * P0_XIEN_2 - 8.0 * P0_XIEN_3 + 3.0 * P0_XIEN_4;

  const MULTINOMIAL_ADJ_2 = P0_XIEN_2 / Math.pow(P0_SINGLE_LOTO, 2);
  const MULTINOMIAL_ADJ_3 = P0_XIEN_3 / Math.pow(P0_SINGLE_LOTO, 3);
  const MULTINOMIAL_ADJ_4 = P0_XIEN_4 / Math.pow(P0_SINGLE_LOTO, 4);

  const PRIZE_SPECS = [
    ["special", "G.ĐB", 1, 5],
    ["prize1", "G1", 1, 5],
    ["prize2", "G2", 2, 5],
    ["prize3", "G3", 6, 5],
    ["prize4", "G4", 4, 4],
    ["prize5", "G5", 6, 4],
    ["prize6", "G6", 3, 3],
    ["prize7", "G7", 4, 2],
  ];

  const ALL_2D = Array.from({ length: 100 }, (_, i) =>
    String(i).padStart(2, "0")
  );
  const KEP_SET = new Set([
    "00", "11", "22", "33", "44", "55", "66", "77", "88", "99",
    "05", "50", "16", "61", "27", "72", "38", "83", "49", "94",
  ]);

  const KEY_DE_BRIDGE_POS_107 = [
    0, 1, 2, 3, 4,
    5, 6, 7, 8, 9,
    10, 14, 15, 19,
    20, 24, 45, 49,
    90, 92,
    99, 100, 101, 102, 103, 104, 105, 106,
  ];

  const SPECIAL_DEEP_MODEL_META = {
    bo_bong_kep: "1. Hồi Quy Cân Bằng Đầu·Đuôi·Tổng·Bộ (22/28/365k)",
    sinkhorn_ipf_2d: "2. Ma Trận Raking 4 Chiều Sinkhorn-Knopp IPF",
    polya_cycle_resonance: "3. Cộng Hưởng Chu Kỳ Pólya & Điểm Rơi ĐB",
    mirror_shadow_coupling: "4. Khớp Ghép Lô 27 · Bóng Đảo AB/BA & Làm Mát",
    cau_de_hieu_chuan: "5. Cầu Đề 107 Số Chống Bệt & Thiếu Hụt 8 Kỳ",
    dai_tu_phan_vi: "6. Phân Tầng 6 Đài Quay & Tứ Phân Vị 16 Kỳ",
    lo_roi_len_de: "7. Bộ Lọc Loại 36 Số Vùng Chết & Lô Rơi → Đề",
    chi2_contingency_2d: "8. Tensor Tương Giao 2 Chiều Chạm×Tổng & Bộ×ChẵnLẻ",
    ou_zscore_db: "9. Hồi Quy Z-Score Ornstein-Uhlenbeck Đa Khung",
    dirichlet_multiscale_db: "10. Hậu Nghiệm Dirichlet Đa Tầng 90/180/365 Kỳ",
    markov_bac2_ewma: "11. Markov Bậc 2 Chạm·Tổng·Tứ Phân Vị & EWMA",
    cham_tong_markov: "12. Markov Đa Năm Chạm·Đầu·Đuôi·Tổng·Bộ",
    hazard_da_tang: "13. Hazard Sinh Tồn Kaplan-Meier Chạm·Tổng·Bộ·Số",
    weibull_renewal_db: "14. Hàm Đổi Mới Tham Số Weibull Chạm·Tổng·Bộ",
    chu_ky_kep_sat_hieu: "15. Chu Kỳ Sinh Tồn Kép Bằng·Kép Lệch·Sát Kép·Hiệu",
  };

  const SPECIAL_MODEL_KEYS = Object.keys(SPECIAL_DEEP_MODEL_META);

  const SPECIAL_COMBINER_METHODS = {
    hedge_borda_v5: {
      short: "Siêu Học Máy Thích Nghi Hedge Kép 15 Thuật Toán + Borda V6",
      name: "Siêu Học Máy Thích Nghi Dual-Horizon Hedge (8/30 Kỳ) 15 Thuật Toán + Chuẩn Hóa Z-Logit & Đồng Thuận Borda/RRF",
      adaptive_hedge: true,
      z_ratio: 0.62,
      damping: 0.24,
      fusion_deep_ratio: 1.0,
      weights: {
        bo_bong_kep: 0.175,
        sinkhorn_ipf_2d: 0.165,
        polya_cycle_resonance: 0.095,
        dirichlet_multiscale_db: 0.085,
        chi2_contingency_2d: 0.08,
        mirror_shadow_coupling: 0.065,
        lo_roi_len_de: 0.06,
        chu_ky_kep_sat_hieu: 0.055,
        ou_zscore_db: 0.05,
        cau_de_hieu_chuan: 0.045,
        weibull_renewal_db: 0.035,
        dai_tu_phan_vi: 0.03,
        hazard_da_tang: 0.025,
        markov_bac2_ewma: 0.02,
        cham_tong_markov: 0.015,
      },
    },
    bma_bridge_fusion: {
      short: "Siêu Dung Hợp Z-Logit & Borda 15 Thuật Toán ĐB V6",
      name: "Siêu Dung Hợp Chuẩn Hóa Phương Sai Z-Logit & Hạng Borda 15 Thuật Toán Giải Đặc Biệt",
      adaptive_hedge: false,
      z_ratio: 0.64,
      damping: 0.24,
      fusion_deep_ratio: 1.0,
      weights: {
        bo_bong_kep: 0.175,
        sinkhorn_ipf_2d: 0.165,
        polya_cycle_resonance: 0.095,
        dirichlet_multiscale_db: 0.085,
        chi2_contingency_2d: 0.08,
        mirror_shadow_coupling: 0.065,
        lo_roi_len_de: 0.06,
        chu_ky_kep_sat_hieu: 0.055,
        ou_zscore_db: 0.05,
        cau_de_hieu_chuan: 0.045,
        weibull_renewal_db: 0.035,
        dai_tu_phan_vi: 0.03,
        hazard_da_tang: 0.025,
        markov_bac2_ewma: 0.02,
        cham_tong_markov: 0.015,
      },
    },
    equilibrium_survival: {
      short: "Tối Ưu Cân Bằng IPF · Z-Score · Chu Kỳ Gan (Nuôi Khung)",
      name: "Tối Ưu Hồi Quy Cân Bằng Sinkhorn IPF · Ornstein-Uhlenbeck · Cộng Hưởng Pólya & Sinh Tồn",
      adaptive_hedge: true,
      z_ratio: 0.68,
      damping: 0.23,
      fusion_deep_ratio: 0.95,
      weights: {
        bo_bong_kep: 0.19,
        sinkhorn_ipf_2d: 0.18,
        polya_cycle_resonance: 0.11,
        mirror_shadow_coupling: 0.06,
        cau_de_hieu_chuan: 0.05,
        dai_tu_phan_vi: 0.06,
        lo_roi_len_de: 0.06,
        chi2_contingency_2d: 0.06,
        ou_zscore_db: 0.07,
        dirichlet_multiscale_db: 0.04,
        markov_bac2_ewma: 0.02,
        cham_tong_markov: 0.02,
        hazard_da_tang: 0.03,
        weibull_renewal_db: 0.03,
        chu_ky_kep_sat_hieu: 0.02,
      },
    },
    bridge_momentum: {
      short: "Tối Ưu Cầu Đề Chống Bệt · Khớp Ghép Lô · Đài Quay",
      name: "Tối Ưu Cầu Đề 107 Số Chống Bệt · Khớp Ghép Lô 27 Bóng Đảo · Phân Tầng 6 Đài & Markov",
      adaptive_hedge: true,
      z_ratio: 0.56,
      damping: 0.25,
      fusion_deep_ratio: 0.94,
      weights: {
        bo_bong_kep: 0.13,
        sinkhorn_ipf_2d: 0.12,
        polya_cycle_resonance: 0.09,
        mirror_shadow_coupling: 0.14,
        cau_de_hieu_chuan: 0.13,
        dai_tu_phan_vi: 0.09,
        lo_roi_len_de: 0.06,
        chi2_contingency_2d: 0.04,
        ou_zscore_db: 0.04,
        dirichlet_multiscale_db: 0.03,
        markov_bac2_ewma: 0.04,
        cham_tong_markov: 0.04,
        hazard_da_tang: 0.02,
        weibull_renewal_db: 0.01,
        chu_ky_kep_sat_hieu: 0.02,
      },
    },
  };

  function getBoDeKey(numStr) {
    const a = (numStr.charCodeAt(0) - 48) % 5;
    const b = (numStr.charCodeAt(1) - 48) % 5;
    return a <= b ? `${a}${b}` : `${b}${a}`;
  }

  const BO_DE_15_GROUPS = {};
  for (const s of ALL_2D) {
    const k = getBoDeKey(s);
    if (!BO_DE_15_GROUPS[k]) BO_DE_15_GROUPS[k] = [];
    BO_DE_15_GROUPS[k].push(s);
  }
  const BO_KEYS = Object.keys(BO_DE_15_GROUPS).sort();

  const EPS = 1e-6;
  const clampProb = (p) => Math.min(1.0 - EPS, Math.max(EPS, p));
  const logit = (p) => {
    const pc = clampProb(p);
    return Math.log(pc / (1.0 - pc));
  };
  const sigmoid = (x) =>
    x >= 0 ? 1.0 / (1.0 + Math.exp(-x)) : Math.exp(x) / (1.0 + Math.exp(x));

  function calibrateProbVector(rawProbs, targetSum) {
    const logits = rawProbs.map(logit);
    let lo = -12.0;
    let hi = 12.0;
    for (let it = 0; it < 22; it++) {
      const mid = 0.5 * (lo + hi);
      let s = 0.0;
      for (let i = 0; i < 100; i++) s += sigmoid(logits[i] + mid);
      if (s < targetSum) lo = mid;
      else hi = mid;
    }
    const shift = 0.5 * (lo + hi);
    return logits.map((l) => sigmoid(l + shift));
  }

  function flattenDraw107Digits(draw) {
    const p = draw.prizes;
    const chars = [];
    const labels = [];
    for (const [key, sname, count, width] of PRIZE_SPECS) {
      const val = p[key];
      if (count === 1) {
        const sv = String(val).padStart(width, "0").slice(-width);
        for (let d = 0; d < sv.length; d++) {
          chars.push(sv[d]);
          labels.push(`${sname}[Chữ số ${d + 1}]`);
        }
      } else {
        for (let idx = 0; idx < val.length; idx++) {
          const sv = String(val[idx]).padStart(width, "0").slice(-width);
          for (let d = 0; d < sv.length; d++) {
            chars.push(sv[d]);
            labels.push(`${sname}.${idx + 1}[Chữ số ${d + 1}]`);
          }
        }
      }
    }
    return { digits: chars.join(""), labels };
  }

  function discreteHazard(completed, currGans, baseP, smooth) {
    let mx = 0;
    for (const g of completed) if (g > mx) mx = g;
    for (const cg of currGans) if (cg > mx) mx = cg;
    mx += 2;
    const ex = new Int32Array(mx + 1);
    const ce = new Int32Array(mx + 1);
    for (const g of completed) ex[g] += 1;
    for (const cg of currGans) ce[cg] += 1;
    const atR = new Int32Array(mx + 1);
    let rc = 0;
    let rg = 0;
    for (let g = mx; g >= 0; g--) {
      rc += ex[g];
      atR[g] = rc + rg;
      rg += ce[g];
    }
    return currGans.map((cg) => (ex[cg] + smooth * baseP) / (atR[cg] + smooth));
  }

  function normProb100(vec) {
    let s = 0;
    for (let i = 0; i < 100; i++) s += vec[i];
    if (s <= 0) return new Array(100).fill(0.01);
    return vec.map((v) => v / s);
  }

  function stdZ100Vec(vec) {
    const lg = new Array(100);
    let sum = 0.0;
    for (let i = 0; i < 100; i++) {
      const v = Math.log(Math.max(1e-9, vec[i]));
      lg[i] = v;
      sum += v;
    }
    const mu = sum * 0.01;
    let varAcc = 0.0;
    for (let i = 0; i < 100; i++) {
      const d = lg[i] - mu;
      varAcc += d * d;
    }
    const variance = varAcc * 0.01;
    const sd = variance > 1e-12 ? Math.sqrt(variance) : 1.0;
    const out = new Array(100);
    for (let i = 0; i < 100; i++) {
      out[i] = (lg[i] - mu) / sd;
    }
    return out;
  }

  const BO_IDX_MAP = {};
  BO_KEYS.forEach((k, idx) => (BO_IDX_MAP[k] = idx));
  const N_BO = BO_KEYS.length;
  const BO_BASE_PROB = BO_KEYS.map((k) => BO_DE_15_GROUPS[k].length / 100.0);
  const NUM_BO = ALL_2D.map((s) => BO_IDX_MAP[getBoDeKey(s)]);
  const NUM_HEAD = Array.from({ length: 100 }, (_, i) => Math.floor(i / 10));
  const NUM_TAIL = Array.from({ length: 100 }, (_, i) => i % 10);
  const NUM_SUM = Array.from({ length: 100 }, (_, i) => (NUM_HEAD[i] + NUM_TAIL[i]) % 10);
  const NUM_DIFF = Array.from(
    { length: 100 },
    (_, i) => (((NUM_HEAD[i] - NUM_TAIL[i]) % 10) + 10) % 10
  );
  const NUM_QUAD = Array.from(
    { length: 100 },
    (_, i) => (NUM_HEAD[i] >= 5 ? 2 : 0) + (NUM_TAIL[i] >= 5 ? 1 : 0)
  );
  const NUM_PAR = Array.from(
    { length: 100 },
    (_, i) => ((NUM_HEAD[i] & 1) * 2) + (NUM_TAIL[i] & 1)
  );
  const MIRROR_100 = Array.from(
    { length: 100 },
    (_, i) => NUM_TAIL[i] * 10 + NUM_HEAD[i]
  );
  const SHADOW_100 = Array.from(
    { length: 100 },
    (_, i) => ((NUM_HEAD[i] + 5) % 10) * 10 + ((NUM_TAIL[i] + 5) % 10)
  );

  function sumArr(arr) {
    let s = 0.0;
    for (let i = 0; i < arr.length; i++) s += arr[i];
    return s;
  }

  const SPECIAL_RAW_CACHE = new Map();
  const SPECIAL_RAW15_CACHE = new Map();
  const SPECIAL_STEP_SKILL_CACHE = new Map();
  const XIEN_PORTFOLIO_CACHE = new Map();

  function compute15SpecialModelsCore(draws, n, tStation, prefixHashN) {
    const ck = `${n}|${prefixHashN}|${tStation}`;
    if (SPECIAL_RAW15_CACHE.has(ck)) {
      return SPECIAL_RAW15_CACHE.get(ck);
    }

    const spList = new Array(n);
    const spIdx = new Int32Array(n);
    const spHeads = new Int32Array(n);
    const spTails = new Int32Array(n);
    const spSums = new Int32Array(n);
    const spDiffs = new Int32Array(n);
    const spBos = new Int32Array(n);
    for (let k = 0; k < n; k++) {
      const s = String(draws[k].special_last2).padStart(2, "0");
      const x = parseInt(s, 10);
      spList[k] = s;
      spIdx[k] = x;
      spHeads[k] = NUM_HEAD[x];
      spTails[k] = NUM_TAIL[x];
      spSums[k] = NUM_SUM[x];
      spDiffs[k] = NUM_DIFF[x];
      spBos[k] = NUM_BO[x];
    }

    const cntAll = new Int32Array(100);
    const cnt365 = new Int32Array(100);
    const cnt180 = new Int32Array(100);
    const cnt90 = new Int32Array(100);
    const numLast = new Int32Array(100).fill(-1);
    const chamLast = new Int32Array(10).fill(-1);
    const tongLast = new Int32Array(10).fill(-1);
    const hieuLast = new Int32Array(10).fill(-1);
    const boLast = new Int32Array(N_BO).fill(-1);

    const chamGaps = [];
    const tongGaps = [];
    const hieuGaps = [];
    let kbLast = -1;
    let klLast = -1;
    let skLast = -1;
    const kbGaps = [];
    const klGaps = [];
    const skGaps = [];

    const sumTr = Array.from({ length: 10 }, () => new Array(10).fill(2.2));
    const headTr = Array.from({ length: 10 }, () => new Array(10).fill(2.2));
    const tailTr = Array.from({ length: 10 }, () => new Array(10).fill(2.2));
    const touchTr = Array.from({ length: 10 }, () => new Array(10).fill(2.8));
    const boTr = Array.from({ length: N_BO }, () =>
      BO_BASE_PROB.map((bp) => 2.5 * bp)
    );
    const sumTr2 = Array.from({ length: 100 }, () => new Array(10).fill(1.6));
    const quadTr2 = Array.from({ length: 16 }, () => new Array(4).fill(1.8));
    const parTr2 = Array.from({ length: 16 }, () => new Array(4).fill(1.8));

    const stHCnt = new Array(10).fill(2.0);
    const stTCnt = new Array(10).fill(2.0);
    const stSCnt = new Array(10).fill(2.0);

    const ewmaChFast = new Array(10).fill(0.19);
    const ewmaChSlow = new Array(10).fill(0.19);
    const ewmaSmFast = new Array(10).fill(0.1);
    const ewmaSmSlow = new Array(10).fill(0.1);

    const s365 = Math.max(0, n - 365);
    const s180 = Math.max(0, n - 180);
    const s90 = Math.max(0, n - 90);

    let obsG7Bo = 0.0;
    let expG7Bo = 0.0;

    for (let k = 0; k < n; k++) {
      const x = spIdx[k];
      const h = spHeads[k];
      const tl = spTails[k];
      const sm = spSums[k];
      const df = spDiffs[k];
      const bk = spBos[k];

      cntAll[x] += 1;
      if (k >= s365) cnt365[x] += 1;
      if (k >= s180) cnt180[x] += 1;
      if (k >= s90) cnt90[x] += 1;
      numLast[x] = k;

      const tSet = h === tl ? [h] : [h, tl];
      for (const d of tSet) {
        if (chamLast[d] !== -1) chamGaps.push(k - 1 - chamLast[d]);
        chamLast[d] = k;
      }
      if (tongLast[sm] !== -1) tongGaps.push(k - 1 - tongLast[sm]);
      tongLast[sm] = k;
      if (hieuLast[df] !== -1) hieuGaps.push(k - 1 - hieuLast[df]);
      hieuLast[df] = k;
      boLast[bk] = k;

      if (df === 0) {
        if (kbLast !== -1) kbGaps.push(k - 1 - kbLast);
        kbLast = k;
      } else if (df === 5) {
        if (klLast !== -1) klGaps.push(k - 1 - klLast);
        klLast = k;
      } else if (df === 1 || df === 9) {
        if (skLast !== -1) skGaps.push(k - 1 - skLast);
        skLast = k;
      }

      for (let di = 0; di < 10; di++) {
        const hc = di === h || di === tl ? 1.0 : 0.0;
        ewmaChFast[di] = 0.86 * ewmaChFast[di] + 0.14 * hc;
        ewmaChSlow[di] = 0.965 * ewmaChSlow[di] + 0.035 * hc;
        const hs = di === sm ? 1.0 : 0.0;
        ewmaSmFast[di] = 0.86 * ewmaSmFast[di] + 0.14 * hs;
        ewmaSmSlow[di] = 0.965 * ewmaSmSlow[di] + 0.035 * hs;
      }

      if (draws[k].station === tStation) {
        stHCnt[h] += 1.0;
        stTCnt[tl] += 1.0;
        stSCnt[sm] += 1.0;
      }

      if (k >= 1) {
        const w = k >= s90 ? 1.3 : 1.0;
        sumTr[spSums[k - 1]][sm] += w;
        headTr[spHeads[k - 1]][h] += w;
        tailTr[spTails[k - 1]][tl] += w;
        boTr[spBos[k - 1]][bk] += w;
        const ptSet =
          spHeads[k - 1] === spTails[k - 1]
            ? [spHeads[k - 1]]
            : [spHeads[k - 1], spTails[k - 1]];
        for (const pt of ptSet) {
          for (const ct of tSet) {
            touchTr[pt][ct] += w;
          }
        }

        if (k >= Math.max(1, s365)) {
          const pG7Raw = (draws[k - 1].prizes && draws[k - 1].prizes.prize7) || [];
          const g7BosSet = new Set();
          for (const s7 of pG7Raw) {
            const s7p = String(s7).padStart(2, "0").slice(-2);
            const v7 = (s7p.charCodeAt(0) - 48) * 10 + (s7p.charCodeAt(1) - 48);
            g7BosSet.add(NUM_BO[v7]);
          }
          if (g7BosSet.size > 0) {
            for (const bi of g7BosSet) expG7Bo += BO_BASE_PROB[bi];
            if (g7BosSet.has(bk)) obsG7Bo += 1.0;
          }
        }
      }

      if (k >= 2) {
        const w2 = k >= s90 ? 1.3 : 1.0;
        sumTr2[spSums[k - 2] * 10 + spSums[k - 1]][sm] += w2;
        quadTr2[NUM_QUAD[spIdx[k - 2]] * 4 + NUM_QUAD[spIdx[k - 1]]][NUM_QUAD[x]] += w2;
        parTr2[NUM_PAR[spIdx[k - 2]] * 4 + NUM_PAR[spIdx[k - 1]]][NUM_PAR[x]] += w2;
      }
    }

    const numGan = Array.from(numLast, (ls) => (ls === -1 ? n : n - 1 - ls));
    const chamGan = Array.from(chamLast, (ls) => (ls === -1 ? n : n - 1 - ls));
    const tongGan = Array.from(tongLast, (ls) => (ls === -1 ? n : n - 1 - ls));
    const hieuGan = Array.from(hieuLast, (ls) => (ls === -1 ? n : n - 1 - ls));
    const boGan = Array.from(boLast, (ls) => (ls === -1 ? n : n - 1 - ls));

    function winCounts(winLen) {
      const wL = Math.min(winLen, n);
      const hw = new Int32Array(10);
      const tw = new Int32Array(10);
      const sw = new Int32Array(10);
      const dw = new Int32Array(10);
      const cw = new Int32Array(10);
      const bw = new Int32Array(N_BO);
      for (let kk = n - wL; kk < n; kk++) {
        const hk = spHeads[kk];
        const tk = spTails[kk];
        const sk = spSums[kk];
        const dk = spDiffs[kk];
        const bkk = spBos[kk];
        hw[hk] += 1;
        tw[tk] += 1;
        sw[sk] += 1;
        dw[dk] += 1;
        bw[bkk] += 1;
        cw[hk] += 1;
        if (tk !== hk) cw[tk] += 1;
      }
      return { wL, hw, tw, sw, dw, cw, bw };
    }

    const wc8 = winCounts(8);
    const wc12 = winCounts(12);
    const wc22 = winCounts(22);
    const wc28 = winCounts(28);
    const wc45 = winCounts(45);
    const w8 = wc8.wL;
    const w12 = wc12.wL;
    const w22 = wc22.wL;
    const w28 = wc28.wL;
    const w45 = wc45.wL;
    const w90f = Math.min(90, n);
    const w180f = Math.min(180, n);
    const w365 = Math.min(365, n);

    // M1 (`bo_bong_kep`): Multi-Horizon Equilibrium Deficit Reversion (22/28/365d)
    const rawM01 = new Array(100);
    for (let i = 0; i < 100; i++) {
      const a = NUM_HEAD[i];
      const b = NUM_TAIL[i];
      const u = NUM_SUM[i];
      const df = NUM_DIFF[i];
      const bk = NUM_BO[i];
      rawM01[i] =
        (0.55 * ((cntAll[i] + 0.75) / (n + 75.0)) +
          0.45 * ((cnt365[i] + 0.45) / (w365 + 45.0))) *
        Math.pow((w22 * 0.1 + 2.8) / (wc22.hw[a] + 2.8), 0.3) *
        Math.pow((w22 * 0.1 + 2.8) / (wc22.tw[b] + 2.8), 0.3) *
        Math.pow((w22 * 0.1 + 2.8) / (wc22.sw[u] + 2.8), 0.3) *
        Math.pow((w22 * 0.1 + 3.2) / (wc22.dw[df] + 3.2), 0.18) *
        Math.pow(
          0.5 *
            ((w22 * 0.19 + 4.0) / (wc22.cw[a] + 4.0) +
              (w22 * 0.19 + 4.0) / (wc22.cw[b] + 4.0)),
          0.25
        ) *
        Math.pow((w28 * BO_BASE_PROB[bk] + 2.4) / (wc28.bw[bk] + 2.4), 0.22);
    }
    const probM01 = normProb100(rawM01);

    // M2 (`sinkhorn_ipf_2d`): 4D Sinkhorn-Knopp Matrix Raking (Row Đầu × Col Đuôi × Diag Tổng × Anti-Diag Hiệu)
    const tgtHRaw = Array.from(
      { length: 10 },
      (_, d) =>
        Math.pow((w12 * 0.1 + 2.0) / (wc12.hw[d] + 2.0), 0.32) *
        Math.pow((w45 * 0.1 + 4.0) / (wc45.hw[d] + 4.0), 0.45)
    );
    const shTh = sumArr(tgtHRaw) || 1.0;
    const tgtH = tgtHRaw.map((v) => v / shTh);

    const tgtTRaw = Array.from(
      { length: 10 },
      (_, d) =>
        Math.pow((w12 * 0.1 + 2.0) / (wc12.tw[d] + 2.0), 0.32) *
        Math.pow((w45 * 0.1 + 4.0) / (wc45.tw[d] + 4.0), 0.45)
    );
    const shTt = sumArr(tgtTRaw) || 1.0;
    const tgtT = tgtTRaw.map((v) => v / shTt);

    const tgtSRaw = Array.from(
      { length: 10 },
      (_, d) =>
        Math.pow((w12 * 0.1 + 2.0) / (wc12.sw[d] + 2.0), 0.32) *
        Math.pow((w45 * 0.1 + 4.0) / (wc45.sw[d] + 4.0), 0.45)
    );
    const shTs = sumArr(tgtSRaw) || 1.0;
    const tgtS = tgtSRaw.map((v) => v / shTs);

    const tgtDRaw = Array.from({ length: 10 }, (_, d) =>
      Math.pow((w22 * 0.1 + 2.6) / (wc22.dw[d] + 2.6), 0.28)
    );
    const shTd = sumArr(tgtDRaw) || 1.0;
    const tgtD = tgtDRaw.map((v) => v / shTd);

    const grid = Array.from(
      { length: 100 },
      (_, i) =>
        0.55 * ((cntAll[i] + 1.0) / (n + 100.0)) +
        0.45 * ((cnt365[i] + 0.6) / (w365 + 60.0))
    );
    for (let iter = 0; iter < 4; iter++) {
      for (let a = 0; a < 10; a++) {
        let rs = 0.0;
        for (let b = 0; b < 10; b++) rs += grid[a * 10 + b];
        const fa = tgtH[a] / (rs || 1e-9);
        for (let b = 0; b < 10; b++) grid[a * 10 + b] *= fa;
      }
      for (let b = 0; b < 10; b++) {
        let cs = 0.0;
        for (let a = 0; a < 10; a++) cs += grid[a * 10 + b];
        const fb = tgtT[b] / (cs || 1e-9);
        for (let a = 0; a < 10; a++) grid[a * 10 + b] *= fb;
      }
      const ds = new Array(10).fill(0.0);
      for (let i = 0; i < 100; i++) ds[NUM_SUM[i]] += grid[i];
      for (let i = 0; i < 100; i++) {
        const u = NUM_SUM[i];
        grid[i] *= tgtS[u] / (ds[u] || 1e-9);
      }
      const dd = new Array(10).fill(0.0);
      for (let i = 0; i < 100; i++) dd[NUM_DIFF[i]] += grid[i];
      for (let i = 0; i < 100; i++) {
        const dfI = NUM_DIFF[i];
        grid[i] *= tgtD[dfI] / (dd[dfI] || 1e-9);
      }
    }
    const probM02 = normProb100(grid);

    // M3 (`hazard_da_tang`): Multi-Scale KM Survival Hazard (smooth without step cliff)
    const hzCham = discreteHazard(chamGaps, chamGan, 0.19, 20.0);
    const hzTong = discreteHazard(tongGaps, tongGan, 0.1, 20.0);
    const rawM03 = new Array(100);
    for (let i = 0; i < 100; i++) {
      const a = NUM_HEAD[i];
      const b = NUM_TAIL[i];
      const u = NUM_SUM[i];
      const bk = NUM_BO[i];
      const boRatio = boGan[bk] / (1.0 / BO_BASE_PROB[bk] - 1.0);
      const boMat = boRatio >= 0.75 && boRatio <= 1.9 ? 1.07 : 1.0;
      const ng = numGan[i];
      const numFactor = ng >= 35 && ng <= 165 ? 1.08 : ng === 0 ? 0.9 : 1.0;
      rawM03[i] =
        Math.pow((0.5 * (hzCham[a] + hzCham[b])) / 0.19, 0.5) *
        Math.pow(hzTong[u] / 0.1, 0.45) *
        boMat *
        numFactor;
    }
    const probM03 = normProb100(rawM03);

    // M4 (`cham_tong_markov`): Multi-Year Structural Order-1 Markov
    const lh = spHeads[n - 1];
    const ltl = spTails[n - 1];
    const lsm = spSums[n - 1];
    const lbk = spBos[n - 1];
    const sSumRow = sumArr(sumTr[lsm]);
    const sHeadRow = sumArr(headTr[lh]);
    const sTailRow = sumArr(tailTr[ltl]);
    const sBoRow = sumArr(boTr[lbk]);
    const ps = sumTr[lsm].map((v) => v / sSumRow);
    const ph = headTr[lh].map((v) => v / sHeadRow);
    const ptl = tailTr[ltl].map((v) => v / sTailRow);
    const pbo = boTr[lbk].map((v) => v / sBoRow);
    const pts = lh === ltl ? [lh] : [lh, ltl];
    const ptchRaw = Array.from({ length: 10 }, (_, d) => {
      let acc = 0.0;
      for (const p of pts) acc += touchTr[p][d] / sumArr(touchTr[p]);
      return acc / pts.length;
    });
    const ptchS = sumArr(ptchRaw) || 1.0;
    const ptch = ptchRaw.map((v) => v / ptchS);
    const rawM04 = new Array(100);
    for (let i = 0; i < 100; i++) {
      const a = NUM_HEAD[i];
      const b = NUM_TAIL[i];
      const u = NUM_SUM[i];
      const bk = NUM_BO[i];
      rawM04[i] =
        Math.pow(ps[u] / 0.1, 0.45) *
        Math.pow(ph[a] / 0.1, 0.35) *
        Math.pow(ptl[b] / 0.1, 0.35) *
        Math.pow((0.5 * (ptch[a] + ptch[b])) / 0.1, 0.35) *
        Math.pow(pbo[bk] / BO_BASE_PROB[bk], 0.28);
    }
    const probM04 = normProb100(rawM04);

    // M5 (`lo_roi_len_de`): Calibrated Lô Rơi 1N/3N + 25d Loto Intensity -> Đề & Gentle Dead-Zone
    const sameH2 = n >= 2 && spHeads[n - 1] === spHeads[n - 2];
    const sameT2 = n >= 2 && spTails[n - 1] === spTails[n - 2];
    const sameS2 = n >= 2 && spSums[n - 1] === spSums[n - 2];
    const sameH3 =
      n >= 3 &&
      spHeads[n - 1] === spHeads[n - 2] &&
      spHeads[n - 2] === spHeads[n - 3];
    const sameT3 =
      n >= 3 &&
      spTails[n - 1] === spTails[n - 2] &&
      spTails[n - 2] === spTails[n - 3];
    const sameS3 =
      n >= 3 &&
      spSums[n - 1] === spSums[n - 2] &&
      spSums[n - 2] === spSums[n - 3];
    const cMap1 = draws[n - 1].last2_counts || {};
    const loto1d = new Map();
    for (const su of draws[n - 1].unique_last2) {
      loto1d.set(parseInt(su, 10), Number(cMap1[su] || 1));
    }
    const loto3d = new Set();
    for (let kk = Math.max(0, n - 3); kk < n; kk++) {
      for (const su of draws[kk].unique_last2) loto3d.add(parseInt(su, 10));
    }
    const w25Lo = Math.min(25, n);
    const loto25dCnt = new Int32Array(100);
    for (let kk = n - w25Lo; kk < n; kk++) {
      const cMap25 = draws[kk].last2_counts || {};
      for (const su of draws[kk].unique_last2) {
        loto25dCnt[parseInt(su, 10)] += Number(cMap25[su] || 1);
      }
    }
    const rawM05 = new Array(100);
    for (let i = 0; i < 100; i++) {
      let v = Math.pow((loto25dCnt[i] + 3.5) / (w25Lo * 0.27 + 3.5), 0.22);
      if (loto1d.has(i)) {
        v *= loto1d.get(i) >= 2 ? 1.14 : 1.09;
      } else if (loto3d.has(i)) {
        v *= 1.04;
      }
      if (i === spIdx[n - 1]) v *= 0.84;
      if (sameH3 && NUM_HEAD[i] === spHeads[n - 1]) v *= 0.85;
      if (sameT3 && NUM_TAIL[i] === spTails[n - 1]) v *= 0.85;
      if (sameS3 && NUM_SUM[i] === spSums[n - 1]) v *= 0.85;
      if (numGan[i] > 340) v *= 0.9;
      else if (numGan[i] >= 40 && numGan[i] <= 165) v *= 1.06;
      rawM05[i] = v;
    }
    const probM05 = normProb100(rawM05);

    // M6 (`dai_tu_phan_vi`): 6-Station Stratified + 16-Draw Quadrant/Parity Equilibrium
    const shS = sumArr(stHCnt);
    const stS = sumArr(stTCnt);
    const ssS = sumArr(stSCnt);
    const w16 = Math.min(16, n);
    const q16 = new Int32Array(4);
    const p16 = new Int32Array(4);
    for (let kk = n - w16; kk < n; kk++) {
      q16[NUM_QUAD[spIdx[kk]]] += 1;
      p16[NUM_PAR[spIdx[kk]]] += 1;
    }
    const rawM06 = new Array(100);
    for (let i = 0; i < 100; i++) {
      rawM06[i] =
        Math.pow(stHCnt[NUM_HEAD[i]] / shS / 0.1, 0.38) *
        Math.pow(stTCnt[NUM_TAIL[i]] / stS / 0.1, 0.38) *
        Math.pow(stSCnt[NUM_SUM[i]] / ssS / 0.1, 0.32) *
        Math.pow((w16 * 0.25 + 3.0) / (q16[NUM_QUAD[i]] + 3.0), 0.24) *
        Math.pow((w16 * 0.25 + 3.0) / (p16[NUM_PAR[i]] + 3.0), 0.24);
    }
    const probM06 = normProb100(rawM06);

    // M7 (`chi2_contingency_2d`): 2D Contingency Tensor (Chạm×Tổng & Bộ×Parity Deficit)
    const w35 = Math.min(35, n);
    const ct35 = Array.from({ length: 10 }, () => new Int32Array(10));
    const bp35 = Array.from({ length: N_BO }, () => new Int32Array(4));
    for (let kk = n - w35; kk < n; kk++) {
      const hk = spHeads[kk];
      const tk = spTails[kk];
      const sk = spSums[kk];
      const bkk = spBos[kk];
      const pk = NUM_PAR[spIdx[kk]];
      ct35[hk][sk] += 1;
      if (tk !== hk) ct35[tk][sk] += 1;
      bp35[bkk][pk] += 1;
    }
    const rawM07 = new Array(100);
    for (let i = 0; i < 100; i++) {
      const a = NUM_HEAD[i];
      const b = NUM_TAIL[i];
      const u = NUM_SUM[i];
      const bk = NUM_BO[i];
      const pk = NUM_PAR[i];
      rawM07[i] =
        Math.pow((cntAll[i] + 1.5) / (n + 150.0), 0.45) *
        Math.pow(
          0.5 *
            ((w35 * 0.019 + 1.2) / (ct35[a][u] + 1.2) +
              (w35 * 0.019 + 1.2) / (ct35[b][u] + 1.2)),
          0.45
        ) *
        Math.pow((w35 * BO_BASE_PROB[bk] * 0.25 + 0.9) / (bp35[bk][pk] + 0.9), 0.35);
    }
    const probM07 = normProb100(rawM07);

    // M8 (`ou_zscore_db`): Multi-Horizon Ornstein-Uhlenbeck Z-Score Mean Reversion
    const rawM08 = new Array(100);
    const sd12 = Math.sqrt(Math.max(0.1, w12 * 0.09));
    const sd45 = Math.sqrt(Math.max(0.1, w45 * 0.09));
    const sd180 = Math.sqrt(Math.max(0.5, w180f * 0.0099));
    for (let i = 0; i < 100; i++) {
      const a = NUM_HEAD[i];
      const b = NUM_TAIL[i];
      const u = NUM_SUM[i];
      const bk = NUM_BO[i];
      const zh =
        ((w12 * 0.1 - wc12.hw[a]) / sd12) * 0.35 +
        ((w45 * 0.1 - wc45.hw[a]) / sd45) * 0.65;
      const zt =
        ((w12 * 0.1 - wc12.tw[b]) / sd12) * 0.35 +
        ((w45 * 0.1 - wc45.tw[b]) / sd45) * 0.65;
      const zs =
        ((w12 * 0.1 - wc12.sw[u]) / sd12) * 0.35 +
        ((w45 * 0.1 - wc45.sw[u]) / sd45) * 0.65;
      const zbo =
        (w45 * BO_BASE_PROB[bk] - wc45.bw[bk]) /
        Math.sqrt(Math.max(0.1, w45 * BO_BASE_PROB[bk] * (1.0 - BO_BASE_PROB[bk])));
      const znum = (w180f * 0.01 - cnt180[i]) / sd180;
      const drift = 0.16 * zh + 0.16 * zt + 0.16 * zs + 0.14 * zbo + 0.08 * znum;
      rawM08[i] = Math.exp(Math.max(-0.85, Math.min(0.85, drift)));
    }
    const probM08 = normProb100(rawM08);

    // M9 (`weibull_renewal_db`): Parametric Weibull Renewal Hazard (smooth without step cliff)
    const rawM09 = new Array(100);
    for (let i = 0; i < 100; i++) {
      const a = NUM_HEAD[i];
      const b = NUM_TAIL[i];
      const u = NUM_SUM[i];
      const bk = NUM_BO[i];
      const rcA = Math.min(2.6, (chamGan[a] + 0.6) / 4.26);
      const rcB = Math.min(2.6, (chamGan[b] + 0.6) / 4.26);
      const rtU = Math.min(2.6, (tongGan[u] + 0.8) / 9.0);
      const rbK = Math.min(2.6, (boGan[bk] + 0.8) / (1.0 / BO_BASE_PROB[bk] - 1.0));
      const wbCh =
        0.5 *
        (Math.pow(rcA, 0.28) * Math.exp(-0.1 * Math.max(0.0, rcA - 1.5)) +
          Math.pow(rcB, 0.28) * Math.exp(-0.1 * Math.max(0.0, rcB - 1.5)));
      const wbTg = Math.pow(rtU, 0.26) * Math.exp(-0.1 * Math.max(0.0, rtU - 1.5));
      const wbBo = Math.pow(rbK, 0.24) * Math.exp(-0.1 * Math.max(0.0, rbK - 1.5));
      const rnI = numGan[i] / 99.0;
      const wbNm =
        Math.pow(Math.min(2.2, rnI + 0.25), 0.14) *
        Math.exp(-0.11 * Math.max(0.0, rnI - 1.8));
      rawM09[i] = wbCh * wbTg * wbBo * wbNm;
    }
    const probM09 = normProb100(rawM09);

    // M10 (`chu_ky_kep_sat_hieu`): Kép Bằng · Kép Lệch · Sát Kép & Hiệu Survival
    const kbGan = kbLast === -1 ? n : n - 1 - kbLast;
    const klGan = klLast === -1 ? n : n - 1 - klLast;
    const skGan = skLast === -1 ? n : n - 1 - skLast;
    const hzKb = discreteHazard(kbGaps, [kbGan], 0.1, 18.0)[0] / 0.1;
    const hzKl = discreteHazard(klGaps, [klGan], 0.1, 18.0)[0] / 0.1;
    const hzSk = discreteHazard(skGaps, [skGan], 0.2, 18.0)[0] / 0.2;
    const hzHieu = discreteHazard(hieuGaps, hieuGan, 0.1, 20.0).map((v) => v / 0.1);
    const w30 = Math.min(30, n);
    let kb30 = 0;
    let kl30 = 0;
    let sk30 = 0;
    const hieu30 = new Int32Array(10);
    for (let kk = n - w30; kk < n; kk++) {
      const dk = spDiffs[kk];
      hieu30[dk] += 1;
      if (dk === 0) kb30 += 1;
      else if (dk === 5) kl30 += 1;
      else if (dk === 1 || dk === 9) sk30 += 1;
    }
    const rKb30 = (w30 * 0.1 + 2.5) / (kb30 + 2.5);
    const rKl30 = (w30 * 0.1 + 2.5) / (kl30 + 2.5);
    const rSk30 = (w30 * 0.2 + 3.0) / (sk30 + 3.0);
    const rH30 = Array.from({ length: 10 }, (_, d) => (w30 * 0.1 + 2.8) / (hieu30[d] + 2.8));
    const rawM10 = new Array(100);
    for (let i = 0; i < 100; i++) {
      const df = NUM_DIFF[i];
      let grp = 1.0;
      if (df === 0) grp = Math.pow(hzKb, 0.42) * Math.pow(rKb30, 0.26);
      else if (df === 5) grp = Math.pow(hzKl, 0.42) * Math.pow(rKl30, 0.26);
      else if (df === 1 || df === 9) grp = Math.pow(hzSk, 0.38) * Math.pow(rSk30, 0.24);
      rawM10[i] = grp * Math.pow(hzHieu[df], 0.36) * Math.pow(rH30[df], 0.24);
    }
    const probM10 = normProb100(rawM10);

    // M11 (`markov_bac2_ewma`): Order-2 Markov + Dual-Horizon EWMA Reversion
    let ps2;
    let pq2;
    let pp2;
    if (n >= 2) {
      const curSt2 = spSums[n - 2] * 10 + spSums[n - 1];
      const s2Sum = sumArr(sumTr2[curSt2]);
      const ps2Raw = sumTr2[curSt2].map((v) => v / s2Sum);
      ps2 = Array.from({ length: 10 }, (_, u) => 0.55 * ps2Raw[u] + 0.45 * ps[u]);
      const qKey = NUM_QUAD[spIdx[n - 2]] * 4 + NUM_QUAD[spIdx[n - 1]];
      const qSum = sumArr(quadTr2[qKey]);
      pq2 = quadTr2[qKey].map((v) => v / qSum);
      const pKey = NUM_PAR[spIdx[n - 2]] * 4 + NUM_PAR[spIdx[n - 1]];
      const pSum = sumArr(parTr2[pKey]);
      pp2 = parTr2[pKey].map((v) => v / pSum);
    } else {
      ps2 = ps.slice();
      pq2 = [0.25, 0.25, 0.25, 0.25];
      pp2 = [0.25, 0.25, 0.25, 0.25];
    }
    const chEw = Array.from(
      { length: 10 },
      (_, d) =>
        0.55 * (ewmaChSlow[d] / 0.19) + 0.45 * (0.19 / Math.max(0.08, ewmaChFast[d]))
    );
    const smEw = Array.from(
      { length: 10 },
      (_, d) =>
        0.55 * (ewmaSmSlow[d] / 0.1) + 0.45 * (0.1 / Math.max(0.045, ewmaSmFast[d]))
    );
    const rawM11 = new Array(100);
    for (let i = 0; i < 100; i++) {
      const a = NUM_HEAD[i];
      const b = NUM_TAIL[i];
      const u = NUM_SUM[i];
      rawM11[i] =
        Math.pow(ps2[u] / 0.1, 0.42) *
        Math.pow(pq2[NUM_QUAD[i]] / 0.25, 0.24) *
        Math.pow(pp2[NUM_PAR[i]] / 0.25, 0.24) *
        Math.pow(0.5 * (chEw[a] + chEw[b]), 0.24) *
        Math.pow(smEw[u], 0.22);
    }
    const probM11 = normProb100(rawM11);

    // M12 (`cau_de_hieu_chuan`): 107-Digit Board Deficit + 8-Draw Structural Reversion (smooth)
    const flNow = flattenDraw107Digits(draws[n - 1]).digits;
    const dig107 = new Int32Array(10);
    for (let c = 0; c < flNow.length; c++) {
      dig107[flNow.charCodeAt(c) - 48] += 1;
    }
    const rawM12 = new Array(100);
    for (let i = 0; i < 100; i++) {
      const a = NUM_HEAD[i];
      const b = NUM_TAIL[i];
      const u = NUM_SUM[i];
      const bk = NUM_BO[i];
      rawM12[i] =
        Math.pow(0.5 * (18.7 / (dig107[a] + 8.0) + 18.7 / (dig107[b] + 8.0)), 0.36) *
        Math.pow(
          0.5 *
            ((w8 * 0.19 + 2.8) / (wc8.cw[a] + 2.8) +
              (w8 * 0.19 + 2.8) / (wc8.cw[b] + 2.8)),
          0.3
        ) *
        Math.pow((w8 * 0.1 + 2.2) / (wc8.sw[u] + 2.2), 0.3) *
        Math.pow((w8 * BO_BASE_PROB[bk] + 1.8) / (wc8.bw[bk] + 1.8), 0.26);
    }
    const probM12 = normProb100(rawM12);

    // M13 (`dirichlet_multiscale_db`): Multi-Scale Decayed Dirichlet Posterior (90/180/365/All)
    const rawM13 = new Array(100);
    for (let i = 0; i < 100; i++) {
      rawM13[i] =
        Math.pow(
          0.45 * ((cntAll[i] + 1.2) / (n + 120.0)) +
            0.35 * ((cnt365[i] + 0.8) / (w365 + 80.0)) +
            0.2 * ((cnt180[i] + 0.6) / (w180f + 60.0)),
          0.68
        ) * Math.pow((w90f * 0.01 + 1.6) / (cnt90[i] + 1.6), 0.32);
    }
    const probM13 = normProb100(rawM13);

    // M14 (`mirror_shadow_coupling`): Adaptive Continuity & Loto-27 Multi-Window Mirror/Shadow Coupling
    const wReg = Math.min(8, Math.max(0, n - 1));
    let touchRepCnt = 0;
    let lotoFallCnt = 0;
    for (let kk = n - wReg; kk < n; kk++) {
      const curS = spList[kk];
      const prvS = spList[kk - 1];
      if (prvS.includes(curS[0]) || prvS.includes(curS[1])) {
        touchRepCnt += 1;
      }
      if (draws[kk - 1].unique_last2.includes(curS)) {
        lotoFallCnt += 1;
      }
    }
    const touchRate = touchRepCnt / Math.max(1, wReg);
    const lotoRate = lotoFallCnt / Math.max(1, wReg);

    const w7Lo = Math.min(7, n);
    const loto7dCnt = new Int32Array(100);
    for (let kk = n - w7Lo; kk < n; kk++) {
      const cMap7 = draws[kk].last2_counts || {};
      for (const su of draws[kk].unique_last2) {
        loto7dCnt[parseInt(su, 10)] += Number(cMap7[su] || 1);
      }
    }
    const g7Touches = new Set();
    const pG7Last = (draws[n - 1].prizes && draws[n - 1].prizes.prize7) || [];
    for (const s7 of pG7Last) {
      const s7p = String(s7).padStart(2, "0").slice(-2);
      g7Touches.add(s7p.charCodeAt(0) - 48);
      g7Touches.add(s7p.charCodeAt(1) - 48);
    }

    const touchMult = 1.0 + Math.max(-0.06, Math.min(0.1, 0.28 * (touchRate - 0.34)));
    const loto1Mult = 1.04 + Math.max(0.0, Math.min(0.14, 0.35 * (lotoRate - 0.22)));
    const rawM14 = new Array(100);
    for (let i = 0; i < 100; i++) {
      const a = NUM_HEAD[i];
      const b = NUM_TAIL[i];
      let v = Math.pow((w25Lo * 0.27 + 4.5) / (loto25dCnt[i] + 4.5), 0.14);
      v *= Math.pow((loto7dCnt[i] + 2.5) / (w7Lo * 0.27 + 2.5), 0.14);
      v *= Math.pow((loto7dCnt[MIRROR_100[i]] + 2.5) / (w7Lo * 0.27 + 2.5), 0.14);
      v *= Math.pow((loto7dCnt[SHADOW_100[i]] + 2.5) / (w7Lo * 0.27 + 2.5), 0.1);
      if (loto1d.has(i)) {
        v *= loto1Mult * (loto1d.get(i) >= 2 ? 1.03 : 1.0);
      }
      if (a === lh || a === ltl || b === lh || b === ltl) {
        v *= touchMult;
      }
      if (g7Touches.has(a) || g7Touches.has(b)) {
        v *= 1.04;
      }
      rawM14[i] = v;
    }
    const probM14 = normProb100(rawM14);

    // M15 (`polya_cycle_resonance`): Dirichlet-Multinomial Pólya Shrinkage + Smooth Cycle Resonance
    const rawM15 = new Array(100);
    for (let i = 0; i < 100; i++) {
      const estMeanGap = (n + 500.0) / (cntAll[i] + 5.05);
      const ratio = numGan[i] / Math.max(20.0, estMeanGap);
      let resF;
      if (ratio <= 1.45) {
        resF = 0.94 + 0.2 * Math.sin(Math.PI * Math.min(1.0, ratio / 1.45));
      } else if (ratio <= 2.8) {
        resF = 1.02 - 0.07 * (ratio - 1.45);
      } else {
        resF = 0.88;
      }
      rawM15[i] = Math.pow((cnt365[i] + 0.35) / (w365 + 35.0), 0.48) * resF;
    }
    const probM15 = normProb100(rawM15);

    const subVecs = {
      bo_bong_kep: probM01,
      sinkhorn_ipf_2d: probM02,
      polya_cycle_resonance: probM15,
      mirror_shadow_coupling: probM14,
      cau_de_hieu_chuan: probM12,
      dai_tu_phan_vi: probM06,
      lo_roi_len_de: probM05,
      chi2_contingency_2d: probM07,
      ou_zscore_db: probM08,
      dirichlet_multiscale_db: probM13,
      markov_bac2_ewma: probM11,
      cham_tong_markov: probM04,
      hazard_da_tang: probM03,
      weibull_renewal_db: probM09,
      chu_ky_kep_sat_hieu: probM10,
    };

    const elimReasons = [`Đề sát kỳ trước [${spList[n - 1]}]`];
    if (sameH2) elimReasons.push(`Đầu ${spHeads[n - 1]} bệt 2 kỳ`);
    if (sameT2) elimReasons.push(`Đuôi ${spTails[n - 1]} bệt 2 kỳ`);
    if (sameS2) elimReasons.push(`Tổng ${spSums[n - 1]} bệt 2 kỳ`);
    elimReasons.push("Các bộ dư tần suất 22 kỳ & gan cực đại >320 kỳ");

    const spFullLast = String(draws[n - 1].prizes.special)
      .padStart(5, "0")
      .slice(-5);
    const outVal = {
      subVecs,
      numGan,
      chamGan,
      tongGan,
      boGan,
      spFullLast,
      spLast2Last: spList[n - 1],
      elimSummaryTxt: elimReasons.join(" • "),
      g7Meta: [obsG7Bo, expG7Bo, Math.max(1, s365), n],
    };
    if (SPECIAL_RAW15_CACHE.size > 512) SPECIAL_RAW15_CACHE.clear();
    SPECIAL_RAW15_CACHE.set(ck, outVal);
    return outVal;
  }

  function computeSpecialPreqWeights(draws, n, priorWeights, prefixHashes, lookback = 30) {
    if (n < 45 || lookback <= 0) {
      let sw0 = 0.0;
      for (const k of SPECIAL_MODEL_KEYS) sw0 += priorWeights[k];
      sw0 = sw0 || 1.0;
      const out0 = {};
      for (const k of SPECIAL_MODEL_KEYS) out0[k] = priorWeights[k] / sw0;
      return out0;
    }

    const effLb = Math.max(lookback, 30);
    const startT = Math.max(35, n - effLb);
    const skFast = {};
    const skSlow = {};
    for (const k of SPECIAL_MODEL_KEYS) {
      skFast[k] = 0.0;
      skSlow[k] = 0.0;
    }

    for (let t = startT; t < n; t++) {
      const age = n - 1 - t;
      const actIdx = parseInt(String(draws[t].special_last2).padStart(2, "0"), 10);
      const pHashT = prefixHashes ? prefixHashes[t] : t;
      const stepCk = `v6|${t}|${pHashT}|${actIdx}`;
      let stepSk = SPECIAL_STEP_SKILL_CACHE.get(stepCk);
      if (!stepSk) {
        const subT = compute15SpecialModelsCore(draws, t, draws[t].station, pHashT).subVecs;
        stepSk = {};
        for (const k of SPECIAL_MODEL_KEYS) {
          const vec = subT[k];
          const order = Array.from({ length: 100 }, (_, idx) => idx).sort(
            (a, b) => vec[b] - vec[a] || a - b
          );
          const rK = order.indexOf(actIdx) + 1;
          let sc = (50.5 - rK) / 32.0;
          if (rK <= 10) sc += 0.72;
          else if (rK <= 20) sc += 0.42;
          else if (rK <= 36) sc += 0.22;
          else if (rK > 64) sc -= 0.22;
          stepSk[k] = sc;
        }
        if (SPECIAL_STEP_SKILL_CACHE.size > 1024) SPECIAL_STEP_SKILL_CACHE.clear();
        SPECIAL_STEP_SKILL_CACHE.set(stepCk, stepSk);
      }
      if (age < 8) {
        const df = Math.pow(0.85, age);
        for (const k of SPECIAL_MODEL_KEYS) skFast[k] += df * stepSk[k];
      }
      if (age < 30) {
        const ds = Math.pow(0.955, age);
        for (const k of SPECIAL_MODEL_KEYS) skSlow[k] += ds * stepSk[k];
      }
    }

    const rawW = {};
    let sw = 0.0;
    for (const k of SPECIAL_MODEL_KEYS) {
      const v =
        priorWeights[k] *
        Math.exp(Math.max(-0.85, Math.min(1.0, 0.3 * skFast[k] + 0.18 * skSlow[k])));
      rawW[k] = v;
      sw += v;
    }
    sw = sw || 1.0;
    const out = {};
    for (const k of SPECIAL_MODEL_KEYS) out[k] = rawW[k] / sw;
    return out;
  }

  function combine15SpecialModels(subVecs, effWeights, zRatio = 0.62, damping = 0.24) {
    const zMap = {};
    const rkMap = {};
    for (const k of SPECIAL_MODEL_KEYS) {
      const vec = subVecs[k];
      zMap[k] = stdZ100Vec(vec);
      const order = Array.from({ length: 100 }, (_, idx) => idx).sort(
        (a, b) => vec[b] - vec[a] || a - b
      );
      const rArr = new Int32Array(100);
      for (let pos = 0; pos < 100; pos++) {
        rArr[order[pos]] = pos + 1;
      }
      rkMap[k] = rArr;
    }

    const zCombExp = new Array(100);
    const bordaCombExp = new Array(100);
    for (let i = 0; i < 100; i++) {
      let zc = 0.0;
      let bc = 0.0;
      for (const k of SPECIAL_MODEL_KEYS) {
        const w = effWeights[k];
        zc += w * zMap[k][i];
        const rI = rkMap[k][i];
        bc += w * (0.5 * ((100.5 - rI) / 100.0) + 0.5 * (12.0 / (11.0 + rI)));
      }
      zCombExp[i] = Math.exp(zc);
      bordaCombExp[i] = Math.exp(bc);
    }

    const zz = stdZ100Vec(zCombExp);
    const bz = stdZ100Vec(bordaCombExp);
    const bRatio = 1.0 - zRatio;
    const combRaw = new Array(100);
    for (let i = 0; i < 100; i++) {
      combRaw[i] = 0.01 * Math.exp(damping * (zRatio * zz[i] + bRatio * bz[i]));
    }
    return normProb100(combRaw);
  }

  function extractActiveDeBridges(draws, n, obsG7Bo, expG7Bo, s365Start) {
    const spIdx = new Int32Array(n);
    const spSums = new Int32Array(n);
    const spBos = new Int32Array(n);
    for (let k = 0; k < n; k++) {
      const x = parseInt(String(draws[k].special_last2).padStart(2, "0"), 10);
      spIdx[k] = x;
      spSums[k] = NUM_SUM[x];
      spBos[k] = NUM_BO[x];
    }
    const spFullLast = String(draws[n - 1].prizes.special)
      .padStart(5, "0")
      .slice(-5);
    const g1FullLast = String(draws[n - 1].prizes.prize1)
      .padStart(5, "0")
      .slice(-5);

    const bridgeWindow = Math.min(18, n - 1);
    const startBw = n - 1 - bridgeWindow;
    const flatDigitsList = [];
    let posLabels = [];
    for (let t = startBw; t < n; t++) {
      const fl = flattenDraw107Digits(draws[t]);
      flatDigitsList.push(fl.digits);
      if (!posLabels.length) posLabels = fl.labels;
    }

    const numPositions = posLabels.length;
    const posRealStreaks = new Int32Array(numPositions);
    const posRealHits12 = new Int32Array(numPositions);
    const posShadowStreaks = new Int32Array(numPositions);
    const posShadowHits12 = new Int32Array(numPositions);
    const w12Offset = Math.max(0, bridgeWindow - 12);
    const win12Len = Math.min(12, bridgeWindow);

    for (let k = 0; k < numPositions; k++) {
      let stR = 0;
      let runR = true;
      let stS = 0;
      let runS = true;
      for (let relT = bridgeWindow - 1; relT >= 0; relT--) {
        const dRaw = flatDigitsList[relT].charCodeAt(k) - 48;
        const dSh = (dRaw + 5) % 10;
        const nxtSp = spIdx[startBw + relT + 1];
        const nh = Math.floor(nxtSp / 10);
        const nt = nxtSp % 10;
        const hitR = dRaw === nh || dRaw === nt;
        const hitS = hitR || dSh === nh || dSh === nt;
        if (hitR) {
          if (relT >= w12Offset) posRealHits12[k] += 1;
          if (runR) stR += 1;
        } else {
          runR = false;
        }
        if (hitS) {
          if (relT >= w12Offset) posShadowHits12[k] += 1;
          if (runS) stS += 1;
        } else {
          runS = false;
        }
      }
      posRealStreaks[k] = stR;
      posShadowStreaks[k] = stS;
    }

    const rankedReal = Array.from({ length: numPositions }, (_, k) => k).sort(
      (a, b) =>
        posRealStreaks[b] - posRealStreaks[a] ||
        posRealHits12[b] - posRealHits12[a] ||
        a - b
    );
    const rankedShadow = Array.from({ length: numPositions }, (_, k) => k).sort(
      (a, b) =>
        posShadowStreaks[b] - posShadowStreaks[a] ||
        posShadowHits12[b] - posShadowHits12[a] ||
        a - b
    );

    const latestFlat = flatDigitsList[flatDigitsList.length - 1];
    const activeBridges = [];
    const bridgeScores = new Float64Array(100);
    const bridgeTags = Array.from({ length: 100 }, () => []);

    function addTag(idxNum, tagStr) {
      const tagsI = bridgeTags[idxNum];
      if (!tagsI.includes(tagStr) && tagsI.length < 6) {
        tagsI.push(tagStr);
      }
    }

    for (const k of rankedReal.slice(0, 3)) {
      const dVal = latestFlat.charCodeAt(k) - 48;
      const dPred = latestFlat[k];
      const stV = posRealStreaks[k];
      activeBridges.push({
        bridge_type: "Cầu Chạm Thực",
        position_label: posLabels[k],
        predicted_value: `Chạm ${dPred}`,
        recent_hits: posRealHits12[k],
        recent_window: win12Len,
        streak_days: stV,
        hit_rate: posRealHits12[k] / Math.max(1, win12Len),
      });
      const wB = 0.22 + 0.04 * Math.min(4, stV);
      for (let i = 0; i < 100; i++) {
        if (NUM_HEAD[i] === dVal || NUM_TAIL[i] === dVal) {
          bridgeScores[i] += wB;
          addTag(i, `Chạm ${dPred}`);
        }
      }
    }

    for (const k of rankedShadow.slice(0, 2)) {
      const dRaw = latestFlat.charCodeAt(k) - 48;
      const dSh = (dRaw + 5) % 10;
      const stV = posShadowStreaks[k];
      activeBridges.push({
        bridge_type: "Cầu Chạm Thực+Bóng",
        position_label: posLabels[k],
        predicted_value: `Chạm ${dRaw},${dSh}`,
        recent_hits: posShadowHits12[k],
        recent_window: win12Len,
        streak_days: stV,
        hit_rate: posShadowHits12[k] / Math.max(1, win12Len),
      });
      const wB = 0.14 + 0.03 * Math.min(4, stV);
      for (let i = 0; i < 100; i++) {
        const ih = NUM_HEAD[i];
        const it = NUM_TAIL[i];
        if (ih === dRaw || it === dRaw || ih === dSh || it === dSh) {
          bridgeScores[i] += wB;
          addTag(i, `ChạmBóng ${dRaw}/${dSh}`);
        }
      }
    }

    let rowP = Array.from(spFullLast + g1FullLast, (c) => c.charCodeAt(0) - 48);
    while (rowP.length > 2) {
      const nxt = new Array(rowP.length - 1);
      for (let j = 0; j < rowP.length - 1; j++) {
        nxt[j] = (rowP[j] + rowP[j + 1]) % 10;
      }
      rowP = nxt;
    }
    const pasA = rowP[0];
    const pasB = rowP[1];
    const pasAb = pasA * 10 + pasB;
    const pasBa = pasB * 10 + pasA;
    const pasBo = NUM_BO[pasAb];
    const pasPair = pasA === pasB ? `${pasA}${pasB}` : `${pasA}${pasB} - ${pasB}${pasA}`;
    activeBridges.push({
      bridge_type: "Tháp Pascal G.ĐB+G1",
      position_label: "Đỉnh Pascal 10 chữ số (G.ĐB + G1)",
      predicted_value: `${pasPair} (Bộ ${BO_KEYS[pasBo]})`,
      recent_hits: Math.floor(win12Len / 3),
      recent_window: win12Len,
      streak_days: 1,
      hit_rate: 0.36,
    });
    bridgeScores[pasAb] += 0.36;
    addTag(pasAb, `Pascal ${pasA}${pasB}`);
    if (pasBa !== pasAb) {
      bridgeScores[pasBa] += 0.32;
      addTag(pasBa, `Pascal ${pasA}${pasB}`);
    }
    for (let i = 0; i < 100; i++) {
      if (NUM_BO[i] === pasBo) {
        bridgeScores[i] += 0.12;
        addTag(i, `BộPascal ${BO_KEYS[pasBo]}`);
      }
    }

    const validKeyPos = KEY_DE_BRIDGE_POS_107.filter((p) => p < numPositions);
    const pairList = [];
    for (let ui = 0; ui < validKeyPos.length; ui++) {
      const pa = validKeyPos[ui];
      for (let vi = ui + 1; vi < validKeyPos.length; vi++) {
        pairList.push([pa, validKeyPos[vi]]);
      }
    }

    const numPairs = pairList.length;
    const pairSumStreaks = new Int32Array(numPairs);
    const pairSumHits12 = new Int32Array(numPairs);
    const pairBoStreaks = new Int32Array(numPairs);
    const pairBoHits12 = new Int32Array(numPairs);
    const pairDirStreaks = new Int32Array(numPairs);
    const pairDirHits = new Int32Array(numPairs);

    for (let pI = 0; pI < numPairs; pI++) {
      const pa = pairList[pI][0];
      const pb = pairList[pI][1];
      let stSm = 0;
      let runSm = true;
      let stBo = 0;
      let runBo = true;
      let stDr = 0;
      let runDr = true;
      for (let relT = bridgeWindow - 1; relT >= 0; relT--) {
        const flS = flatDigitsList[relT];
        const da = flS.charCodeAt(pa) - 48;
        const db = flS.charCodeAt(pb) - 48;
        const nxtIdx = startBw + relT + 1;
        const nxtSp = spIdx[nxtIdx];
        const ab = da * 10 + db;
        const ba = db * 10 + da;
        const hitSm = (da + db) % 10 === spSums[nxtIdx];
        const hitBo = NUM_BO[ab] === spBos[nxtIdx];
        const hitDr = nxtSp === ab || nxtSp === ba;
        if (hitSm) {
          if (relT >= w12Offset) pairSumHits12[pI] += 1;
          if (runSm) stSm += 1;
        } else {
          runSm = false;
        }
        if (hitBo) {
          if (relT >= w12Offset) pairBoHits12[pI] += 1;
          if (runBo) stBo += 1;
        } else {
          runBo = false;
        }
        if (hitDr) {
          pairDirHits[pI] += 1;
          if (runDr) stDr += 1;
        } else {
          runDr = false;
        }
      }
      pairSumStreaks[pI] = stSm;
      pairBoStreaks[pI] = stBo;
      pairDirStreaks[pI] = stDr;
    }

    const rankedPairSum = Array.from({ length: numPairs }, (_, idxP) => idxP).sort(
      (a, b) =>
        pairSumStreaks[b] - pairSumStreaks[a] ||
        pairSumHits12[b] - pairSumHits12[a] ||
        a - b
    );
    const rankedPairBo = Array.from({ length: numPairs }, (_, idxP) => idxP).sort(
      (a, b) =>
        pairBoStreaks[b] - pairBoStreaks[a] ||
        pairBoHits12[b] - pairBoHits12[a] ||
        a - b
    );
    const rankedPairDir = Array.from({ length: numPairs }, (_, idxP) => idxP).sort(
      (a, b) =>
        pairDirStreaks[b] - pairDirStreaks[a] ||
        pairDirHits[b] - pairDirHits[a] ||
        pairBoHits12[b] - pairBoHits12[a] ||
        a - b
    );

    for (const idxP of rankedPairSum.slice(0, 2)) {
      const pa = pairList[idxP][0];
      const pb = pairList[idxP][1];
      const predSm = ((latestFlat.charCodeAt(pa) - 48) + (latestFlat.charCodeAt(pb) - 48)) % 10;
      const stV = pairSumStreaks[idxP];
      activeBridges.push({
        bridge_type: "Cầu Tổng 2 Vị Trí",
        position_label: `${posLabels[pa]} + ${posLabels[pb]}`,
        predicted_value: `Tổng ${predSm}`,
        recent_hits: pairSumHits12[idxP],
        recent_window: win12Len,
        streak_days: stV,
        hit_rate: pairSumHits12[idxP] / Math.max(1, win12Len),
      });
      const wB = 0.22 + 0.05 * Math.min(4, stV);
      for (let i = 0; i < 100; i++) {
        if (NUM_SUM[i] === predSm) {
          bridgeScores[i] += wB;
          addTag(i, `CầuTổng ${predSm}`);
        }
      }
    }

    for (const idxP of rankedPairBo.slice(0, 2)) {
      const pa = pairList[idxP][0];
      const pb = pairList[idxP][1];
      const da = latestFlat.charCodeAt(pa) - 48;
      const db = latestFlat.charCodeAt(pb) - 48;
      const predBk = NUM_BO[da * 10 + db];
      const predBoStr = BO_KEYS[predBk];
      const stV = pairBoStreaks[idxP];
      activeBridges.push({
        bridge_type: "Cầu Bộ Đề 2 Vị Trí",
        position_label: `${posLabels[pa]} × ${posLabels[pb]}`,
        predicted_value: `Bộ ${predBoStr}`,
        recent_hits: pairBoHits12[idxP],
        recent_window: win12Len,
        streak_days: stV,
        hit_rate: pairBoHits12[idxP] / Math.max(1, win12Len),
      });
      const wB = 0.26 + 0.05 * Math.min(4, stV);
      for (let i = 0; i < 100; i++) {
        if (NUM_BO[i] === predBk) {
          bridgeScores[i] += wB;
          addTag(i, `CầuBộ ${predBoStr}`);
        }
      }
    }

    for (const idxP of rankedPairDir.slice(0, 2)) {
      if (pairDirHits[idxP] <= 0 && pairBoHits12[idxP] <= 1) continue;
      const pa = pairList[idxP][0];
      const pb = pairList[idxP][1];
      const da = latestFlat.charCodeAt(pa) - 48;
      const db = latestFlat.charCodeAt(pb) - 48;
      const ab = da * 10 + db;
      const ba = db * 10 + da;
      const abStr = String(ab).padStart(2, "0");
      const baStr = String(ba).padStart(2, "0");
      const pairLbl = ab === ba ? abStr : `${abStr} - ${baStr}`;
      activeBridges.push({
        bridge_type: "Cầu Ghép Song Thủ Đề",
        position_label: `${posLabels[pa]} ghép ${posLabels[pb]}`,
        predicted_value: pairLbl,
        recent_hits: pairDirHits[idxP],
        recent_window: Math.max(1, bridgeWindow),
        streak_days: pairDirStreaks[idxP],
        hit_rate: pairDirHits[idxP] / Math.max(1, bridgeWindow),
      });
      bridgeScores[ab] += 0.4;
      addTag(ab, `Ghép ${pairLbl}`);
      if (ba !== ab) {
        bridgeScores[ba] += 0.36;
        addTag(ba, `Ghép ${pairLbl}`);
      }
    }

    if (latestFlat.length >= 20) {
      let foundSand = false;
      const sandSegs = [
        [0, 5, "G.ĐB"],
        [5, 10, "G1"],
        [10, 15, "G2.1"],
        [15, 20, "G2.2"],
      ];
      for (const [ss, se, segLbl] of sandSegs) {
        if (foundSand) break;
        const seg = latestFlat.slice(ss, se);
        for (let pos = 0; pos < 2; pos++) {
          if (seg[pos] === seg[pos + 3]) {
            const ka = seg.charCodeAt(pos + 1) - 48;
            const kb = seg.charCodeAt(pos + 2) - 48;
            const kab = ka * 10 + kb;
            const kba = kb * 10 + ka;
            const kabStr = String(kab).padStart(2, "0");
            const kbaStr = String(kba).padStart(2, "0");
            const klbl = kab === kba ? kabStr : `${kabStr} - ${kbaStr}`;
            activeBridges.push({
              bridge_type: "Cầu Kẹp Giải 5 Số",
              position_label: `${segLbl}[${seg}] kẹp ${seg[pos]}..${seg[pos + 3]}`,
              predicted_value: `${klbl} (Bộ ${BO_KEYS[NUM_BO[kab]]})`,
              recent_hits: Math.max(1, Math.floor(win12Len / 4)),
              recent_window: win12Len,
              streak_days: 1,
              hit_rate: 0.28,
            });
            bridgeScores[kab] += 0.28;
            addTag(kab, `Kẹp ${segLbl}`);
            if (kba !== kab) {
              bridgeScores[kba] += 0.24;
              addTag(kba, `Kẹp ${segLbl}`);
            }
            foundSand = true;
            break;
          }
        }
      }
    }

    const curG7Raw = (draws[n - 1].prizes && draws[n - 1].prizes.prize7) || [];
    const curG7Bos = new Set();
    const curG7Strs = [];
    for (const s7 of curG7Raw) {
      const s7p = String(s7).padStart(2, "0").slice(-2);
      curG7Strs.push(s7p);
      const v7 = (s7p.charCodeAt(0) - 48) * 10 + (s7p.charCodeAt(1) - 48);
      curG7Bos.add(NUM_BO[v7]);
    }
    const curDd = (spFullLast.charCodeAt(0) - 48) * 10 + (spFullLast.charCodeAt(1) - 48);
    const liftG7Bo = Math.max(0.88, Math.min(1.22, (obsG7Bo + 12.0) / (expG7Bo + 12.0)));
    if (curG7Strs.length > 0) {
      const g7BoNames = Array.from(curG7Bos)
        .map((bi) => BO_KEYS[bi])
        .sort()
        .join(",");
      const span365 = Math.max(1.0, n - s365Start);
      const curDdStr = String(curDd).padStart(2, "0");
      activeBridges.push({
        bridge_type: "Tín Hiệu G7 & Đề Đầu → Đề",
        position_label: `G7[${curG7Strs.join(",")}] • ĐềĐầu[${curDdStr}]`,
        predicted_value: `Bộ ${g7BoNames} / Bộ ${BO_KEYS[NUM_BO[curDd]]}`,
        recent_hits: Math.trunc(obsG7Bo * (win12Len / span365) + 0.5),
        recent_window: win12Len,
        streak_days: liftG7Bo >= 1.0 ? 1 : 0,
        hit_rate: Math.min(0.95, obsG7Bo / span365),
      });
      if (liftG7Bo >= 1.02) {
        for (let i = 0; i < 100; i++) {
          if (curG7Bos.has(NUM_BO[i])) {
            addTag(i, `BộG7 ${BO_KEYS[NUM_BO[i]]}`);
          }
        }
      }
    }

    let sumBs = 0.0;
    for (let i = 0; i < 100; i++) sumBs += bridgeScores[i];
    const meanBs = sumBs * 0.01;
    const cauRaw = new Array(100);
    for (let i = 0; i < 100; i++) {
      cauRaw[i] = Math.exp(Math.max(-0.65, Math.min(1.05, 0.4 * (bridgeScores[i] - meanBs))));
    }
    const cauProbs = normProb100(cauRaw);
    return { activeBridges, bridgeTags, cauProbs };
  }

  function sliceModernDrawsLocal(draws) {
    if (!Array.isArray(draws) || draws.length <= 1500) return draws;
    const latestDt = String(draws[draws.length - 1]?.date || "");
    const yr = parseInt(latestDt.slice(0, 4), 10);
    if (!Number.isFinite(yr)) return draws;
    const cutoffIso = `${yr - 4}-01-01`;
    if (String(draws[0]?.date || "") >= cutoffIso) return draws;
    let lo = 0;
    let hi = draws.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (String(draws[mid]?.date || "") < cutoffIso) lo = mid + 1;
      else hi = mid;
    }
    return draws.length - lo >= 365 ? draws.slice(lo) : draws.slice(-1500);
  }

  function computeSpecialDeepRaw(draws, targetDateIso, specialCombiner = "hedge_borda_v5") {
    draws = sliceModernDrawsLocal(draws);
    const spComb = SPECIAL_COMBINER_METHODS[specialCombiner]
      ? specialCombiner
      : "hedge_borda_v5";
    const combMeta = SPECIAL_COMBINER_METHODS[spComb];
    const Eng =
      root.XSMBEngine ||
      (typeof require === "function"
        ? (() => {
            try {
              return require("./probability_engine.js");
            } catch (_e) {
              return require("./engine.js");
            }
          })()
        : null);
    const n = draws.length;
    const latestDate = n > 0 ? draws[n - 1].date : null;
    const tDate =
      targetDateIso ||
      (latestDate
        ? Eng.determineTargetDrawDate(latestDate)
        : Eng.localTodayIso());
    const tWd = Eng.isoToPyWeekday(tDate);
    const tDayName = Eng.WEEKDAY_NAMES_VN[tWd];
    const tStation = Eng.XSMB_STATIONS_BY_WEEKDAY[tWd];

    if (n < 5) return null;

    const prefixHashes = Eng.computePrefixHashes ? Eng.computePrefixHashes(draws) : null;
    const pHashN = prefixHashes ? prefixHashes[n] : n;
    const spCk = `${n}|${pHashN}|${tDate}|${spComb}`;
    if (SPECIAL_RAW_CACHE.has(spCk)) {
      return SPECIAL_RAW_CACHE.get(spCk);
    }

    const core = compute15SpecialModelsCore(draws, n, tStation, pHashN);
    const priorW = combMeta.weights;
    let effWeights;
    if (combMeta.adaptive_hedge) {
      effWeights = computeSpecialPreqWeights(draws, n, priorW, prefixHashes, 30);
    } else {
      let sw0 = 0.0;
      for (const k of SPECIAL_MODEL_KEYS) sw0 += priorW[k];
      sw0 = sw0 || 1.0;
      effWeights = {};
      for (const k of SPECIAL_MODEL_KEYS) effWeights[k] = priorW[k] / sw0;
    }

    const deepProbs = combine15SpecialModels(
      core.subVecs,
      effWeights,
      combMeta.z_ratio !== undefined ? combMeta.z_ratio : 0.62,
      combMeta.damping !== undefined ? combMeta.damping : 0.24
    );

    const br = extractActiveDeBridges(
      draws,
      n,
      core.g7Meta[0],
      core.g7Meta[1],
      core.g7Meta[2]
    );

    const cauBlend = Array.from(
      { length: 100 },
      (_, i) => 0.6 * core.subVecs.cau_de_hieu_chuan[i] + 0.4 * br.cauProbs[i]
    );

    const spOut = {
      targetDate: tDate,
      targetDayName: tDayName,
      targetStation: tStation,
      latestDate: latestDate || "N/A",
      latestSpecialFull: core.spFullLast,
      latestSpecialLast2: core.spLast2Last,
      deepProbs,
      subVecs: core.subVecs,
      probM3: cauBlend,
      bridgeTags: br.bridgeTags,
      chamGan: core.chamGan,
      tongGan: core.tongGan,
      boGanMap: Object.fromEntries(BO_KEYS.map((k, idx) => [k, core.boGan[idx]])),
      numSpGan: core.numGan,
      activeBridges: br.activeBridges,
      eliminateSummary: core.elimSummaryTxt,
      specialCombiner: spComb,
      specialCombinerTitle: combMeta.short,
      modelWeights: { ...effWeights },
    };
    if (SPECIAL_RAW_CACHE.size > 256) SPECIAL_RAW_CACHE.clear();
    SPECIAL_RAW_CACHE.set(spCk, spOut);
    return spOut;
  }

  function buildUnifiedSpecialReport(
    draws,
    specialRes,
    specialCombiner = "hedge_borda_v5"
  ) {
    const raw = computeSpecialDeepRaw(
      draws,
      specialRes.target_date,
      specialCombiner
    );
    if (!raw) return null;
    const probs100 = new Array(100).fill(0.01);
    const ranked = specialRes.predictions.map((p) => {
      const idx = parseInt(p.number, 10);
      probs100[idx] = p.probability;
      const modelsMap = {};
      for (const mk of SPECIAL_MODEL_KEYS) {
        modelsMap[mk] = raw.subVecs[mk][idx];
      }
      const tags = raw.bridgeTags[idx] ? raw.bridgeTags[idx].slice() : [];
      return {
        number: p.number,
        rank: p.rank,
        probability: p.probability,
        lift: p.lift_ratio,
        models: modelsMap,
        bo: getBoDeKey(p.number),
        tong: (Math.floor(idx / 10) + (idx % 10)) % 10,
        cau_prob: raw.probM3[idx],
        bridge_count: tags.length,
        bridge_tags: tags,
        gan_db: raw.numSpGan[idx],
      };
    });

    const topCham = Array.from({ length: 10 }, (_, d) => {
      const ch = String(d);
      let s = 0;
      for (let i = 0; i < 100; i++) if (ALL_2D[i].includes(ch)) s += probs100[i];
      return { digit: d, prob: s, gan: raw.chamGan[d] };
    }).sort((a, b) => b.prob - a.prob);

    const topTong = Array.from({ length: 10 }, (_, u) => {
      let s = 0;
      for (let i = 0; i < 100; i++)
        if ((Math.floor(i / 10) + (i % 10)) % 10 === u) s += probs100[i];
      return { tong: u, prob: s, gan: raw.tongGan[u] };
    }).sort((a, b) => b.prob - a.prob);

    const topBo = BO_KEYS.map((bk) => {
      const mem = BO_DE_15_GROUPS[bk];
      const s = mem.reduce((acc, m) => acc + probs100[parseInt(m, 10)], 0);
      return { bo: bk, members: mem, prob: s, gan: raw.boGanMap[bk] || 0 };
    }).sort(
      (a, b) => b.prob / (b.members.length / 100) - a.prob / (a.members.length / 100)
    );

    let kepSum = 0;
    for (const s of KEP_SET) kepSum += probs100[parseInt(s, 10)];

    const top4Ch = new Set(topCham.slice(0, 4).map((x) => String(x.digit)));
    const top5Tg = new Set(topTong.slice(0, 5).map((x) => x.tong));
    const top8Bo = new Set(topBo.slice(0, 8).map((x) => x.bo));
    const khungCands = ranked
      .filter(
        (x) =>
          (top4Ch.has(x.number[0]) || top4Ch.has(x.number[1])) &&
          top5Tg.has(x.tong)
      )
      .map((x) => x.number);
    for (const x of ranked) {
      if (khungCands.length >= 20) break;
      if (!khungCands.includes(x.number)) khungCands.push(x.number);
    }

    const gtCands = ranked
      .filter(
        (x) =>
          (top4Ch.has(x.number[0]) || top4Ch.has(x.number[1])) &&
          top5Tg.has(x.tong) &&
          top8Bo.has(x.bo)
      )
      .map((x) => x.number)
      .slice(0, 18);
    for (const x of ranked) {
      if (gtCands.length >= 18) break;
      if (!gtCands.includes(x.number)) gtCands.push(x.number);
    }
    const gtProbSum = gtCands.reduce((acc, s) => acc + probs100[parseInt(s, 10)], 0);

    return {
      target_date: raw.targetDate,
      target_day_name: raw.targetDayName,
      target_station: raw.targetStation,
      latest_data_date: raw.latestDate,
      latest_special_full: raw.latestSpecialFull,
      latest_special_last2: raw.latestSpecialLast2,
      total_draws: draws.length,
      bach_thu: ranked[0],
      song_thu: ranked.slice(0, 2),
      tu_thu: ranked.slice(0, 4),
      bat_thu: ranked.slice(0, 8).map((x) => x.number),
      dan_10: ranked.slice(0, 10).map((x) => x.number),
      dan_16: ranked.slice(0, 16).map((x) => x.number),
      dan_20: ranked.slice(0, 20).map((x) => x.number),
      dan_28: ranked.slice(0, 28).map((x) => x.number),
      dan_36: ranked.slice(0, 36).map((x) => x.number),
      dan_50: ranked.slice(0, 50).map((x) => x.number),
      dan_64: ranked.slice(0, 64).map((x) => x.number),
      loai_36: ranked
        .slice(64)
        .map((x) => x.number)
        .sort(),
      dan_10_prob_sum: ranked.slice(0, 10).reduce((a, b) => a + b.probability, 0),
      dan_16_prob_sum: ranked.slice(0, 16).reduce((a, b) => a + b.probability, 0),
      dan_20_prob_sum: ranked.slice(0, 20).reduce((a, b) => a + b.probability, 0),
      dan_36_prob_sum: ranked.slice(0, 36).reduce((a, b) => a + b.probability, 0),
      dan_64_prob_sum: ranked.slice(0, 64).reduce((a, b) => a + b.probability, 0),
      dan_khung_3n: khungCands.slice(0, 20),
      dan_giao_thoa: gtCands,
      dan_giao_thoa_prob_sum: gtProbSum,
      eliminate_summary: raw.eliminateSummary,
      top_cham: topCham,
      top_tong: topTong,
      top_bo: topBo,
      kep_prob_sum: kepSum,
      active_bridges: raw.activeBridges,
      ranked_100: ranked,
      special_combiner: raw.specialCombiner,
      special_combiner_title: raw.specialCombinerTitle,
      model_weights: raw.modelWeights,
    };
  }

  // =========================================================================
  // XIÊN 2, XIÊN 3, XIÊN 4 & XIÊN QUÂY OPTIMIZER
  // =========================================================================
  class CoOccurrenceCache {
    constructor(draws, lotoRes) {
      draws = sliceModernDrawsLocal(draws);
      this.draws = draws;
      this.n = draws.length;
      this.probByIdx = new Float64Array(100).fill(0.2377);
      for (const p of lotoRes.predictions) {
        this.probByIdx[parseInt(p.number, 10)] = p.probability;
      }

      this.drawSets = [];
      this.appearCounts = new Int32Array(100);
      this.coMatrix = Array.from({ length: 100 }, () => new Int32Array(100));
      this.coMatrix30 = Array.from({ length: 100 }, () => new Int32Array(100));
      const w30 = Math.max(0, this.n - 30);

      for (let t = 0; t < this.n; t++) {
        const idxs = draws[t].unique_last2.map((s) => parseInt(s, 10));
        this.drawSets.push(new Set(idxs));
        for (const a of idxs) this.appearCounts[a] += 1;
        const is30 = t >= w30;
        for (let u = 0; u < idxs.length; u++) {
          const ia = idxs[u];
          for (let v = u + 1; v < idxs.length; v++) {
            const ib = idxs[v];
            this.coMatrix[ia][ib] += 1;
            this.coMatrix[ib][ia] += 1;
            if (is30) {
              this.coMatrix30[ia][ib] += 1;
              this.coMatrix30[ib][ia] += 1;
            }
          }
        }
      }

      this.rho = Array.from({ length: 100 }, () => new Float64Array(100).fill(1.0));
      const tau = 24.0;
      const nF = Math.max(1.0, this.n);
      const len30F = Math.max(1.0, this.n - w30);
      for (let i = 0; i < 100; i++) {
        const piE = (this.appearCounts[i] + 15.0 * P0_SINGLE_LOTO) / (nF + 15.0);
        for (let j = i + 1; j < 100; j++) {
          const pjE = (this.appearCounts[j] + 15.0 * P0_SINGLE_LOTO) / (nF + 15.0);
          const expIj = nF * piE * pjE * MULTINOMIAL_ADJ_2;
          const priorIj = tau * piE * pjE * MULTINOMIAL_ADJ_2;
          const rhoLong =
            (this.coMatrix[i][j] + priorIj) / Math.max(1e-6, expIj + priorIj);

          const exp30 = len30F * piE * pjE * MULTINOMIAL_ADJ_2;
          const prior30 = 12.0 * piE * pjE * MULTINOMIAL_ADJ_2;
          const rho30 =
            (this.coMatrix30[i][j] + prior30) / Math.max(1e-6, exp30 + prior30);

          const rv = Math.max(0.78, Math.min(1.35, 0.65 * rhoLong + 0.35 * rho30));
          this.rho[i][j] = rv;
          this.rho[j][i] = rv;
        }
      }
    }

    pairJoint(i, j) {
      const pi = this.probByIdx[i];
      const pj = this.probByIdx[j];
      const syn = this.rho[i][j];
      const p2 = pi * pj * MULTINOMIAL_ADJ_2 * Math.pow(syn, 0.65);
      return [Math.min(Math.min(pi, pj) * 0.92, Math.max(1e-6, p2)), syn];
    }

    tripleJoint(i, j, k) {
      const pi = this.probByIdx[i];
      const pj = this.probByIdx[j];
      const pk = this.probByIdx[k];
      const syn = Math.pow(this.rho[i][j] * this.rho[i][k] * this.rho[j][k], 1 / 3);
      const p3 = pi * pj * pk * MULTINOMIAL_ADJ_3 * Math.pow(syn, 0.85);
      return [Math.min(Math.min(pi, pj, pk) * 0.8, Math.max(1e-6, p3)), syn];
    }

    quadJoint(i, j, k, m) {
      const pi = this.probByIdx[i];
      const pj = this.probByIdx[j];
      const pk = this.probByIdx[k];
      const pm = this.probByIdx[m];
      const prod =
        this.rho[i][j] *
        this.rho[i][k] *
        this.rho[i][m] *
        this.rho[j][k] *
        this.rho[j][m] *
        this.rho[k][m];
      const syn = Math.pow(prod, 1 / 6);
      const p4 = pi * pj * pk * pm * MULTINOMIAL_ADJ_4 * syn;
      return [Math.min(Math.min(pi, pj, pk, pm) * 0.7, Math.max(1e-7, p4)), syn];
    }

    countHistory(idxs) {
      const kLen = idxs.length;
      const w30 = Math.max(0, this.n - 30);
      let allHits = 0;
      let rec30 = 0;
      let ge2 = 0;
      let ge3 = 0;
      for (let t = 0; t < this.n; t++) {
        const ds = this.drawSets[t];
        let c = 0;
        for (const x of idxs) if (ds.has(x)) c += 1;
        if (c === kLen) {
          allHits += 1;
          if (t >= w30) rec30 += 1;
        }
        if (c >= 2) ge2 += 1;
        if (c >= 3) ge3 += 1;
      }
      return { allHits, rec30, ge2, ge3 };
    }
  }

  function combinationsOf(arr, k) {
    const out = [];
    function rec(start, curr) {
      if (curr.length === k) {
        out.push(curr.slice());
        return;
      }
      for (let i = start; i <= arr.length - (k - curr.length); i++) {
        curr.push(arr[i]);
        rec(i + 1, curr);
        curr.pop();
      }
    }
    rec(0, []);
    return out;
  }

  function evaluateXienQuayTuple(cache, idxs) {
    const k = idxs.length;
    const nums = idxs.map((x) => ALL_2D[x]);
    const sub2 = combinationsOf(idxs, 2).map(
      ([a, b]) => `${ALL_2D[a]}-${ALL_2D[b]}`
    );
    const sub3 = combinationsOf(idxs, 3).map(
      ([a, b, c]) => `${ALL_2D[a]}-${ALL_2D[b]}-${ALL_2D[c]}`
    );
    const sub4 = k === 4 ? [nums.join("-")] : [];
    const hist = cache.countHistory(idxs);

    if (k === 3) {
      const [pAb] = cache.pairJoint(idxs[0], idxs[1]);
      const [pAc] = cache.pairJoint(idxs[0], idxs[2]);
      const [pBc] = cache.pairJoint(idxs[1], idxs[2]);
      const [pAbc, syn3] = cache.tripleJoint(idxs[0], idxs[1], idxs[2]);
      const sumP2 = pAb + pAc + pBc;
      const pEx3 = Math.min(pAbc, sumP2 / 3.0);
      const pEx2 = Math.max(0.0, sumP2 - 3.0 * pEx3);
      const pWin = Math.min(0.99, pEx2 + pEx3);
      return {
        quay_size: 3,
        numbers: nums,
        rank: 0,
        total_sub_bets: 4,
        win_any_prob: pWin,
        baseline_win_any_prob: P0_XIEN_QUAY_3_ANY,
        lift_ratio: pWin / P0_XIEN_QUAY_3_ANY,
        prob_hit_2: pEx2,
        prob_hit_3: pEx3,
        prob_hit_4: 0.0,
        expected_winning_bets: sumP2 + pEx3,
        days_hit_ge2_2026: hist.ge2,
        days_hit_ge3_2026: hist.allHits,
        days_hit_all_2026: hist.allHits,
        sub_xien2: sub2,
        sub_xien3: sub3,
        sub_xien4: [],
        synergy_factor: syn3,
      };
    }

    let sumP2 = 0;
    for (const [a, b] of combinationsOf(idxs, 2)) sumP2 += cache.pairJoint(a, b)[0];
    let sumP3 = 0;
    for (const [a, b, c] of combinationsOf(idxs, 3))
      sumP3 += cache.tripleJoint(a, b, c)[0];
    const [p4All, syn4] = cache.quadJoint(...idxs);
    const pEx4 = Math.min(p4All, sumP3 / 4.0);
    const pEx3 = Math.max(0.0, sumP3 - 4.0 * pEx4);
    const pEx2 = Math.max(0.0, sumP2 - 3.0 * pEx3 - 6.0 * pEx4);
    const pWin = Math.min(0.99, pEx2 + pEx3 + pEx4);

    return {
      quay_size: 4,
      numbers: nums,
      rank: 0,
      total_sub_bets: 11,
      win_any_prob: pWin,
      baseline_win_any_prob: P0_XIEN_QUAY_4_ANY,
      lift_ratio: pWin / P0_XIEN_QUAY_4_ANY,
      prob_hit_2: pEx2,
      prob_hit_3: pEx3,
      prob_hit_4: pEx4,
      expected_winning_bets: sumP2 + sumP3 + pEx4,
      days_hit_ge2_2026: hist.ge2,
      days_hit_ge3_2026: hist.ge3,
      days_hit_all_2026: hist.allHits,
      sub_xien2: sub2,
      sub_xien3: sub3,
      sub_xien4: sub4,
      synergy_factor: syn4,
    };
  }

  function selectDiversified(cands, maxItems, maxPerNum = 3) {
    const sel = [];
    const usage = {};
    for (const c of cands) {
      if (sel.length >= maxItems) break;
      if (
        sel.length > 0 &&
        c.numbers.some((n) => (usage[n] || 0) >= maxPerNum)
      )
        continue;
      sel.push(c);
      for (const n of c.numbers) usage[n] = (usage[n] || 0) + 1;
    }
    if (sel.length < maxItems) {
      const seen = new Set(sel.map((c) => c.numbers.join("-")));
      for (const c of cands) {
        if (sel.length >= maxItems) break;
        const k = c.numbers.join("-");
        if (!seen.has(k)) {
          sel.push(c);
          seen.add(k);
        }
      }
    }
    sel.forEach((c, idx) => (c.rank = idx + 1));
    return sel;
  }

  function generateXienPortfolio(draws, lotoRes) {
    const Eng =
      root.XSMBEngine ||
      (typeof require === "function"
        ? (() => {
            try {
              return require("./probability_engine.js");
            } catch (_e) {
              return require("./engine.js");
            }
          })()
        : null);
    const pHash = Eng.computePrefixHashes ? Eng.computePrefixHashes(draws)[draws.length] : draws.length;
    const topSig = lotoRes.predictions
      .slice(0, 12)
      .map((p) => `${p.number}:${p.probability.toFixed(6)}`)
      .join(",");
    const xpCk = `${draws.length}|${pHash}|${lotoRes.target_date}|${topSig}`;
    if (XIEN_PORTFOLIO_CACHE.has(xpCk)) {
      return XIEN_PORTFOLIO_CACHE.get(xpCk);
    }
    const cache = new CoOccurrenceCache(draws, lotoRes);
    const pool26 = lotoRes.predictions.slice(0, 26).map((p) => parseInt(p.number, 10));
    const pool20 = pool26.slice(0, 20);
    const pool16 = pool26.slice(0, 16);

    const rawX2 = combinationsOf(pool26, 2).map(([a, b]) => {
      const [pj, syn] = cache.pairJoint(a, b);
      const h = cache.countHistory([a, b]);
      return {
        xien_type: "xien2",
        numbers: [ALL_2D[a], ALL_2D[b]],
        rank: 0,
        joint_probability: pj,
        baseline_probability: P0_XIEN_2,
        lift_ratio: pj / P0_XIEN_2,
        synergy_factor: syn,
        co_hits_2026: h.allHits,
        recent_30_co_hits: h.rec30,
        note: `Cùng nổ ${h.allHits} kỳ năm 2026 (${h.rec30} lần/30 kỳ); cộng hưởng ${syn.toFixed(2)}x`,
      };
    });
    rawX2.sort((a, b) => b.joint_probability - a.joint_probability);

    const tripScored = combinationsOf(pool20, 3)
      .map((tr) => {
        const [pj, syn] = cache.tripleJoint(...tr);
        return { pj, tr, syn };
      })
      .sort((a, b) => b.pj - a.pj);

    const rawX3 = tripScored.slice(0, 120).map(({ pj, tr, syn }) => {
      const h = cache.countHistory(tr);
      return {
        xien_type: "xien3",
        numbers: tr.map((x) => ALL_2D[x]),
        rank: 0,
        joint_probability: pj,
        baseline_probability: P0_XIEN_3,
        lift_ratio: pj / P0_XIEN_3,
        synergy_factor: syn,
        co_hits_2026: h.allHits,
        recent_30_co_hits: h.rec30,
        note: `Cùng nổ 3 số: ${h.allHits} kỳ; ≥2/3 số: ${h.ge2} kỳ năm 2026`,
      };
    });

    const rawXq3 = tripScored
      .slice(0, 120)
      .map(({ tr }) => evaluateXienQuayTuple(cache, tr))
      .sort(
        (a, b) =>
          b.win_any_prob +
          0.08 * b.expected_winning_bets -
          (a.win_any_prob + 0.08 * a.expected_winning_bets)
      );

    const quadScored = combinationsOf(pool16, 4)
      .map((qd) => {
        const [pj, syn] = cache.quadJoint(...qd);
        return { pj, qd, syn };
      })
      .sort((a, b) => b.pj - a.pj);

    const rawX4 = quadScored.slice(0, 120).map(({ pj, qd, syn }) => {
      const h = cache.countHistory(qd);
      return {
        xien_type: "xien4",
        numbers: qd.map((x) => ALL_2D[x]),
        rank: 0,
        joint_probability: pj,
        baseline_probability: P0_XIEN_4,
        lift_ratio: pj / P0_XIEN_4,
        synergy_factor: syn,
        co_hits_2026: h.allHits,
        recent_30_co_hits: h.rec30,
        note: `Về ≥2/4 số: ${h.ge2} kỳ; ≥3/4 số: ${h.ge3} kỳ; đủ 4 số: ${h.allHits} kỳ`,
      };
    });

    const rawXq4 = quadScored
      .slice(0, 140)
      .map(({ qd }) => evaluateXienQuayTuple(cache, qd))
      .sort(
        (a, b) =>
          b.win_any_prob +
          0.06 * b.expected_winning_bets -
          (a.win_any_prob + 0.06 * a.expected_winning_bets)
      );

    const xpOut = {
      total_draws: draws.length,
      top_xien2: selectDiversified(rawX2, 12, 3),
      top_xien3: selectDiversified(rawX3, 10, 3),
      top_xien4: selectDiversified(rawX4, 8, 3),
      top_xien_quay3: selectDiversified(rawXq3, 6, 2),
      top_xien_quay4: selectDiversified(rawXq4, 6, 2),
    };
    if (XIEN_PORTFOLIO_CACHE.size > 64) XIEN_PORTFOLIO_CACHE.clear();
    XIEN_PORTFOLIO_CACHE.set(xpCk, xpOut);
    return xpOut;
  }

  function evaluateCustomXienNumbers(draws, lotoRes, rawInput) {
    const tokens = String(rawInput || "")
      .split(/[,;\-\s]+/)
      .map((s) => s.replace(/\D/g, ""))
      .filter(Boolean);
    const cleaned = [];
    for (const t of tokens) {
      const v = parseInt(t, 10) % 100;
      if (!cleaned.includes(v)) cleaned.push(v);
    }
    if (cleaned.length < 2 || cleaned.length > 4) {
      throw new Error("Vui lòng nhập từ 2 đến 4 bộ số khác nhau (00–99).");
    }

    const cache = new CoOccurrenceCache(draws, lotoRes);
    const nums = cleaned.map((x) => ALL_2D[x]);
    const hist = cache.countHistory(cleaned);
    if (cleaned.length === 2) {
      const [pj, syn] = cache.pairJoint(cleaned[0], cleaned[1]);
      return {
        size: 2,
        numbers: nums,
        xien_prob: pj,
        xien_baseline: P0_XIEN_2,
        xien_lift: pj / P0_XIEN_2,
        synergy: syn,
        co_all_2026: hist.allHits,
        co_30: hist.rec30,
        quay: null,
      };
    }
    const [pj, syn] =
      cleaned.length === 3
        ? cache.tripleJoint(...cleaned)
        : cache.quadJoint(...cleaned);
    const baseP = cleaned.length === 3 ? P0_XIEN_3 : P0_XIEN_4;
    return {
      size: cleaned.length,
      numbers: nums,
      xien_prob: pj,
      xien_baseline: baseP,
      xien_lift: pj / baseP,
      synergy: syn,
      co_all_2026: hist.allHits,
      quay: evaluateXienQuayTuple(cache, cleaned),
    };
  }

  const exported = {
    P0_XIEN_2,
    P0_XIEN_3,
    P0_XIEN_4,
    P0_XIEN_QUAY_3_ANY,
    P0_XIEN_QUAY_4_ANY,
    BO_DE_15_GROUPS,
    SPECIAL_DEEP_MODEL_META,
    SPECIAL_COMBINER_METHODS,
    stdZ100Vec,
    computeSpecialDeepRaw,
    buildUnifiedSpecialReport,
    generateXienPortfolio,
    evaluateCustomXienNumbers,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  root.XSMBSpecialXien = exported;
})(typeof window !== "undefined" ? window : globalThis);
