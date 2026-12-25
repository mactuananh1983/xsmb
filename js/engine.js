/**
 * XSMB Multi-Year Advanced 16-Model Statistical & Machine Learning Engine
 * + 6 Multi-Algorithm Meta-Combiners (Mobile JS — Android, iOS & Offline PWA)
 * Exact 1-to-1 mathematical parity with Python Desktop src/probability_engine.py
 */
(function (root) {
  "use strict";

  const START_DATE_2026 = "2026-01-01";
  const MIN_SUPPORTED_DATE = "2005-01-01";
  const TOTAL_PRIZES_PER_DRAW = 27;
  const THEORETICAL_LOTO_PROB = 1.0 - Math.pow(0.99, TOTAL_PRIZES_PER_DRAW);
  const THEORETICAL_SPECIAL_PROB = 0.01;
  const EPS = 1e-6;

  const PRIZE_SPECS = [
    ["special", "Giải Đặc Biệt", 1, 5],
    ["prize1", "Giải Nhất", 1, 5],
    ["prize2", "Giải Nhì", 2, 5],
    ["prize3", "Giải Ba", 6, 5],
    ["prize4", "Giải Tư", 4, 4],
    ["prize5", "Giải Năm", 6, 4],
    ["prize6", "Giải Sáu", 3, 3],
    ["prize7", "Giải Bảy", 4, 2],
  ];

  const ALL_NUMBERS_2D = Array.from({ length: 100 }, (_, i) =>
    String(i).padStart(2, "0")
  );

  const WEEKDAY_NAMES_VN = {
    0: "Thứ Hai",
    1: "Thứ Ba",
    2: "Thứ Tư",
    3: "Thứ Năm",
    4: "Thứ Sáu",
    5: "Thứ Bảy",
    6: "Chủ Nhật",
  };

  const XSMB_STATIONS_BY_WEEKDAY = {
    0: "Hà Nội",
    1: "Quảng Ninh",
    2: "Bắc Ninh",
    3: "Hà Nội",
    4: "Hải Phòng",
    5: "Nam Định",
    6: "Thái Bình",
  };

  const MODEL_METADATA = {
    bayesian: {
      name: "Bayesian Đa Khung Đa Năm",
      shortName: "Bayesian",
      short: "Bayesian",
      school: "Bayes & Điểm",
      color: "#38BDF8",
      desc: "Hậu nghiệm Beta-Binomial đa tầng kết hợp nền tảng nhiều năm với động lượng 180 kỳ, 45 kỳ và EWMA 12 kỳ.",
    },
    dirichlet: {
      name: "Dirichlet Polya Urn",
      shortName: "Dirichlet",
      short: "Dirichlet",
      school: "Bayes & Điểm",
      color: "#06B6D4",
      desc: "Mô hình bình Polya Dirichlet-Multinomial nắm bắt phân tán vượt mức và hiệu ứng lây lan cụm ngắn hạn.",
    },
    markov: {
      name: "Markov Chuyển Tiếp Đa Chiều",
      shortName: "Markov B1",
      short: "Markov B1",
      school: "Chuỗi Markov",
      color: "#A78BFA",
      desc: "Ma trận chuyển tiếp 100×100 trên toàn bộ lịch sử nhiều năm kết hợp kích hoạt từ Giải Đặc Biệt kỳ trước.",
    },
    vmm_markov2: {
      name: "Markov Biến Bậc (VLMM)",
      shortName: "VLMM B2",
      short: "VLMM B2",
      school: "Chuỗi Markov",
      color: "#8B5CF6",
      desc: "Mô hình Markov biến bậc bắt nhịp cầu cách nhật (1-0-1) và cầu bệt (1-1-1) trên toàn bộ lịch sử nhiều năm.",
    },
    hazard: {
      name: "Kaplan-Meier Hazard Đa Năm",
      shortName: "KM Hazard",
      short: "KM Hazard",
      school: "Sống Sót",
      color: "#34D399",
      desc: "Hàm nguy cơ sống sót phi tham số Kaplan-Meier trên hàng chục nghìn chu kỳ đa năm kết hợp điểm rơi chu kỳ.",
    },
    weibull: {
      name: "Sống Sót Weibull & Log-Logistic",
      shortName: "Weibull",
      short: "Weibull",
      school: "Sống Sót",
      color: "#10B981",
      desc: "Dung hợp hàm già hóa Weibull và đường cong cộng hưởng phi đơn điệu Log-Logistic đạt đỉnh tại đúng nhịp nổ.",
    },
    marginal: {
      name: "Phân Rã Đa Chiều 5 Tầng",
      shortName: "Đa Chiều",
      short: "Đa Chiều",
      school: "Thông Tin & Phổ",
      color: "#FBBF24",
      desc: "Phân rã xác suất biên 5 chiều: Đầu × Đuôi × Tổng × Hiệu tuyệt đối × Hệ Bộ Bóng số.",
    },
    station: {
      name: "Phân Tầng 6 Đài Mở Thưởng",
      shortName: "Đài Quay",
      short: "Đài Quay",
      school: "Chuỗi Markov",
      color: "#F472B6",
      desc: "Hậu nghiệm phân tầng riêng theo đúng lồng cầu của 6 Đài XSMB xuyên suốt nhiều năm và 12 kỳ đài gần nhất.",
    },
    poisson: {
      name: "Quá Trình Hawkes Đa Nháy",
      shortName: "Hawkes",
      short: "Hawkes",
      school: "Bayes & Điểm",
      color: "#FB923C",
      desc: "Quá trình điểm tự kích thích Hawkes hai nhịp suy giảm có hiệu chuẩn James-Stein cho hiện tượng nổ 2–3 nháy.",
    },
    spectral_dft: {
      name: "Phổ Fourier Kiểm Định Fisher-g",
      shortName: "Phổ Fourier",
      short: "Phổ Fourier",
      school: "Thông Tin & Phổ",
      color: "#E879F9",
      desc: "Biến đổi Fourier rời rạc (Periodogram) có ngưỡng kiểm định ý nghĩa Fisher-g loại nhiễu trước khi ngoại suy.",
    },
    zscore_chi2: {
      name: "Kiểm Định Z-Score & Hồi Quy O-U",
      shortName: "Z-Score/χ²",
      short: "Z-Score/χ²",
      school: "Thông Tin & Phổ",
      color: "#F87171",
      desc: "Độ lệch chuẩn hóa Pearson χ² đa cửa sổ (365, 60, 14, 5 kỳ) kết hợp lực kéo cân bằng Ornstein-Uhlenbeck.",
    },
    entropy_kl: {
      name: "Tương Hỗ PMI & Bù Trừ Entropy",
      shortName: "Entropy/PMI",
      short: "Entropy/PMI",
      school: "Thông Tin & Phổ",
      color: "#60A5FA",
      desc: "Thông tin tương hỗ PMI theo Tổng Giải ĐB kết hợp cơ chế bù trừ thiếu hụt Shannon Entropy 10 Đầu × 10 Đuôi.",
    },
    bridge_107: {
      name: "Cầu Vị Trí 107 Số & Pascal",
      shortName: "Cầu 107/Pascal",
      short: "Cầu 107/Pascal",
      school: "Cầu & Học Máy",
      color: "#FACC15",
      desc: "Quét nhân quả các cặp cầu vị trí ăn thông trên 107 chữ số của 27 giải, Tháp Pascal 9 tầng và cầu kẹp số.",
    },
    ising_mirror: {
      name: "Mạng Tương Tác Ising & Lộn/Bóng",
      shortName: "Ising/Lộn Bóng",
      short: "Ising/Lộn Bóng",
      school: "Cầu & Học Máy",
      color: "#2DD4BF",
      desc: "Mô hình mạng spin Ising bắt xác suất Lô lộn rơi (AB→BA), Bóng âm dương, cầu sát kép kẹp biên và tương tác cặp.",
    },
    knn_analog: {
      name: "Đối Sánh K-Kỳ Tương Đồng Đa Năm",
      shortName: "Đối Sánh k-NN",
      short: "Đối Sánh k-NN",
      school: "Cầu & Học Máy",
      color: "#C084FC",
      desc: "Tìm 40 kỳ quay trong lịch sử nhiều năm có cấu trúc giống kỳ hôm qua nhất (Jaccard + ĐB + Đài) để suy diễn kỳ kế tiếp.",
    },
    gradient_gbdt: {
      name: "Học Máy Gradient Boosting (GBDT)",
      shortName: "Gradient GBDT",
      short: "Gradient GBDT",
      school: "Cầu & Học Máy",
      color: "#4ADE80",
      desc: "Cây quyết định tăng cường Gradient huấn luyện nhân quả trực tuyến trên tương tác phi tuyến (Gan × Lộn × Tần suất × Nháy).",
    },
  };

  const MODEL_KEYS = Object.keys(MODEL_METADATA);

  const ENSEMBLE_METHODS = {
    meta_ridge_stacking: {
      name: "Siêu Học Máy Meta-Ridge & Đồng Thuận 5 Trường Phái (Tối ưu mới — Khuyên dùng)",
      short: "Meta-Ridge & Đồng Thuận",
      desc: "Chuẩn hóa phương sai Logit 16 mô hình & dung hợp 50% Hỗn hợp Chuẩn hóa + 50% Hậu nghiệm BMA Đa Nháy.",
    },
    super_stacking: {
      name: "Siêu Tổ Hợp Thích Nghi (Super-Learner Hedge Stacking)",
      short: "Siêu Tổ Hợp Stacking",
      desc: "Cập nhật trọng số theo kỹ năng trượt & dung hợp 50% Log-Odds + 30% Tuyến tính + 20% Borda Rank.",
    },
    log_pool: {
      name: "Tổ Hợp Nhân Log-Odds (Logarithmic Opinion Pool — Tối ưu KL)",
      short: "Log-Odds Pool",
      desc: "Trung bình nhân có trọng số trong không gian Logit chuẩn hóa phương sai, cực tiểu hóa phân kỳ KL.",
    },
    linear_pool: {
      name: "Tổ Hợp Hỗn Hợp Tuyến Tính (Linear Opinion Pool — LOP)",
      short: "Linear Mixture",
      desc: "Hỗn hợp lồi phân phối xác suất đã chuẩn hóa phương sai của 16 thuật toán.",
    },
    borda_rank: {
      name: "Tổ Hợp Thứ Hạng Borda & Đảo Hạng (Reciprocal Rank Fusion)",
      short: "Borda Rank Fusion",
      desc: "Bầu cử phi tham số dựa trên thứ hạng đồng thuận của 16 thuật toán, chống nhiễu cực trị.",
    },
    bayesian_bma: {
      name: "Trung Bình Mô Hình Hậu Nghiệm Bayes (Bayesian Model Averaging)",
      short: "Bayesian BMA",
      desc: "Cân trọng số theo xác suất hậu nghiệm P(Mô hình | Dữ liệu kiểm định gần nhất).",
    },
  };

  const DEFAULT_WEIGHTS = {
    loto27: {
      bayesian: 0.105,
      dirichlet: 0.02,
      markov: 0.004,
      vmm_markov2: 0.007,
      hazard: 0.15,
      weibull: 0.205,
      marginal: 0.005,
      station: 0.14,
      poisson: 0.006,
      spectral_dft: 0.003,
      zscore_chi2: 0.145,
      entropy_kl: 0.015,
      bridge_107: 0.035,
      ising_mirror: 0.01,
      knn_analog: 0.125,
      gradient_gbdt: 0.025,
    },
    special: {
      bayesian: 0.075,
      dirichlet: 0.045,
      markov: 0.075,
      vmm_markov2: 0.035,
      hazard: 0.12,
      weibull: 0.09,
      marginal: 0.095,
      station: 0.09,
      poisson: 0.025,
      spectral_dft: 0.02,
      zscore_chi2: 0.035,
      entropy_kl: 0.065,
      bridge_107: 0.065,
      ising_mirror: 0.06,
      knn_analog: 0.045,
      gradient_gbdt: 0.06,
    },
  };

  const CANDIDATE_DFT_PERIODS = [
    2.0, 2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 6.0, 7.0, 8.0, 9.0, 10.5, 12.0, 14.0,
    18.0, 24.0,
  ];

  const DENSE_54_POS = Array.from({ length: 54 }, (_, i) => i * 2);
  const STRATEGIC_BRIDGE_PAIRS = [];
  for (let a = 0; a < DENSE_54_POS.length; a++) {
    for (let b = a + 1; b < DENSE_54_POS.length; b++) {
      STRATEGIC_BRIDGE_PAIRS.push([DENSE_54_POS[a], DENSE_54_POS[b]]);
    }
  }

  const MIRROR_IDX = Array.from({ length: 100 }, (_, i) => (i % 10) * 10 + Math.floor(i / 10));
  const SHADOW_POS_IDX = Array.from(
    { length: 100 },
    (_, i) => ((Math.floor(i / 10) + 5) % 10) * 10 + ((i % 10 + 5) % 10)
  );
  const BO_INDEX_100 = Array.from({ length: 100 }, (_, i) => {
    const a = Math.floor(i / 10) % 5;
    const b = (i % 10) % 5;
    return Math.min(a, b) * 5 + Math.max(a, b);
  });

  function mathGamma(z) {
    const p = [
      0.99999999999980993,
      676.5203681218851,
      -1259.1392167224028,
      771.32342877765313,
      -176.61502916214059,
      12.507343278686905,
      -0.13857109526572012,
      9.9843695780195716e-6,
      1.5056327351493116e-7,
    ];
    const zm = z - 1.0;
    let x = p[0];
    for (let i = 1; i < p.length; i++) x += p[i] / (zm + i);
    const t = zm + 7.5;
    return Math.sqrt(2.0 * Math.PI) * Math.pow(t, zm + 0.5) * Math.exp(-t) * x;
  }

  function isoToPyWeekday(isoDateStr) {
    const parts = isoDateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return (dt.getUTCDay() + 6) % 7;
  }

  function addDaysIso(isoDateStr, days) {
    const parts = isoDateStr.split("-").map(Number);
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
  }

  function localTodayIso(nowDate) {
    const d = nowDate || new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function diffDaysIso(isoA, isoB) {
    const a = isoA.split("-").map(Number);
    const b = isoB.split("-").map(Number);
    return Math.round(
      (Date.UTC(a[0], a[1] - 1, a[2]) - Date.UTC(b[0], b[1] - 1, b[2])) /
        86400000
    );
  }

  const clampProb = (p) => Math.min(1.0 - EPS, Math.max(EPS, p));
  const logit = (p) => {
    const pc = clampProb(p);
    return Math.log(pc / (1.0 - pc));
  };
  const sigmoid = (x) =>
    x >= 0 ? 1.0 / (1.0 + Math.exp(-x)) : Math.exp(x) / (1.0 + Math.exp(x));

  function calibrateProbVector(rawProbs, targetSum, damping = 1.0) {
    const pBase = clampProb(targetSum / 100.0);
    const bLogit = logit(pBase);
    const logits =
      damping < 0.999
        ? rawProbs.map((p) => bLogit + damping * (logit(p) - bLogit))
        : rawProbs.map(logit);
    let lo = -12.0;
    let hi = 12.0;
    for (let iter = 0; iter < 22; iter++) {
      const mid = 0.5 * (lo + hi);
      let s = 0.0;
      for (let i = 0; i < 100; i++) s += sigmoid(logits[i] + mid);
      if (s < targetSum) lo = mid;
      else hi = mid;
    }
    const shift = 0.5 * (lo + hi);
    return logits.map((l) => sigmoid(l + shift));
  }

  function sliceModernRegimeDraws(draws) {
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

  function determineTargetDrawDate(latestDrawDateStr, nowDate) {
    const todayStr = localTodayIso(nowDate);
    if (!latestDrawDateStr) return todayStr;
    if (latestDrawDateStr < todayStr) {
      return diffDaysIso(todayStr, latestDrawDateStr) === 1
        ? todayStr
        : addDaysIso(latestDrawDateStr, 1);
    }
    return addDaysIso(latestDrawDateStr, 1);
  }

  const COMPACT_CACHE = new Map();
  const RAW16_CACHE = new Map();
  const PREQ_STEP_CACHE = new Map();
  const DFT_TABLES_CACHE = new Map();

  function lruGet(map, key) {
    if (!map.has(key)) return undefined;
    const val = map.get(key);
    map.delete(key);
    map.set(key, val);
    return val;
  }

  function lruSet(map, key, val, maxSize) {
    if (map.has(key)) map.delete(key);
    map.set(key, val);
    while (map.size > maxSize) {
      const firstKey = map.keys().next().value;
      map.delete(firstKey);
    }
  }

  function computePrefixHashes(draws) {
    const n = draws.length;
    const hashes = new Int32Array(n + 1);
    let h = 2166136261 | 0;
    for (let i = 0; i < n; i++) {
      const d = draws[i];
      const sp = String(d.prizes?.special ?? d.special_last2 ?? "");
      const dt = String(d.date || "");
      for (let j = 0; j < dt.length; j++) {
        h ^= dt.charCodeAt(j);
        h = Math.imul(h, 16777619);
      }
      for (let j = 0; j < sp.length; j++) {
        h ^= sp.charCodeAt(j);
        h = Math.imul(h, 16777619);
      }
      hashes[i + 1] = h | 0;
    }
    return hashes;
  }

  function flatten107Fast(prizes) {
    if (!prizes) return "";
    if (typeof prizes._flat107 === "string") return prizes._flat107;
    let s = "";
    for (const [key, , count, width] of PRIZE_SPECS) {
      const val = prizes[key];
      if (val === undefined || val === null) return "";
      if (count === 1) {
        s += String(val).padStart(width, "0").slice(-width);
      } else {
        for (const it of val) {
          s += String(it).padStart(width, "0").slice(-width);
        }
      }
    }
    const res = s.length === 107 ? s : "";
    prizes._flat107 = res;
    return res;
  }

  function prepareCompactDraws(draws, mode, prefixHashes = null) {
    const n = draws.length;
    const pHashes = prefixHashes || computePrefixHashes(draws);
    const ck = `${mode}|${n}|${pHashes[n]}`;
    const hit = lruGet(COMPACT_CACHE, ck);
    if (hit) {
      return {
        activeTuples: hit.activeTuples,
        countTuples: hit.countTuples,
        spInts: hit.spInts,
        stations: hit.stations,
        activeFlags: hit.activeFlags,
        prefixHashes: pHashes,
      };
    }

    const activeTuples = [];
    const countTuples = [];
    const spInts = [];
    const stations = [];
    const activeFlags = [];
    const isSp = mode === "special";

    for (const d of draws) {
      const spI = parseInt(d.special_last2, 10);
      spInts.push(spI);
      stations.push(String(d.station));
      const flags = new Uint8Array(100);
      if (isSp) {
        activeTuples.push([spI]);
        countTuples.push([[spI, 1]]);
        flags[spI] = 1;
      } else {
        const cPairs = Object.entries(d.last2_counts).map(([k, v]) => [
          parseInt(k, 10),
          Number(v),
        ]);
        const actT = cPairs.map((p) => p[0]);
        activeTuples.push(actT);
        countTuples.push(cPairs);
        for (let u = 0; u < actT.length; u++) flags[actT[u]] = 1;
      }
      activeFlags.push(flags);
    }
    const stored = { activeTuples, countTuples, spInts, stations, activeFlags };
    lruSet(COMPACT_CACHE, ck, stored, 64);
    return { activeTuples, countTuples, spInts, stations, activeFlags, prefixHashes: pHashes };
  }

  function computeSixteenModelsRaw(
    draws,
    targetDateIso,
    mode = "loto27",
    precomputed = null
  ) {
    const nDraws = draws.length;
    const p0 =
      mode === "special" ? THEORETICAL_SPECIAL_PROB : THEORETICAL_LOTO_PROB;
    const mu0 = mode === "special" ? 0.01 : 0.27;

    if (nDraws === 0) {
      const uniform = new Array(100).fill(p0);
      const out = {};
      for (const k of MODEL_KEYS) out[k] = uniform.slice();
      return {
        modelsOut: out,
        p0,
        targetSum: p0 * 100.0,
        aux: {},
      };
    }

    let activeTuples, countTuples, spInts, stations, activeFlags, prefixHashN;
    if (precomputed) {
      activeTuples = precomputed.activeTuples.slice(0, nDraws);
      countTuples = precomputed.countTuples.slice(0, nDraws);
      spInts = precomputed.spInts.slice(0, nDraws);
      stations = precomputed.stations.slice(0, nDraws);
      activeFlags = precomputed.activeFlags
        ? precomputed.activeFlags.slice(0, nDraws)
        : activeTuples.map((arr) => {
            const f = new Uint8Array(100);
            for (const x of arr) f[x] = 1;
            return f;
          });
      prefixHashN = precomputed.prefixHashes
        ? precomputed.prefixHashes[nDraws]
        : computePrefixHashes(draws)[nDraws];
    } else {
      const pc = prepareCompactDraws(draws, mode);
      activeTuples = pc.activeTuples;
      countTuples = pc.countTuples;
      spInts = pc.spInts;
      stations = pc.stations;
      activeFlags = pc.activeFlags;
      prefixHashN = pc.prefixHashes[nDraws];
    }

    const targetWd = isoToPyWeekday(targetDateIso);
    const rawCacheKey = `${mode}|${nDraws}|${prefixHashN}|${targetWd}`;
    const cachedRaw = lruGet(RAW16_CACHE, rawCacheKey);
    if (cachedRaw) return cachedRaw;

    const empiricalTargetSum =
      mode === "special"
        ? 1.0
        : activeTuples.reduce((acc, a) => acc + a.length, 0) / nDraws;
    const pEmp = clampProb(empiricalTargetSum / 100.0);
    const baseLogit = logit(pEmp);

    const targetStation = XSMB_STATIONS_BY_WEEKDAY[targetWd];

    const appearAll = new Int32Array(100);
    const hitsAll = new Int32Array(100);
    const appear365 = new Int32Array(100);
    const appear180 = new Int32Array(100);
    const appear120 = new Int32Array(100);
    const appear60 = new Int32Array(100);
    const appear45 = new Int32Array(100);
    const appear30 = new Int32Array(100);
    const appear21 = new Int32Array(100);
    const appear14 = new Int32Array(100);
    const appear10 = new Int32Array(100);
    const appear7 = new Int32Array(100);
    const appear5 = new Int32Array(100);

    const ewma12 = new Float64Array(100);
    let ewma12Denom = 0.0;

    const stationAppear = new Int32Array(100);
    const stationRec12Appear = new Int32Array(100);
    const stationIndices = [];
    for (let idx = 0; idx < nDraws; idx++) {
      if (stations[idx] === targetStation) stationIndices.push(idx);
    }
    const stationTotalDraws = stationIndices.length;
    const recentStationSet = new Set(stationIndices.slice(-12));

    const lastSeenIdx = new Int32Array(100).fill(-1);
    const completedGapsGlobal = [];
    const perNumGaps = Array.from({ length: 100 }, () => []);
    const appearDrawIndices = Array.from({ length: 100 }, () => []);
    const maxGanObs = new Int32Array(100);

    const w365S = Math.max(0, nDraws - 365);
    const w180S = Math.max(0, nDraws - 180);
    const w120S = Math.max(0, nDraws - 120);
    const w60S = Math.max(0, nDraws - 60);
    const w45S = Math.max(0, nDraws - 45);
    const w30S = Math.max(0, nDraws - 30);
    const w25S = Math.max(0, nDraws - 25);
    const w21S = Math.max(0, nDraws - 21);
    const w14S = Math.max(0, nDraws - 14);
    const w10S = Math.max(0, nDraws - 10);
    const w7S = Math.max(0, nDraws - 7);
    const w5S = Math.max(0, nDraws - 5);

    const dftLen = Math.min(72, nDraws);
    const dftStart = nDraws - dftLen;
    const recentBin = Array.from({ length: 100 }, () => new Int32Array(dftLen));

    for (let t = 0; t < nDraws; t++) {
      const cPairs = countTuples[t];
      const isSt = stations[t] === targetStation;
      const isRecSt = recentStationSet.has(t);
      const wDec = t >= w25S ? Math.pow(0.88, nDraws - 1 - t) : 0.0;
      ewma12Denom += wDec;
      const dftCol = t - dftStart;

      for (let pIdx = 0; pIdx < cPairs.length; pIdx++) {
        const idx = cPairs[pIdx][0];
        const kHits = cPairs[pIdx][1];
        appearAll[idx] += 1;
        hitsAll[idx] += kHits;
        appearDrawIndices[idx].push(t);
        if (t >= w365S) appear365[idx] += 1;
        if (t >= w180S) {
          appear180[idx] += 1;
          if (t >= w120S) appear120[idx] += 1;
          if (t >= w60S) appear60[idx] += 1;
          if (t >= w45S) appear45[idx] += 1;
          if (t >= w30S) {
            appear30[idx] += 1;
            if (t >= w21S) appear21[idx] += 1;
            if (t >= w14S) appear14[idx] += 1;
            if (t >= w10S) appear10[idx] += 1;
            if (t >= w7S) appear7[idx] += 1;
            if (t >= w5S) appear5[idx] += 1;
          }
        }
        if (isSt) {
          stationAppear[idx] += 1;
          if (isRecSt) stationRec12Appear[idx] += 1;
        }
        if (dftCol >= 0) recentBin[idx][dftCol] = 1;
        if (wDec > 0.0) ewma12[idx] += wDec;

        const prevT = lastSeenIdx[idx];
        const gap = prevT === -1 ? t : t - 1 - prevT;
        if (prevT !== -1) {
          completedGapsGlobal.push(gap);
          perNumGaps[idx].push(gap);
        }
        if (gap > maxGanObs[idx]) maxGanObs[idx] = gap;
        lastSeenIdx[idx] = t;
      }
    }

    const currentGan = new Int32Array(100);
    for (let i = 0; i < 100; i++) {
      const cg = lastSeenIdx[i] === -1 ? nDraws : nDraws - 1 - lastSeenIdx[i];
      currentGan[i] = cg;
      if (cg > maxGanObs[i]) maxGanObs[i] = cg;
    }

    const hawkesFast = new Float64Array(100);
    const hawkesBurst = new Float64Array(100);
    const decayH1 = mode === "loto27" ? Math.exp(-0.28) : Math.exp(-0.12);
    const decayH2 = mode === "loto27" ? Math.exp(-0.14) : Math.exp(-0.06);
    const hwStart = Math.max(0, nDraws - 45);
    for (let t = hwStart; t < nDraws; t++) {
      for (let i = 0; i < 100; i++) {
        hawkesFast[i] *= decayH1;
        hawkesBurst[i] *= decayH2;
      }
      for (const [idx, kHits] of countTuples[t]) {
        hawkesFast[idx] += kHits;
        if (kHits >= 2) hawkesBurst[idx] += kHits - 1;
      }
    }

    // 1. BAYESIAN MULTI-HORIZON MULTI-YEAR
    const mAll = mode === "loto27" ? 90.0 : 220.0;
    const m180 = mode === "loto27" ? 45.0 : 110.0;
    const m45 = mode === "loto27" ? 24.0 : 65.0;
    const mEw = mode === "loto27" ? 14.0 : 40.0;
    const len180 = Math.max(1, nDraws - w180S);
    const len45 = Math.max(1, nDraws - w45S);
    const rawBayesian = Array.from({ length: 100 }, (_, i) =>
      clampProb(
        0.34 * ((appearAll[i] + mAll * pEmp) / (nDraws + mAll)) +
          0.28 * ((appear180[i] + m180 * pEmp) / (len180 + m180)) +
          0.22 * ((appear45[i] + m45 * pEmp) / (len45 + m45)) +
          0.16 * ((ewma12[i] + mEw * pEmp) / (ewma12Denom + mEw))
      )
    );
    const probBayesian = calibrateProbVector(rawBayesian, empiricalTargetSum, 0.5);

    // 2. DIRICHLET-MULTINOMIAL POLYA URN
    const len120 = Math.max(1, nDraws - w120S);
    let sum120 = 0, sum21 = 0;
    for (let i = 0; i < 100; i++) {
      sum120 += appear120[i];
      sum21 += appear21[i];
    }
    const mean120 = sum120 / 100.0;
    let var120Acc = 0.0;
    for (let i = 0; i < 100; i++) var120Acc += Math.pow(appear120[i] - mean120, 2);
    const var120 = var120Acc / 99.0;
    const binomVar = len120 * pEmp * (1.0 - pEmp);
    const overdisp = Math.max(1.02, var120 / Math.max(1e-6, binomVar));
    const alphaTotal = Math.max(
      45.0,
      Math.min(420.0, (len120 - overdisp) / Math.max(0.02, overdisp - 1.0))
    );
    const alphaIPrior = alphaTotal / 100.0;
    const tot120Ev = Math.max(1.0, sum120);
    const tot21Ev = Math.max(1.0, sum21);
    const polyaBoost = mode === "loto27" ? 1.45 : 1.2;
    const rawDirichlet = Array.from({ length: 100 }, (_, i) =>
      clampProb(
        ((alphaIPrior + appear120[i] + polyaBoost * appear21[i]) /
          (alphaTotal + tot120Ev + polyaBoost * tot21Ev)) *
          empiricalTargetSum
      )
    );
    const probDirichlet = calibrateProbVector(rawDirichlet, empiricalTargetSum, 0.38);

    // 3. FULL MULTI-YEAR FIRST-ORDER MARKOV & SPECIAL-PRIZE TRIGGER
    const latestActive = activeTuples[nDraws - 1];
    const latestSp = spInts[nDraws - 1];
    const kappaAny = mode === "loto27" ? 24.0 : 70.0;
    const kappaSp = mode === "loto27" ? 12.0 : 42.0;
    const denomAct = Math.max(1, latestActive.length);

    const activeTransCounts = {};
    const activePrevCnt = {};
    for (const pj of latestActive) {
      const row = new Int32Array(100);
      let cntPj = 0;
      const occ = appearDrawIndices[pj];
      for (let oi = 0; oi < occ.length; oi++) {
        const tOcc = occ[oi];
        if (tOcc < nDraws - 1) {
          cntPj += 1;
          const nxt = activeTuples[tOcc + 1];
          for (let ni = 0; ni < nxt.length; ni++) row[nxt[ni]] += 1;
        }
      }
      activeTransCounts[pj] = row;
      activePrevCnt[pj] = cntPj;
    }

    const spNextCounts = new Int32Array(100);
    let spPrevCnt = 0;
    for (let tPrev = 0; tPrev < nDraws - 1; tPrev++) {
      if (spInts[tPrev] === latestSp) {
        spPrevCnt += 1;
        const nxt = activeTuples[tPrev + 1];
        for (let ni = 0; ni < nxt.length; ni++) spNextCounts[nxt[ni]] += 1;
      }
    }

    const rawMarkov = Array.from({ length: 100 }, (_, i) => {
      let accD = 0.0;
      for (const pj of latestActive) {
        const pC =
          (activeTransCounts[pj][i] + kappaAny * pEmp) /
          (activePrevCnt[pj] + kappaAny);
        accD += logit(pC) - baseLogit;
      }
      const pSpc = (spNextCounts[i] + kappaSp * pEmp) / (spPrevCnt + kappaSp);
      const spD = logit(pSpc) - baseLogit;
      return sigmoid(baseLogit + 1.05 * (accD / denomAct) + 0.48 * spD);
    });
    const probMarkov = calibrateProbVector(rawMarkov, empiricalTargetSum, 0.5);

    // 4. FULL MULTI-YEAR VARIABLE-ORDER MARKOV (VLMM ORDER-2 BACKOFF)
    let rawVmm;
    if (nDraws >= 3) {
      const nStepsV2 = nDraws - 2;
      const ctx4Tot = Array.from({ length: 100 }, () => new Int32Array(4));
      const ctx4Hit = Array.from({ length: 100 }, () => new Int32Array(4));
      const glob4Tot = new Int32Array(4);
      const glob4Hit = new Int32Array(4);

      const limT1 = nDraws - 2;
      const limT2 = nDraws - 3;
      for (let i = 0; i < 100; i++) {
        const occ = appearDrawIndices[i];
        const mOcc = occ.length;
        const cTotI = ctx4Tot[i];
        const cHitI = ctx4Hit[i];
        let t1C = 0, t2C = 0, t3C = 0;
        for (let j = 0; j < mOcc; j++) {
          const tau = occ[j];
          if (tau >= 2) {
            const h1 = j >= 1 && occ[j - 1] === tau - 1 ? 1 : 0;
            const h2 =
              (j >= 1 && occ[j - 1] === tau - 2) ||
              (j >= 2 && occ[j - 2] === tau - 2)
                ? 2
                : 0;
            const stH = h2 + h1;
            cHitI[stH] += 1;
            glob4Hit[stH] += 1;
          }
          if (tau >= 1 && tau <= limT1) {
            if (j >= 1 && occ[j - 1] === tau - 1) t3C += 1;
            else t1C += 1;
          }
          if (tau <= limT2) {
            if (j + 1 >= mOcc || occ[j + 1] !== tau + 1) t2C += 1;
          }
        }
        cTotI[1] = t1C;
        cTotI[2] = t2C;
        cTotI[3] = t3C;
        const c0 = nStepsV2 - (t1C + t2C + t3C);
        cTotI[0] = c0;
        glob4Tot[0] += c0;
        glob4Tot[1] += t1C;
        glob4Tot[2] += t2C;
        glob4Tot[3] += t3C;
      }

      const setT2 = new Set(activeTuples[nDraws - 2]);
      const setT1 = new Set(activeTuples[nDraws - 1]);
      const kBack = mode === "loto27" ? 16.0 : 50.0;
      rawVmm = Array.from({ length: 100 }, (_, i) => {
        const curSt = (setT2.has(i) ? 2 : 0) + (setT1.has(i) ? 1 : 0);
        const pG =
          (glob4Hit[curSt] + 30.0 * pEmp) / (glob4Tot[curSt] + 30.0);
        const nObs = ctx4Tot[i][curSt];
        const lam = nObs / (nObs + kBack);
        const pI =
          nObs > 0 ? (ctx4Hit[i][curSt] + 3.0 * pG) / (nObs + 3.0) : pG;
        return clampProb(lam * pI + (1.0 - lam) * pG);
      });
    } else {
      rawVmm = new Array(100).fill(pEmp);
    }
    const probVmm2 = calibrateProbVector(rawVmm, empiricalTargetSum, 0.45);

    // 5. MULTI-YEAR POOLED KAPLAN-MEIER DISCRETE HAZARD
    let maxGObs = 0;
    for (let gi = 0; gi < completedGapsGlobal.length; gi++) {
      if (completedGapsGlobal[gi] > maxGObs) maxGObs = completedGapsGlobal[gi];
    }
    for (let i = 0; i < 100; i++) {
      if (currentGan[i] > maxGObs) maxGObs = currentGan[i];
    }
    maxGObs += 2;

    const exactGapHist = new Int32Array(maxGObs + 1);
    const censoredGapHist = new Int32Array(maxGObs + 1);
    for (let gi = 0; gi < completedGapsGlobal.length; gi++) {
      exactGapHist[completedGapsGlobal[gi]] += 1;
    }
    for (let i = 0; i < 100; i++) censoredGapHist[currentGan[i]] += 1;

    const atRisk = new Int32Array(maxGObs + 1);
    let runComp = 0;
    let runCens = 0;
    for (let g = maxGObs; g >= 0; g--) {
      runComp += exactGapHist[g];
      atRisk[g] = runComp + runCens;
      runCens += censoredGapHist[g];
    }

    let p95Gap = mode === "loto27" ? 12 : 220;
    if (completedGapsGlobal.length > 0) {
      const sortedGaps = completedGapsGlobal.slice().sort((a, b) => a - b);
      p95Gap =
        sortedGaps[
          Math.min(sortedGaps.length - 1, Math.floor(0.95 * sortedGaps.length))
        ];
    }

    const gammaHaz = mode === "loto27" ? 40.0 : 130.0;
    const expectedCycle = 1.0 / pEmp - 1.0;
    const rawHazard = [];
    const avgCycles = [];

    for (let i = 0; i < 100; i++) {
      const cg = currentGan[i];
      const hGlobal =
        (exactGapHist[cg] + gammaHaz * pEmp) / (atRisk[cg] + gammaHaz);
      const gapsI = perNumGaps[i];
      let avgCyc;
      if (gapsI.length >= 3) {
        avgCyc = gapsI.reduce((a, b) => a + b, 0) / gapsI.length;
      } else {
        avgCyc =
          appearAll[i] > 0 ? nDraws / appearAll[i] - 1.0 : expectedCycle;
      }
      avgCycles.push(Number(avgCyc.toFixed(2)));
      let cycleMult = 1.0;
      if (gapsI.length >= 4 && avgCyc > 0.5) {
        const ratio = cg / Math.max(1.0, avgCyc);
        if (ratio >= 0.75 && ratio <= 1.35) cycleMult = 1.06;
        else if (cg > Math.max(p95Gap * 1.25, avgCyc * 2.4)) cycleMult = 0.91;
      } else if (cg > p95Gap * 1.3) {
        cycleMult = 0.93;
      }
      rawHazard.push(clampProb(hGlobal * cycleMult));
    }
    const probHazard = calibrateProbVector(rawHazard, empiricalTargetSum, 0.55);

    // 6. WEIBULL & LOG-LOGISTIC RESONANCE SURVIVAL
    let meanUGlob = 1.0 / pEmp;
    let cvGlob = Math.sqrt(1.0 - pEmp);
    if (completedGapsGlobal.length > 0) {
      let sumU = 0.0;
      for (let gi = 0; gi < completedGapsGlobal.length; gi++) {
        sumU += completedGapsGlobal[gi] + 1.0;
      }
      meanUGlob = sumU / completedGapsGlobal.length;
      let varU = 0.0;
      for (let gi = 0; gi < completedGapsGlobal.length; gi++) {
        const diff = completedGapsGlobal[gi] + 1.0 - meanUGlob;
        varU += diff * diff;
      }
      varU /= Math.max(1, completedGapsGlobal.length - 1);
      cvGlob = Math.sqrt(Math.max(1e-4, varU)) / Math.max(1.0, meanUGlob);
    }

    const betaLl = mode === "loto27" ? 1.65 : 1.35;
    const rawWeibull = Array.from({ length: 100 }, (_, i) => {
      const gapsI = perNumGaps[i];
      let meanSh = meanUGlob;
      let cvSh = cvGlob;
      if (gapsI.length >= 5) {
        const uI = gapsI.map((g) => g + 1.0);
        const mUi = uI.reduce((a, b) => a + b, 0) / uI.length;
        const vUi =
          uI.reduce((acc, u) => acc + Math.pow(u - mUi, 2), 0) /
          (uI.length - 1);
        const cvI = Math.sqrt(Math.max(1e-4, vUi)) / Math.max(1.0, mUi);
        const sw = uI.length / (uI.length + 14.0);
        meanSh = sw * mUi + (1.0 - sw) * meanUGlob;
        cvSh = sw * cvI + (1.0 - sw) * cvGlob;
      }
      const kShape = Math.max(0.72, Math.min(1.95, Math.pow(cvSh, -1.086)));
      const lamSc = Math.max(0.8, meanSh / mathGamma(1.0 + 1.0 / kShape));
      const gCur = currentGan[i];
      const t0K = gCur > 0 ? Math.pow(gCur / lamSc, kShape) : 0.0;
      const t1K = Math.pow((gCur + 1.0) / lamSc, kShape);
      const hWeib = 1.0 - Math.exp(Math.min(0.0, t0K - t1K));

      const alphaLl = Math.max(1.2, meanSh * 0.82);
      const uCur = gCur + 0.8;
      const llNum = (betaLl / alphaLl) * Math.pow(uCur / alphaLl, betaLl - 1.0);
      const llDen = 1.0 + Math.pow(uCur / alphaLl, betaLl);
      const hLl = 1.0 - Math.exp(-Math.max(1e-5, llNum / llDen));

      let hComb =
        0.55 * hWeib +
        0.45 * (pEmp * Math.pow(hLl / Math.max(0.02, pEmp), 0.45));
      if (gCur > Math.max(p95Gap * 1.3, lamSc * 2.5)) hComb *= 0.88;
      return clampProb(hComb);
    });
    const probWeibull = calibrateProbVector(rawWeibull, empiricalTargetSum, 0.48);

    // 7. 5-WAY CONTINGENCY FACTORIZATION
    const headW = new Array(10).fill(2.0);
    const tailW = new Array(10).fill(2.0);
    const sumW = new Array(10).fill(2.0);
    const diffW = new Array(10).fill(2.0);
    const boW = new Array(25).fill(1.5);
    const diffBase = Array.from({ length: 10 }, (_, d) =>
      d === 0 ? 0.1 : (2.0 * (10 - d)) / 100.0
    );
    const boBase = Array.from({ length: 25 }, (_, b) =>
      Math.floor(b / 5) === b % 5 ? 0.04 : 0.08
    );

    const margStart = Math.max(0, nDraws - 75);
    for (let t = margStart; t < nDraws; t++) {
      const wt = Math.pow(0.94, nDraws - 1 - t);
      for (const [idx, cnt] of countTuples[t]) {
        const d1 = Math.floor(idx / 10);
        const d0 = idx % 10;
        const inc = wt * cnt;
        headW[d1] += inc;
        tailW[d0] += inc;
        sumW[(d1 + d0) % 10] += inc;
        diffW[Math.abs(d1 - d0)] += inc;
        boW[BO_INDEX_100[idx]] += inc;
      }
    }
    const sHw = headW.reduce((a, b) => a + b, 0);
    const sTw = tailW.reduce((a, b) => a + b, 0);
    const sSw = sumW.reduce((a, b) => a + b, 0);
    const sDw = diffW.reduce((a, b) => a + b, 0);
    const headDist = headW.map((x) => x / sHw);
    const tailDist = tailW.map((x) => x / sTw);
    const sumDist = sumW.map((x) => x / sSw);
    const diffDist = diffW.map((x) => x / sDw);
    const activeBoIdx = Array.from(new Set(BO_INDEX_100)).sort((a, b) => a - b);
    const sBw = activeBoIdx.reduce((acc, b) => acc + boW[b], 0);

    const rawMarginal = Array.from({ length: 100 }, (_, i) => {
      const d1 = Math.floor(i / 10);
      const d0 = i % 10;
      const df = Math.abs(d1 - d0);
      const bIdx = BO_INDEX_100[i];
      const boP = boW[bIdx] / sBw;
      const relF =
        Math.pow(headDist[d1] / 0.1, 0.34) *
        Math.pow(tailDist[d0] / 0.1, 0.34) *
        Math.pow(sumDist[(d1 + d0) % 10] / 0.1, 0.12) *
        Math.pow(diffDist[df] / diffBase[df], 0.1) *
        Math.pow(boP / boBase[bIdx], 0.1);
      return clampProb(pEmp * relF);
    });
    const probMarginal = calibrateProbVector(rawMarginal, empiricalTargetSum, 0.46);

    // 8. MULTI-YEAR HIERARCHICAL STATION SEASONALITY
    const mSt = mode === "loto27" ? 28.0 : 75.0;
    const mStRec = mode === "loto27" ? 14.0 : 38.0;
    const recStLen = recentStationSet.size;
    const rawStation = Array.from({ length: 100 }, (_, i) =>
      clampProb(
        0.68 *
          ((stationAppear[i] + mSt * pEmp) / (stationTotalDraws + mSt)) +
          0.32 *
            ((stationRec12Appear[i] + mStRec * pEmp) / (recStLen + mStRec))
      )
    );
    const probStation = calibrateProbVector(rawStation, empiricalTargetSum, 0.52);

    // 9. CALIBRATED HAWKES MULTI-HIT POINT PROCESS
    const betaPrior = mode === "loto27" ? 65.0 : 140.0;
    const alphaPrior = betaPrior * mu0;
    const hwLen = Math.max(1, nDraws - hwStart);
    const normH1 =
      (1.0 - decayH1) / Math.max(1e-6, 1.0 - Math.pow(decayH1, hwLen));
    const normH2 =
      (1.0 - decayH2) / Math.max(1e-6, 1.0 - Math.pow(decayH2, hwLen));
    const rawPoisson = Array.from({ length: 100 }, (_, i) => {
      const muBase = (hitsAll[i] + alphaPrior) / (nDraws + betaPrior);
      const lamSelf = hawkesFast[i] * normH1;
      const lamBurst = hawkesBurst[i] * normH2;
      const lamTotal = 0.62 * muBase + 0.28 * lamSelf + 0.1 * lamBurst;
      return clampProb(1.0 - Math.exp(-Math.max(1e-6, lamTotal)));
    });
    const probPoisson = calibrateProbVector(rawPoisson, empiricalTargetSum, 0.35);

    // 10. FISHER-G SIGNIFICANCE-SHRUNK SPECTRAL FOURIER (DFT)
    let rawSpectral;
    if (dftLen >= 16) {
      let dftTbl = DFT_TABLES_CACHE.get(dftLen);
      if (!dftTbl) {
        const omegas = CANDIDATE_DFT_PERIODS.map((per) => (2.0 * Math.PI) / per);
        const cosTbl = omegas.map((om) =>
          Array.from({ length: dftLen }, (_, t) => Math.cos(om * t))
        );
        const sinTbl = omegas.map((om) =>
          Array.from({ length: dftLen }, (_, t) => Math.sin(om * t))
        );
        const cosNext = omegas.map((om) => Math.cos(om * dftLen));
        const sinNext = omegas.map((om) => Math.sin(om * dftLen));
        dftTbl = { omegas, cosTbl, sinTbl, cosNext, sinNext };
        DFT_TABLES_CACHE.set(dftLen, dftTbl);
      }
      const { omegas, cosTbl, sinTbl, cosNext, sinNext } = dftTbl;
      const invHalf = 2.0 / dftLen;
      const noiseFloor = 1.65 / omegas.length;

      rawSpectral = Array.from({ length: 100 }, (_, i) => {
        const seq = recentBin[i];
        let sSeq = 0;
        for (let t = 0; t < dftLen; t++) sSeq += seq[t];
        const yBar = sSeq / dftLen;
        if (sSeq < 3) return clampProb(0.8 * pEmp + 0.2 * yBar);
        const centered = new Float64Array(dftLen);
        let varSeq = 0.0;
        for (let t = 0; t < dftLen; t++) {
          const c = seq[t] - yBar;
          centered[t] = c;
          varSeq += c * c;
        }
        if (varSeq < 1e-6) return pEmp;

        const harmonics = [];
        let totEnergy = 1e-9;
        for (let mIdx = 0; mIdx < omegas.length; mIdx++) {
          const ct = cosTbl[mIdx];
          const st = sinTbl[mIdx];
          let sumC = 0.0;
          let sumS = 0.0;
          for (let t = 0; t < dftLen; t++) {
            sumC += centered[t] * ct[t];
            sumS += centered[t] * st[t];
          }
          const aM = invHalf * sumC;
          const bM = invHalf * sumS;
          const en = aM * aM + bM * bM;
          totEnergy += en;
          const projN = aM * cosNext[mIdx] + bM * sinNext[mIdx];
          harmonics.push({
            eKey: Number(en.toFixed(12)),
            mIdx,
            en,
            projN,
          });
        }
        harmonics.sort((a, b) =>
          b.eKey !== a.eKey ? b.eKey - a.eKey : a.mIdx - b.mIdx
        );
        const snr1 = Math.max(0.0, harmonics[0].en / totEnergy - noiseFloor);
        const snr2 = Math.max(0.0, harmonics[1].en / totEnergy - noiseFloor);
        const waveD =
          0.45 * snr1 * harmonics[0].projN + 0.25 * snr2 * harmonics[1].projN;
        return clampProb(0.68 * pEmp + 0.32 * yBar + waveD);
      });
    } else {
      rawSpectral = new Array(100).fill(pEmp);
    }
    const probSpectral = calibrateProbVector(rawSpectral, empiricalTargetSum, 0.35);

    // 11. MULTI-WINDOW Z-SCORE & O-U MEAN REVERSION
    const len365 = Math.max(1, nDraws - w365S);
    const len60 = Math.max(1, nDraws - w60S);
    const len14 = Math.max(1, nDraws - w14S);
    const len5 = Math.max(1, nDraws - w5S);
    const sd365 = Math.sqrt(len365 * pEmp * (1.0 - pEmp));
    const sd60 = Math.sqrt(len60 * pEmp * (1.0 - pEmp));
    const sd14 = Math.sqrt(len14 * pEmp * (1.0 - pEmp));
    const sd5 = Math.sqrt(len5 * pEmp * (1.0 - pEmp));

    const rawZscore = Array.from({ length: 100 }, (_, i) => {
      const z365 = (appear365[i] - len365 * pEmp) / Math.max(1e-6, sd365);
      const z60 = (appear60[i] - len60 * pEmp) / Math.max(1e-6, sd60);
      const z14 = (appear14[i] - len14 * pEmp) / Math.max(1e-6, sd14);
      const z5 = (appear5[i] - len5 * pEmp) / Math.max(1e-6, sd5);
      let ouDrift =
        0.1 * z365 +
        0.06 * z60 -
        0.08 * Math.tanh(z14 * 0.65) +
        0.11 * Math.tanh(z5 * 0.75);
      if (z60 < -2.0 && z14 < -1.1) ouDrift -= 0.14;
      return sigmoid(baseLogit + ouDrift);
    });
    const probZscore = calibrateProbVector(rawZscore, empiricalTargetSum, 0.4);

    // 12. DIGIT-DEFICIT PMI & SHANNON ENTROPY REBALANCING
    const spSumTot = new Int32Array(10);
    const spSumHit = Array.from({ length: 100 }, () => new Int32Array(10));
    const entStart = Math.max(1, nDraws - 900);
    for (let t = entStart; t < nDraws; t++) {
      const psp = spInts[t - 1];
      const sMod = (Math.floor(psp / 10) + (psp % 10)) % 10;
      spSumTot[sMod] += 1;
      for (const ci of activeTuples[t]) spSumHit[ci][sMod] += 1;
    }

    const lastHeadC = new Array(10).fill(0.2);
    const lastTailC = new Array(10).fill(0.2);
    for (const [idx, cnt] of countTuples[nDraws - 1]) {
      lastHeadC[Math.floor(idx / 10)] += cnt;
      lastTailC[idx % 10] += cnt;
    }
    const lhS = lastHeadC.reduce((a, b) => a + b, 0);
    const ltS = lastTailC.reduce((a, b) => a + b, 0);
    const lhP = lastHeadC.map((c) => c / lhS);
    const ltP = lastTailC.map((c) => c / ltS);
    let shannonH = 0.0;
    for (const q of lhP) shannonH -= q * Math.log(Math.max(1e-9, q));
    shannonH /= Math.log(10.0);
    const entBal = 1.0 - Math.max(0.0, Math.min(1.0, shannonH));

    const curSpMod = (Math.floor(latestSp / 10) + (latestSp % 10)) % 10;
    const rawEntropy = Array.from({ length: 100 }, (_, i) => {
      const d1 = Math.floor(i / 10);
      const d0 = i % 10;
      const pPmi =
        (spSumHit[i][curSpMod] + 24.0 * pEmp) / (spSumTot[curSpMod] + 24.0);
      const klAdj =
        Math.pow(0.1 / Math.max(0.035, lhP[d1]), 0.16 * entBal) *
        Math.pow(0.1 / Math.max(0.035, ltP[d0]), 0.16 * entBal);
      return clampProb(pPmi * klAdj);
    });
    const probEntropy = calibrateProbVector(rawEntropy, empiricalTargetSum, 0.45);

    // 13. CAUSAL 107-DIGIT DENSE HIGH-SIGNIFICANCE BRIDGE & 9-TIER PASCAL
    const bridgeScores = new Float64Array(100);
    const brWin = Math.min(13, nDraws);
    const brFlats = [];
    for (let t = nDraws - brWin; t < nDraws; t++) {
      brFlats.push(flatten107Fast(draws[t].prizes));
    }

    if (
      brFlats.length >= 2 &&
      brFlats.every((f) => f && f.length === 107)
    ) {
      const mBr = brFlats.length - 1;
      const flDigits = brFlats.map((f) => {
        const arr = new Int32Array(107);
        for (let c = 0; c < 107; c++) arr[c] = f.charCodeAt(c) - 48;
        return arr;
      });
      const dstFlags = [];
      for (let sb = 0; sb < mBr; sb++) {
        dstFlags.push(activeFlags[nDraws - brWin + sb + 1]);
      }
      const flNowD = flDigits[mBr];

      for (let pIdx = 0; pIdx < STRATEGIC_BRIDGE_PAIRS.length; pIdx++) {
        const pa = STRATEGIC_BRIDGE_PAIRS[pIdx][0];
        const pb = STRATEGIC_BRIDGE_PAIRS[pIdx][1];
        let stPair = 0;
        let stDir = 0;
        let aliveP = true;
        let aliveD = true;
        let hitsP = 0;
        for (let sb = mBr - 1; sb >= 0; sb--) {
          const dig = flDigits[sb];
          const ab = dig[pa] * 10 + dig[pb];
          const ba = MIRROR_IDX[ab];
          const df = dstFlags[sb];
          const hAb = df[ab] !== 0;
          const hBa = df[ba] !== 0;
          if (hAb || hBa) {
            hitsP += 1;
            if (aliveP) stPair += 1;
            if (hAb && aliveD) stDir += 1;
            else aliveD = false;
          } else {
            aliveP = false;
            aliveD = false;
          }
        }
        const abNow = flNowD[pa] * 10 + flNowD[pb];
        const baNow = MIRROR_IDX[abNow];
        if (stDir >= 3) {
          bridgeScores[abNow] += 0.3 * (stDir - 2);
        }
        if (stPair >= 5 || hitsP >= 9) {
          const wVote =
            0.14 * Math.max(0, stPair - 3) + 0.04 * Math.max(0, hitsP - 7);
          bridgeScores[abNow] += wVote;
          if (baNow !== abNow) bridgeScores[baNow] += 0.9 * wVote;
        }
      }

      let pyr = Array.from({ length: 10 }, (_, j) => flNowD[j]);
      while (pyr.length > 2) {
        const nxt = [];
        for (let j = 0; j < pyr.length - 1; j++) {
          nxt.push((pyr[j] + pyr[j + 1]) % 10);
        }
        pyr = nxt;
      }
      const pasAb = pyr[0] * 10 + pyr[1];
      const pasBa = MIRROR_IDX[pasAb];
      bridgeScores[pasAb] += 0.35;
      if (pasBa !== pasAb) bridgeScores[pasBa] += 0.3;
    }

    let sumBs = 0.0;
    for (let i = 0; i < 100; i++) sumBs += bridgeScores[i];
    const meanBs = sumBs * 0.01;
    let varBs = 0.0;
    for (let i = 0; i < 100; i++) varBs += Math.pow(bridgeScores[i] - meanBs, 2);
    const sdBs = Math.sqrt(varBs * 0.01) || 1.0;
    const rawBridge107 = Array.from({ length: 100 }, (_, i) =>
      sigmoid(
        baseLogit +
          0.11 * Math.max(-2.2, Math.min(2.8, (bridgeScores[i] - meanBs) / sdBs))
      )
    );
    const probBridge107 = calibrateProbVector(
      rawBridge107,
      empiricalTargetSum,
      0.65
    );

    // 14. ISING PAIRWISE SPIN NETWORK & MIRROR/SHADOW/SANDWICH COUPLING
    const isStart = Math.max(1, nDraws - 650);
    let mirTot = 0, mirHit = 0;
    let shdTot = 0, shdHit = 0;
    let kepSandTot = 0, kepSandHit = 0;
    let burstRepTot = 0, burstRepHit = 0;

    for (let t = isStart; t < nDraws; t++) {
      const prevF = activeFlags[t - 1];
      const currF = activeFlags[t];
      for (const [pj, nh] of countTuples[t - 1]) {
        const mj = MIRROR_IDX[pj];
        mirTot += 1;
        if (currF[mj]) mirHit += 1;
        const sj = SHADOW_POS_IDX[pj];
        shdTot += 1;
        if (currF[sj]) shdHit += 1;
        if (nh >= 2) {
          burstRepTot += 1;
          if (currF[pj] || currF[mj]) burstRepHit += 1;
        }
        if (pj < 98 && prevF[pj + 2]) {
          kepSandTot += 1;
          if (currF[pj + 1]) kepSandHit += 1;
        }
      }
    }

    const pMir = (mirHit + 50.0 * pEmp) / (mirTot + 50.0);
    const pShd = (shdHit + 50.0 * pEmp) / (shdTot + 50.0);
    const pSand = (kepSandHit + 30.0 * pEmp) / (kepSandTot + 30.0);
    const pBrep = (burstRepHit + 25.0 * pEmp) / (burstRepTot + 25.0);

    const dMir = logit(pMir) - baseLogit;
    const dShd = logit(pShd) - baseLogit;
    const dSand = logit(pSand) - baseLogit;
    const dBrep = 0.5 * (logit(clampProb(pBrep * 0.58)) - baseLogit);

    const lastMap = new Map(countTuples[nDraws - 1]);
    const rawIsing = Array.from({ length: 100 }, (_, i) => {
      let fieldH = 0.0;
      const mi = MIRROR_IDX[i];
      const si = SHADOW_POS_IDX[i];
      if (lastMap.has(mi)) {
        fieldH += dMir;
        if (lastMap.get(mi) >= 2) fieldH += dBrep;
      }
      if (lastMap.has(i) && lastMap.get(i) >= 2) fieldH += dBrep;
      if (lastMap.has(si)) fieldH += 0.65 * dShd;
      if (i > 0 && i < 99 && lastMap.has(i - 1) && lastMap.has(i + 1)) {
        fieldH += dSand;
      }
      let coup = 0.0;
      for (const pj of latestActive) {
        const pJi =
          (activeTransCounts[pj][i] + 40.0 * pEmp) /
          (activePrevCnt[pj] + 40.0);
        coup += logit(pJi) - baseLogit;
      }
      fieldH += 0.65 * (coup / denomAct);
      return sigmoid(baseLogit + fieldH);
    });
    const probIsing = calibrateProbVector(rawIsing, empiricalTargetSum, 0.5);

    // 15. MULTI-YEAR KERNEL K-NEAREST HISTORICAL ANALOG MATCHING
    let rawKnn;
    if (nDraws >= 25) {
      const knnStart = Math.max(0, nDraws - 900);
      const curFlags = activeFlags[nDraws - 1];
      const curLen = latestActive.length;
      const curSpH = Math.floor(latestSp / 10);
      const curSpT = latestSp % 10;
      const curSpBo = BO_INDEX_100[latestSp];

      const sims = [];
      for (let tau = knnStart; tau < nDraws - 1; tau++) {
        const tArr = activeTuples[tau];
        let inter = 0;
        for (let k = 0; k < tArr.length; k++) {
          if (curFlags[tArr[k]]) inter += 1;
        }
        const unionSz = Math.max(1, curLen + tArr.length - inter);
        const jacc = inter / unionSz;

        const tsp = spInts[tau];
        let spSim = 0.0;
        if (Math.floor(tsp / 10) === curSpH || tsp % 10 === curSpT) {
          spSim += 0.06;
        }
        if (BO_INDEX_100[tsp] === curSpBo) spSim += 0.07;
        const stSim = stations[tau + 1] === targetStation ? 0.05 : 0.0;
        const score = Number((jacc + spSim + stSim).toFixed(9));
        sims.push([score, tau]);
      }

      sims.sort((a, b) => (b[0] !== a[0] ? b[0] - a[0] : b[1] - a[1]));
      const topK = sims.slice(0, Math.min(40, sims.length));
      const knnAcc = new Float64Array(100);
      let knnWTot = 0.0;
      for (const [sc, tau] of topK) {
        const kw = Math.exp(3.0 * sc);
        knnWTot += kw;
        for (const nxtI of activeTuples[tau + 1]) knnAcc[nxtI] += kw;
      }

      const priorKnn = mode === "loto27" ? 22.0 : 60.0;
      rawKnn = Array.from({ length: 100 }, (_, i) =>
        clampProb((knnAcc[i] + priorKnn * pEmp) / (knnWTot + priorKnn))
      );
    } else {
      rawKnn = new Array(100).fill(pEmp);
    }
    const probKnn = calibrateProbVector(rawKnn, empiricalTargetSum, 0.34);

    // 16. CAUSAL ONLINE GRADIENT-BOOSTED DECISION TREES (ADDITIVE GBDT)
    let rawGbdt;
    if (nDraws >= 35) {
      const gbWin = Math.min(110, nDraws - 15);
      const gbStart = nDraws - gbWin;
      const rLast = new Int32Array(100).fill(-1);
      for (let t = 0; t < gbStart; t++) {
        for (const idx of activeTuples[t]) rLast[idx] = t;
      }

      const f14 = new Int32Array(100);
      const init14S = Math.max(0, gbStart - 14);
      for (let tau = init14S; tau < gbStart; tau++) {
        for (const idx of activeTuples[tau]) f14[idx] += 1;
      }

      const gA = new Float64Array(12);
      const hA = new Float64Array(12).fill(6.0);
      const gB = new Float64Array(9);
      const hB = new Float64Array(9).fill(6.0);
      const hVal = pEmp * (1.0 - pEmp);

      const prevNh = new Int32Array(100);
      const makeBinsFromState = (tPrev) => {
        const cpPrev = countTuples[tPrev];
        for (let u = 0; u < cpPrev.length; u++) {
          prevNh[cpPrev[u][0]] = cpPrev[u][1];
        }
        const baList = new Int32Array(100);
        const bbList = new Int32Array(100);
        for (let i = 0; i < 100; i++) {
          const g = rLast[i] === -1 ? tPrev : tPrev - rLast[i];
          const gb =
            g === 0
              ? 0
              : g === 1
                ? 1
                : g <= 3
                  ? 2
                  : g <= 6
                    ? 3
                    : g <= 11
                      ? 4
                      : 5;
          const mHit = prevNh[MIRROR_IDX[i]] > 0 ? 1 : 0;
          baList[i] = gb * 2 + mHit;

          const fb = f14[i] <= 1 ? 0 : f14[i] <= 4 ? 1 : 2;
          const nh = prevNh[i];
          const nb = nh === 0 ? 0 : nh === 1 ? 1 : 2;
          bbList[i] = fb * 3 + nb;
        }
        for (let u = 0; u < cpPrev.length; u++) {
          prevNh[cpPrev[u][0]] = 0;
        }
        return [baList, bbList];
      };

      const cachedSamples = [];
      for (let t = gbStart; t < nDraws; t++) {
        const [baL, bbL] = makeBinsFromState(t - 1);
        const actF = activeFlags[t];
        cachedSamples.push([baL, bbL, actF]);
        for (let i = 0; i < 100; i++) {
          const y = actF[i] ? 1.0 : 0.0;
          const la = baL[i];
          gA[la] += y - pEmp;
          hA[la] += hVal;
        }
        const dropT = t - 14;
        if (dropT >= 0) {
          for (const idx of activeTuples[dropT]) f14[idx] -= 1;
        }
        for (const idx of activeTuples[t]) {
          f14[idx] += 1;
          rLast[idx] = t;
        }
      }

      const leafA = Array.from({ length: 12 }, (_, k) => 0.48 * (gA[k] / hA[k]));
      const p1ByLa = Array.from({ length: 12 }, (_, k) => sigmoid(baseLogit + leafA[k]));
      const w1ByLa = Array.from({ length: 12 }, (_, k) => p1ByLa[k] * (1.0 - p1ByLa[k]));
      for (const [baL, bbL, actF] of cachedSamples) {
        for (let i = 0; i < 100; i++) {
          const y = actF[i] ? 1.0 : 0.0;
          const la = baL[i];
          const lb = bbL[i];
          gB[lb] += y - p1ByLa[la];
          hB[lb] += w1ByLa[la];
        }
      }
      const leafB = Array.from({ length: 9 }, (_, k) => 0.42 * (gB[k] / hB[k]));
      const [baNow, bbNow] = makeBinsFromState(nDraws - 1);
      rawGbdt = Array.from({ length: 100 }, (_, i) =>
        sigmoid(baseLogit + leafA[baNow[i]] + leafB[bbNow[i]])
      );
    } else {
      rawGbdt = new Array(100).fill(pEmp);
    }
    const probGbdt = calibrateProbVector(rawGbdt, empiricalTargetSum, 0.55);

    const modelsOut = {
      bayesian: probBayesian,
      dirichlet: probDirichlet,
      markov: probMarkov,
      vmm_markov2: probVmm2,
      hazard: probHazard,
      weibull: probWeibull,
      marginal: probMarginal,
      station: probStation,
      poisson: probPoisson,
      spectral_dft: probSpectral,
      zscore_chi2: probZscore,
      entropy_kl: probEntropy,
      bridge_107: probBridge107,
      ising_mirror: probIsing,
      knn_analog: probKnn,
      gradient_gbdt: probGbdt,
    };

    const rawRes = {
      modelsOut,
      p0,
      targetSum: empiricalTargetSum,
      aux: {
        appearAll,
        hitsAll,
        appear30,
        appear10,
        currentGan,
        maxGan2026: maxGanObs,
        avgCycles,
        stationAppear,
        stationTotalDraws,
        headDist,
        tailDist,
        sumDist,
        p95Gap,
      },
    };
    lruSet(RAW16_CACHE, rawCacheKey, rawRes, 512);
    return rawRes;
  }

  function computeSingleStepModelSkills(modelsOut, actF, actCount, targetSum, mode) {
    const stepSkills = {};
    if (mode === "loto27") {
      const pBase = actCount / 100.0;
      for (const k of MODEL_KEYS) {
        const vec = modelsOut[k];
        const order = Array.from({ length: 100 }, (_, idx) => idx).sort(
          (a, b) => vec[b] - vec[a] || a - b
        );
        let h5 = 0;
        let h10 = 0;
        for (let pos = 0; pos < 10; pos++) {
          if (actF[order[pos]]) {
            h10 += 1;
            if (pos < 5) h5 += 1;
          }
        }
        const ge2Bonus = h5 >= 2 ? 0.45 : h5 === 0 ? -0.3 : 0.1;
        stepSkills[k] =
          (h5 - 5.0 * pBase) * 0.65 + (h10 - 10.0 * pBase) * 0.2 + ge2Bonus;
      }
      return stepSkills;
    }

    const pBase = targetSum / 100.0;
    let baseBrier = 0.0;
    for (let i = 0; i < 100; i++) {
      const y = actF[i] ? 1.0 : 0.0;
      baseBrier += Math.pow(pBase - y, 2);
    }
    for (const k of MODEL_KEYS) {
      const vec = modelsOut[k];
      let brierK = 0.0;
      for (let i = 0; i < 100; i++) {
        const y = actF[i] ? 1.0 : 0.0;
        brierK += Math.pow(vec[i] - y, 2);
      }
      const top8 = Array.from({ length: 100 }, (_, idx) => idx)
        .sort((a, b) => vec[b] - vec[a] || a - b)
        .slice(0, 8);
      let topHits = 0.0;
      for (let pos = 0; pos < top8.length; pos++) {
        if (actF[top8[pos]]) topHits += 1.0 / (pos + 2.0);
      }
      stepSkills[k] = 12.0 * (baseBrier - brierK) + 0.35 * topHits;
    }
    return stepSkills;
  }

  function computePrequentialModelSkills(
    draws,
    mode = "loto27",
    lookback = 45,
    precomputed = null
  ) {
    const n = draws.length;
    const skFast = {};
    const skSlow = {};
    for (const k of MODEL_KEYS) {
      skFast[k] = 0.0;
      skSlow[k] = 0.0;
    }
    if (n < 45 || lookback <= 0) return skSlow;

    const pc =
      precomputed && precomputed.activeFlags && precomputed.prefixHashes
        ? precomputed
        : prepareCompactDraws(draws, mode);
    const effLb = mode === "loto27" ? Math.max(lookback, 45) : lookback;
    const startT = Math.max(35, n - effLb);

    for (let t = startT; t < n; t++) {
      const age = n - 1 - t;
      const td = draws[t];
      const stepKey = `v7|${mode}|${t}|${pc.prefixHashes[t]}|${td.date}|${td.prizes?.special ?? td.special_last2}`;
      let stepSkills = lruGet(PREQ_STEP_CACHE, stepKey);
      if (!stepSkills) {
        const { modelsOut, targetSum } = computeSixteenModelsRaw(
          draws.slice(0, t),
          td.date,
          mode,
          pc
        );
        stepSkills = computeSingleStepModelSkills(
          modelsOut,
          pc.activeFlags[t],
          pc.activeTuples[t].length,
          targetSum,
          mode
        );
        lruSet(PREQ_STEP_CACHE, stepKey, stepSkills, 1024);
      }

      if (mode === "loto27") {
        if (age < 12) {
          const wf = Math.pow(0.88, age);
          for (const k of MODEL_KEYS) skFast[k] += wf * stepSkills[k];
        }
        if (age < 45) {
          const ws = Math.pow(0.965, age);
          for (const k of MODEL_KEYS) skSlow[k] += ws * stepSkills[k];
        }
      } else {
        const wStep = Math.pow(0.94, age);
        for (const k of MODEL_KEYS) skSlow[k] += wStep * stepSkills[k];
      }
    }

    if (mode === "loto27") {
      const out = {};
      for (const k of MODEL_KEYS) {
        out[k] = 0.45 * skFast[k] + 0.55 * (skSlow[k] * 0.42);
      }
      return out;
    }
    return skSlow;
  }

  function combineEnsembleProbs(
    modelsOut,
    weights,
    targetSum,
    method = "meta_ridge_stacking",
    prequentialLl = null
  ) {
    let totalW = 0.0;
    for (const k of MODEL_KEYS) totalW += Math.max(0.0, Number(weights[k] || 0));
    const baseW = {};
    for (const k of MODEL_KEYS) {
      baseW[k] =
        totalW <= 0
          ? 1.0 / MODEL_KEYS.length
          : Math.max(0.0, Number(weights[k] || 0)) / totalW;
    }

    let effW = { ...baseW };
    if (prequentialLl) {
      const vals = MODEL_KEYS.map((k) => prequentialLl[k] || 0.0);
      const meanSk = vals.reduce((a, b) => a + b, 0) / vals.length;
      const stdSk = Math.sqrt(
        vals.reduce((acc, v) => acc + Math.pow(v - meanSk, 2), 0) / vals.length
      );
      if (stdSk > 1e-6) {
        if (method === "meta_ridge_stacking") {
          const etaMr = targetSum > 5.0 ? 0.65 : 0.45;
          const rawMr = {};
          let swMr = 0.0;
          for (const k of MODEL_KEYS) {
            const arg = Math.max(
              -1.1,
              Math.min(
                1.1,
                (etaMr * ((prequentialLl[k] ?? meanSk) - meanSk)) / (stdSk + 0.35)
              )
            );
            rawMr[k] = Math.max(0.003, baseW[k] * Math.exp(arg));
            swMr += rawMr[k];
          }
          swMr = swMr || 1.0;
          for (const k of MODEL_KEYS) effW[k] = rawMr[k] / swMr;
        } else if (method === "super_stacking" || method === "bayesian_bma") {
          const eta =
            targetSum > 5.0 && method === "super_stacking"
              ? 0.85
              : method === "bayesian_bma"
                ? 0.65
                : 0.35;
          const rawPost = {};
          let sw = 0.0;
          for (const k of MODEL_KEYS) {
            const arg = Math.max(
              -1.2,
              Math.min(
                1.2,
                (eta * ((prequentialLl[k] ?? meanSk) - meanSk)) / (stdSk + 0.45)
              )
            );
            rawPost[k] = Math.max(0.005, baseW[k] * Math.exp(arg));
            sw += rawPost[k];
          }
          sw = sw || 1.0;
          for (const k of MODEL_KEYS) effW[k] = rawPost[k] / sw;
        }
      }
    }

    const p0Approx = clampProb(targetSum / 100.0);
    const bLogit = logit(p0Approx);
    const targetDisp = targetSum > 5.0 ? 0.095 : 0.22;
    const normZByModel = {};
    const stdLogitsByModel = {};

    for (const k of MODEL_KEYS) {
      const rawL = modelsOut[k].map(logit);
      const mL = rawL.reduce((a, b) => a + b, 0) * 0.01;
      const sdL = Math.sqrt(
        rawL.reduce((acc, x) => acc + Math.pow(x - mL, 2), 0) * 0.01
      );
      if (sdL > 1e-7) {
        const zK = rawL.map((x) => (x - mL) / sdL);
        normZByModel[k] = zK;
        stdLogitsByModel[k] = zK.map((zV) => bLogit + targetDisp * zV);
      } else {
        normZByModel[k] = new Array(100).fill(0.0);
        stdLogitsByModel[k] = new Array(100).fill(bLogit);
      }
    }

    const calcLogPool = (damp = 0.85, useStd = true) => {
      const src = useStd
        ? stdLogitsByModel
        : Object.fromEntries(MODEL_KEYS.map((k) => [k, modelsOut[k].map(logit)]));
      const out = Array.from({ length: 100 }, (_, i) => {
        let lv = 0.0;
        for (const k of MODEL_KEYS) {
          if (effW[k] > 0) lv += effW[k] * src[k][i];
        }
        return sigmoid(lv);
      });
      return calibrateProbVector(out, targetSum, damp);
    };

    const calcLinearPool = (damp = 0.88, useStd = true) => {
      const stdProbs = useStd
        ? Object.fromEntries(
            MODEL_KEYS.map((k) => [k, stdLogitsByModel[k].map(sigmoid)])
          )
        : modelsOut;
      const out = Array.from({ length: 100 }, (_, i) => {
        let s = 0.0;
        for (const k of MODEL_KEYS) s += effW[k] * stdProbs[k][i];
        return clampProb(s);
      });
      return calibrateProbVector(out, targetSum, damp);
    };

    const calcBordaPool = () => {
      const ranksPerModel = {};
      for (const k of MODEL_KEYS) {
        const vec = modelsOut[k];
        const order = Array.from({ length: 100 }, (_, idx) => idx).sort(
          (a, b) => vec[b] - vec[a] || a - b
        );
        const rk = new Int32Array(100);
        order.forEach((idx, pos) => (rk[idx] = pos + 1));
        ranksPerModel[k] = rk;
      }

      const scores = new Float64Array(100);
      let sumSc = 0.0;
      for (let i = 0; i < 100; i++) {
        let sc = 0.0;
        for (const k of MODEL_KEYS) {
          const r = ranksPerModel[k][i];
          const bordaU = (100.5 - r) / 100.0;
          const rrfU = 12.0 / (11.0 + r);
          sc += effW[k] * (0.55 * bordaU + 0.45 * rrfU);
        }
        scores[i] = sc;
        sumSc += sc;
      }
      const meanSc = sumSc * 0.01;
      let varSc = 0.0;
      for (let i = 0; i < 100; i++) varSc += Math.pow(scores[i] - meanSc, 2);
      const sdSc = Math.sqrt(varSc * 0.01) || 1.0;
      const disp = targetSum > 5.0 ? 0.085 : 0.2;
      const mapped = Array.from({ length: 100 }, (_, i) =>
        sigmoid(bLogit + disp * ((scores[i] - meanSc) / sdSc))
      );
      return calibrateProbVector(mapped, targetSum);
    };

    if (method === "log_pool") return { probs: calcLogPool(0.85, true), effWeights: effW };
    if (method === "linear_pool") return { probs: calcLinearPool(0.88, true), effWeights: effW };
    if (method === "borda_rank") return { probs: calcBordaPool(), effWeights: effW };
    if (method === "bayesian_bma") return { probs: calcLinearPool(0.88, true), effWeights: effW };

    if (method === "super_stacking") {
      const pLog = calcLogPool(0.92, true);
      const pLin = calcLinearPool(0.92, true);
      const pBrd = calcBordaPool();
      const hybrid = Array.from({ length: 100 }, (_, i) =>
        sigmoid(0.5 * logit(pLog[i]) + 0.3 * logit(pLin[i]) + 0.2 * logit(pBrd[i]))
      );
      return {
        probs: calibrateProbVector(hybrid, targetSum, 0.86),
        effWeights: effW,
      };
    }

    // Default Flagship V7: 'meta_ridge_stacking'
    const zAcc = new Float64Array(100);
    const bAcc = new Float64Array(100);
    const top10Votes = new Int32Array(100);
    for (const k of MODEL_KEYS) {
      const wk = effW[k];
      const vec = modelsOut[k];
      const zk = normZByModel[k];
      const order = Array.from({ length: 100 }, (_, idx) => idx).sort(
        (a, b) => vec[b] - vec[a] || a - b
      );
      for (let pIdx = 0; pIdx < 100; pIdx++) {
        const pos = pIdx + 1;
        const idxI = order[pIdx];
        bAcc[idxI] += wk * (0.5 * ((100.5 - pos) / 100.0) + 0.5 * (8.0 / (7.0 + pos)));
        if (pos <= 10 && wk >= 0.04) {
          top10Votes[idxI] += 1;
        }
      }
      for (let i = 0; i < 100; i++) {
        zAcc[i] += wk * zk[i];
      }
    }
    let sumZ = 0.0;
    let sumB = 0.0;
    for (let i = 0; i < 100; i++) {
      sumZ += zAcc[i];
      sumB += bAcc[i];
    }
    const mz = sumZ * 0.01;
    const mb = sumB * 0.01;
    let varZ = 0.0;
    let varB = 0.0;
    for (let i = 0; i < 100; i++) {
      varZ += Math.pow(zAcc[i] - mz, 2);
      varB += Math.pow(bAcc[i] - mb, 2);
    }
    const sdz = Math.sqrt(varZ * 0.01) || 1.0;
    const sdb = Math.sqrt(varB * 0.01) || 1.0;
    const isLoto = targetSum > 5.0;
    const zRat = isLoto ? 0.75 : 0.85;
    const consB = isLoto ? 0.08 : 0.0;
    const combSc = Array.from(
      { length: 100 },
      (_, i) =>
        zRat * ((zAcc[i] - mz) / sdz) +
        (1.0 - zRat) * ((bAcc[i] - mb) / sdb) +
        consB * top10Votes[i]
    );
    if (isLoto) {
      const prelim = Array.from({ length: 100 }, (_, idx) => idx).sort(
        (a, b) => combSc[b] - combSc[a] || a - b
      );
      const hSeen = new Int32Array(10);
      const tSeen = new Int32Array(10);
      for (let r = 0; r < 20; r++) {
        const idxI = prelim[r];
        const hi = Math.floor(idxI / 10);
        const ti = idxI % 10;
        combSc[idxI] -= 0.16 * tSeen[ti] + 0.12 * hSeen[hi];
        hSeen[hi] += 1;
        tSeen[ti] += 1;
      }
    }
    const metaRaw = Array.from({ length: 100 }, (_, i) =>
      sigmoid(bLogit + targetDisp * combSc[i])
    );
    return {
      probs: calibrateProbVector(metaRaw, targetSum, 0.9),
      effWeights: effW,
    };
  }

  function buildExplanation(
    prob,
    p0,
    modelProbs,
    consensusCnt,
    top25Votes,
    gan,
    avgCyc,
    rec10,
    stHits,
    stDraws,
    stationName
  ) {
    const totalM = MODEL_KEYS.length;
    const sortedM = MODEL_KEYS.slice().sort(
      (a, b) => modelProbs[b] - modelProbs[a]
    );
    const m1Name = MODEL_METADATA[sortedM[0]].shortName;
    const m2Name = MODEL_METADATA[sortedM[1]].shortName;

    let trend = "Ổn định";
    if (consensusCnt >= Math.floor(totalM * 0.75) && rec10 >= 3) {
      trend = "Đồng thuận siêu cao";
    } else if (gan === 0) {
      trend = "Lô rơi / Nhịp nối";
    } else if (rec10 >= 4) {
      trend = "Phong độ cao";
    } else if (
      avgCyc > 0 &&
      gan / Math.max(1.0, avgCyc) >= 0.8 &&
      gan / Math.max(1.0, avgCyc) <= 1.3
    ) {
      trend = "Đúng điểm rơi chu kỳ";
    } else if (gan >= 10) {
      trend = "Gan tích lũy";
    }

    const liftPct = (prob / p0 - 1.0) * 100.0;
    const sign = liftPct >= 0 ? "+" : "";
    const parts = [
      `Đồng thuận ${consensusCnt}/${totalM} thuật toán (${top25Votes}/${totalM} mô hình xếp Top 25)`,
      `vượt chuẩn ${sign}${liftPct.toFixed(1)}%`,
      `dẫn đầu bởi ${m1Name} (${(modelProbs[sortedM[0]] * 100).toFixed(2)}%) & ${m2Name} (${(modelProbs[sortedM[1]] * 100).toFixed(2)}%)`,
    ];
    if (gan === 0) parts.push("vừa về kỳ trước");
    else parts.push(`nghỉ ${gan} ngày (chu kỳ TB ${avgCyc.toFixed(1)} ngày)`);
    if (stDraws > 0) parts.push(`đài ${stationName}: ${stHits}/${stDraws} kỳ`);
    return { trend, explanation: parts.join("; ") + "." };
  }

  function generatePrediction(
    draws,
    mode = "loto27",
    customWeights = null,
    targetDateIso = null,
    ensembleMethod = "meta_ridge_stacking",
    specialCombiner = "hedge_borda_v5"
  ) {
    draws = sliceModernRegimeDraws(draws);
    const method = ENSEMBLE_METHODS[ensembleMethod]
      ? ensembleMethod
      : "meta_ridge_stacking";
    const latestDateStr = draws.length ? draws[draws.length - 1].date : null;
    const tDate = targetDateIso || determineTargetDrawDate(latestDateStr);

    const baseDef = { ...DEFAULT_WEIGHTS[mode] };
    const mergedW = {};
    let wSum = 0.0;
    for (const k of MODEL_KEYS) {
      const v =
        customWeights && customWeights[k] !== undefined
          ? Number(customWeights[k])
          : baseDef[k];
      mergedW[k] = v;
      wSum += v;
    }
    const weights = {};
    for (const k of MODEL_KEYS) weights[k] = mergedW[k] / (wSum || 1.0);

    const precomp = draws.length ? prepareCompactDraws(draws, mode) : null;
    const { modelsOut, p0, targetSum, aux } = computeSixteenModelsRaw(
      draws,
      tDate,
      mode,
      precomp
    );

    const preqLl =
      method === "meta_ridge_stacking" ||
      method === "super_stacking" ||
      method === "bayesian_bma"
        ? computePrequentialModelSkills(draws, mode, 45, precomp)
        : null;

    let { probs: ensProbs, effWeights } = combineEnsembleProbs(
      modelsOut,
      weights,
      targetSum,
      method,
      preqLl
    );

    if (mode === "special" && draws.length >= 5) {
      let sxMod = root.XSMBSpecialXien;
      if (!sxMod && typeof require === "function") {
        try {
          sxMod = require("./special_and_xien.js");
        } catch (_e) {}
      }
      if (sxMod && sxMod.computeSpecialDeepRaw) {
        const spCombMap = sxMod.SPECIAL_COMBINER_METHODS || {};
        const spComb = spCombMap[specialCombiner]
          ? specialCombiner
          : "hedge_borda_v5";
        const deepRatio = spCombMap[spComb]
          ? spCombMap[spComb].fusion_deep_ratio
          : 0.94;
        const genRatio = 1.0 - deepRatio;
        const deepRaw = sxMod.computeSpecialDeepRaw(draws, tDate, spComb);
        if (deepRaw && deepRaw.deepProbs) {
          if (deepRatio >= 0.999) {
            ensProbs = deepRaw.deepProbs.slice();
          } else {
            const gz = sxMod.stdZ100Vec(ensProbs);
            const dz = sxMod.stdZ100Vec(deepRaw.deepProbs);
            const fused = Array.from(
              { length: 100 },
              (_, i) => 0.01 * Math.exp(0.24 * (deepRatio * dz[i] + genRatio * gz[i]))
            );
            ensProbs = calibrateProbVector(fused, 1.0, 0.96);
          }
        }
      }
    }

    const modelTop25Sets = {};
    for (const k of MODEL_KEYS) {
      const vec = modelsOut[k];
      const top25 = Array.from({ length: 100 }, (_, idx) => idx)
        .sort((a, b) => vec[b] - vec[a])
        .slice(0, 25);
      modelTop25Sets[k] = new Set(top25);
    }

    const pMin = Math.min(...ensProbs);
    const pMax = Math.max(...ensProbs);
    const span = Math.max(1e-9, pMax - pMin);
    const targetWd = isoToPyWeekday(tDate);
    const targetDayName = WEEKDAY_NAMES_VN[targetWd];
    const targetStation = XSMB_STATIONS_BY_WEEKDAY[targetWd];
    const pEmpThresh = targetSum / 100.0;

    const items = ALL_NUMBERS_2D.map((numStr, i) => {
      const probI = ensProbs[i];
      const normPos = (probI - pMin) / span;
      const confScore = Number((38.0 + 59.5 * Math.pow(normPos, 0.85)).toFixed(1));
      const mProbsI = {};
      let consCnt = 0;
      let t25Cnt = 0;
      let sumMp = 0;
      for (const k of MODEL_KEYS) {
        const v = modelsOut[k][i];
        mProbsI[k] = v;
        sumMp += v;
        if (v >= pEmpThresh) consCnt += 1;
        if (modelTop25Sets[k].has(i)) t25Cnt += 1;
      }
      const meanMp = sumMp / MODEL_KEYS.length;
      let varMp = 0;
      for (const k of MODEL_KEYS) varMp += Math.pow(mProbsI[k] - meanMp, 2);

      const apAll = aux.appearAll ? aux.appearAll[i] : 0;
      const htAll = aux.hitsAll ? aux.hitsAll[i] : 0;
      const rec10 = aux.appear10 ? aux.appear10[i] : 0;
      const rec30 = aux.appear30 ? aux.appear30[i] : 0;
      const cg = aux.currentGan ? aux.currentGan[i] : 0;
      const mg = aux.maxGan2026 ? aux.maxGan2026[i] : 0;
      const acyc = aux.avgCycles ? aux.avgCycles[i] : 0;
      const stH = aux.stationAppear ? aux.stationAppear[i] : 0;
      const stD = aux.stationTotalDraws || 0;

      const { trend, explanation } = buildExplanation(
        probI,
        p0,
        mProbsI,
        consCnt,
        t25Cnt,
        cg,
        acyc,
        rec10,
        stH,
        stD,
        targetStation
      );

      return {
        number: numStr,
        rank: 0,
        probability: probI,
        baseline_prob: p0,
        lift_ratio: probI / p0,
        confidence_score: confScore,
        model_probs: mProbsI,
        consensus_count: consCnt,
        top25_votes: t25Cnt,
        model_std: Math.sqrt(varMp / MODEL_KEYS.length),
        total_appearances_2026: apAll,
        total_hits_2026: htAll,
        recent_10_hits: rec10,
        recent_30_hits: rec30,
        current_gan_days: cg,
        max_gan_2026: mg,
        avg_cycle_days: acyc,
        station_hits: stH,
        station_draws: stD,
        trend_label: trend,
        explanation,
      };
    });

    items.sort((a, b) => {
      if (b.probability !== a.probability) return b.probability - a.probability;
      if (b.consensus_count !== a.consensus_count)
        return b.consensus_count - a.consensus_count;
      return b.recent_30_hits - a.recent_30_hits;
    });
    items.forEach((it, idx) => (it.rank = idx + 1));

    return {
      mode,
      mode_title:
        mode === "loto27"
          ? "Lô tô 27 giải (2 số cuối toàn bảng)"
          : "Giải Đặc Biệt (2 số cuối Giải ĐB)",
      ensemble_method: method,
      ensemble_method_title: ENSEMBLE_METHODS[method].short,
      target_date: tDate,
      target_day_name: targetDayName,
      target_station: targetStation,
      latest_data_date: latestDateStr || "N/A",
      total_draws_analyzed: draws.length,
      baseline_prob: p0,
      expected_distinct_per_draw: targetSum,
      weights_used: effWeights,
      predictions: items,
      head_probs: aux.headDist || new Array(10).fill(0.1),
      tail_probs: aux.tailDist || new Array(10).fill(0.1),
      sum_probs: aux.sumDist || new Array(10).fill(0.1),
    };
  }

  function runWalkForwardBacktest(
    draws,
    mode = "loto27",
    testDays = 45,
    weights = null,
    optimizeWeights = false,
    ensembleMethod = "meta_ridge_stacking",
    specialCombiner = "hedge_borda_v5"
  ) {
    draws = sliceModernRegimeDraws(draws);
    const method = ENSEMBLE_METHODS[ensembleMethod]
      ? ensembleMethod
      : "meta_ridge_stacking";
    const n = draws.length;
    const p0 =
      mode === "special" ? THEORETICAL_SPECIAL_PROB : THEORETICAL_LOTO_PROB;
    const minTrain = 35;
    if (n <= minTrain + 5) return null;

    const precomp = prepareCompactDraws(draws, mode);
    const startIdx = Math.max(minTrain, n - testDays);
    const warmStart = Math.max(minTrain, startIdx - 45);
    const stepCache = [];
    const stepSkillsHistory = [];

    for (let t = warmStart; t < n; t++) {
      const testDraw = draws[t];
      const { modelsOut, targetSum } = computeSixteenModelsRaw(
        draws.slice(0, t),
        testDraw.date,
        mode,
        precomp
      );
      const actIdx = new Set(precomp.activeTuples[t]);
      const actSet = new Set(
        Array.from(actIdx, (idx) => ALL_NUMBERS_2D[idx])
      );

      if (t >= startIdx) {
        const rollingSk = {};
        if (mode === "loto27") {
          const skF = {};
          const skS = {};
          for (const k of MODEL_KEYS) {
            skF[k] = 0.0;
            skS[k] = 0.0;
          }
          stepSkillsHistory
            .slice(-12)
            .reverse()
            .forEach((pastSk, ageIdx) => {
              const wf = Math.pow(0.88, ageIdx);
              for (const k of MODEL_KEYS) skF[k] += wf * pastSk[k];
            });
          stepSkillsHistory
            .slice(-45)
            .reverse()
            .forEach((pastSk, ageIdx) => {
              const ws = Math.pow(0.965, ageIdx);
              for (const k of MODEL_KEYS) skS[k] += ws * pastSk[k];
            });
          for (const k of MODEL_KEYS) {
            rollingSk[k] = 0.45 * skF[k] + 0.55 * (skS[k] * 0.42);
          }
        } else {
          for (const k of MODEL_KEYS) rollingSk[k] = 0.0;
          const recWin = stepSkillsHistory.slice(-30).reverse();
          recWin.forEach((pastSk, ageIdx) => {
            const wd = Math.pow(0.94, ageIdx);
            for (const k of MODEL_KEYS) rollingSk[k] += wd * pastSk[k];
          });
        }
        stepCache.push({
          modelsOut,
          targetSum,
          actSet,
          testDraw,
          rollingSk,
          trainSlice: mode === "special" ? draws.slice(0, t) : null,
        });
      }

      const curSk = computeSingleStepModelSkills(
        modelsOut,
        precomp.activeFlags[t],
        precomp.activeTuples[t].length,
        targetSum,
        mode
      );
      stepSkillsHistory.push(curSk);
    }

    const baseDef = { ...DEFAULT_WEIGHTS[mode] };
    const activeWeights = {};
    let sw0 = 0;
    for (const k of MODEL_KEYS) {
      activeWeights[k] =
        weights && weights[k] !== undefined ? Number(weights[k]) : baseDef[k];
      sw0 += activeWeights[k];
    }
    for (const k of MODEL_KEYS) activeWeights[k] /= sw0 || 1.0;
    let optWeights = null;

    if (optimizeWeights) {
      const preLogits = stepCache.map((sc) => {
        const lMat = {};
        for (const k of MODEL_KEYS) lMat[k] = sc.modelsOut[k].map(logit);
        const actIdx = new Set(Array.from(sc.actSet, (s) => parseInt(s, 10)));
        const curComb = Array.from({ length: 100 }, (_, idx) => {
          let s = 0.0;
          for (const k of MODEL_KEYS) s += activeWeights[k] * lMat[k][idx];
          return s;
        });
        return {
          lMat,
          actIdx,
          bL: logit(clampProb(sc.targetSum / 100.0)),
          curComb,
        };
      });

      const evalFromComb = (combVecs, candW) => {
        let brierNeg = 0.0;
        let topScore = 0.0;
        let l2Pen = 0.0;
        for (const k of MODEL_KEYS) l2Pen += Math.pow(candW[k] - baseDef[k], 2);
        l2Pen *= 0.35;

        for (let si = 0; si < preLogits.length; si++) {
          const { actIdx, bL } = preLogits[si];
          const combL = combVecs[si];
          const ranked = Array.from({ length: 100 }, (_, idx) => idx).sort(
            (a, b) => combL[b] - combL[a]
          );
          let hits5 = 0;
          for (let r = 0; r < 5; r++) if (actIdx.has(ranked[r])) hits5 += 1;
          topScore += hits5 * 0.45 + (hits5 >= 2 ? 0.55 : 0.0);
          for (let idx = 0; idx < 100; idx++) {
            const p = sigmoid(bL + 0.8 * (combL[idx] - bL));
            const y = actIdx.has(idx) ? 1.0 : 0.0;
            brierNeg -= Math.pow(p - y, 2);
          }
        }
        return brierNeg * 6.0 + topScore - l2Pen;
      };

      let bestW = { ...activeWeights };
      let curCombs = preLogits.map((it) => it.curComb.slice());
      let bestVal = evalFromComb(curCombs, bestW);

      for (const delta of [0.04, 0.02]) {
        let improved = true;
        while (improved) {
          improved = false;
          for (const kUp of MODEL_KEYS) {
            for (const kDn of MODEL_KEYS) {
              if (kUp === kDn || bestW[kDn] - delta < 0.012) continue;
              const trialW = { ...bestW };
              trialW[kUp] += delta;
              trialW[kDn] -= delta;
              const trialCombs = preLogits.map((pl, si) => {
                const upArr = pl.lMat[kUp];
                const dnArr = pl.lMat[kDn];
                const baseArr = curCombs[si];
                return Array.from(
                  { length: 100 },
                  (_, idx) => baseArr[idx] + delta * (upArr[idx] - dnArr[idx])
                );
              });
              const val = evalFromComb(trialCombs, trialW);
              if (val > bestVal + 1e-6) {
                bestVal = val;
                bestW = trialW;
                curCombs = trialCombs;
                improved = true;
              }
            }
          }
        }
      }
      let sw = 0;
      for (const k of MODEL_KEYS) sw += bestW[k];
      optWeights = {};
      for (const k of MODEL_KEYS) {
        optWeights[k] = bestW[k] / sw;
        activeWeights[k] = optWeights[k];
      }
    }

    let top1Hits = 0;
    let top5Any = 0;
    let top5Ge2 = 0;
    let top5Ge3 = 0;
    const top5Dist = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let top5Total = 0;
    let top10Any = 0;
    let top10Total = 0;
    let brierEns = 0.0;
    let brierBase = 0.0;
    const combinerHits = {};
    const combinerGe2 = {};
    const combinerTotHits = {};
    for (const cm of Object.keys(ENSEMBLE_METHODS)) {
      combinerHits[cm] = 0;
      combinerGe2[cm] = 0;
      combinerTotHits[cm] = 0;
    }
    const indivTop5 = {};
    for (const k of MODEL_KEYS) indivTop5[k] = 0;
    let tuThuHits = 0;
    let dan16Hits = 0;
    let dan20Hits = 0;
    let dan36Hits = 0;
    let dan64Hits = 0;
    let spRankSum = 0;
    const records = [];
    let sxModBt = root.XSMBSpecialXien;
    if (!sxModBt && mode === "special" && typeof require === "function") {
      try {
        sxModBt = require("./special_and_xien.js");
      } catch (_e) {}
    }
    const spCombBt =
      sxModBt &&
      sxModBt.SPECIAL_COMBINER_METHODS &&
      sxModBt.SPECIAL_COMBINER_METHODS[specialCombiner]
        ? specialCombiner
        : "hedge_borda_v5";

    for (const sc of stepCache) {
      const { modelsOut, targetSum, actSet, testDraw, rollingSk, trainSlice } = sc;
      const deepRawStep =
        mode === "special" && sxModBt && sxModBt.computeSpecialDeepRaw && trainSlice && trainSlice.length >= 5
          ? sxModBt.computeSpecialDeepRaw(trainSlice, testDraw.date, spCombBt)
          : null;
      const deepVec = deepRawStep ? deepRawStep.deepProbs : null;
      const dzBt =
        mode === "special" && deepVec && sxModBt && sxModBt.stdZ100Vec
          ? sxModBt.stdZ100Vec(deepVec)
          : null;
      const deepRatioBt =
        sxModBt &&
        sxModBt.SPECIAL_COMBINER_METHODS &&
        sxModBt.SPECIAL_COMBINER_METHODS[spCombBt]
          ? sxModBt.SPECIAL_COMBINER_METHODS[spCombBt].fusion_deep_ratio
          : 0.94;
      const genRatioBt = 1.0 - deepRatioBt;
      const probsByComb = {};
      for (const cm of Object.keys(ENSEMBLE_METHODS)) {
        let { probs: cp } = combineEnsembleProbs(
          modelsOut,
          activeWeights,
          targetSum,
          cm,
          rollingSk
        );
        if (mode === "special" && dzBt && deepVec) {
          if (deepRatioBt >= 0.999) {
            cp = deepVec.slice();
          } else {
            const gzBt = sxModBt.stdZ100Vec(cp);
            const cFused = Array.from(
              { length: 100 },
              (_, i) => 0.01 * Math.exp(0.24 * (deepRatioBt * dzBt[i] + genRatioBt * gzBt[i]))
            );
            cp = calibrateProbVector(cFused, 1.0, 0.96);
          }
        }
        probsByComb[cm] = cp;
        const cTop5 = Array.from({ length: 100 }, (_, i) => i)
          .sort((a, b) => cp[b] - cp[a])
          .slice(0, 5);
        const cHits = cTop5.filter((i) => actSet.has(ALL_NUMBERS_2D[i])).length;
        if (cHits >= 1) combinerHits[cm] += 1;
        if (cHits >= 2) combinerGe2[cm] += 1;
        combinerTotHits[cm] += cHits;
      }

      for (const k of MODEL_KEYS) {
        const mv = modelsOut[k];
        const mTop5 = Array.from({ length: 100 }, (_, i) => i)
          .sort((a, b) => mv[b] - mv[a])
          .slice(0, 5);
        if (mTop5.some((i) => actSet.has(ALL_NUMBERS_2D[i]))) indivTop5[k] += 1;
      }

      const probs = probsByComb[method];
      const rankedIdx = Array.from({ length: 100 }, (_, i) => i).sort(
        (a, b) => probs[b] - probs[a]
      );
      const rankedNums = rankedIdx.map((i) => ALL_NUMBERS_2D[i]);
      const t1 = rankedNums[0];
      const t5 = rankedNums.slice(0, 5);
      const t10 = rankedNums.slice(0, 10);

      const h1 = actSet.has(t1);
      const h5Cnt = t5.filter((x) => actSet.has(x)).length;
      const h10Cnt = t10.filter((x) => actSet.has(x)).length;

      if (h1) top1Hits += 1;
      if (h5Cnt > 0) top5Any += 1;
      if (h5Cnt >= 2) top5Ge2 += 1;
      if (h5Cnt >= 3) top5Ge3 += 1;
      top5Dist[Math.min(5, h5Cnt)] = (top5Dist[Math.min(5, h5Cnt)] || 0) + 1;
      if (h10Cnt > 0) top10Any += 1;
      top5Total += h5Cnt;
      top10Total += h10Cnt;

      const pBaseStep = targetSum / 100.0;
      for (let i = 0; i < 100; i++) {
        const y = actSet.has(ALL_NUMBERS_2D[i]) ? 1.0 : 0.0;
        brierEns += Math.pow(probs[i] - y, 2);
        brierBase += Math.pow(pBaseStep - y, 2);
      }

      const actSpStr = String(testDraw.special_last2).padStart(2, "0");
      const spRank = rankedNums.indexOf(actSpStr) + 1 || 100;
      spRankSum += spRank;
      if (spRank <= 4) tuThuHits += 1;
      if (spRank <= 16) dan16Hits += 1;
      if (spRank <= 20) dan20Hits += 1;
      if (spRank <= 36) dan36Hits += 1;
      if (spRank <= 64) dan64Hits += 1;

      records.push({
        date: testDraw.date,
        station: testDraw.station,
        actual_special: actSpStr,
        top1_pred: t1,
        top5_preds: t5,
        top10_hits: t10.filter((x) => actSet.has(x)),
        actual_set: Array.from(actSet),
        top1_hit: h1,
        top5_hit_count: h5Cnt,
        special_rank: spRank,
      });
    }

    const days = stepCache.length;
    const top1Rate = top1Hits / days;
    const top5Avg = top5Total / days;
    const combRates = {};
    const combGe2Rates = {};
    const combAvgHits = {};
    for (const cm of Object.keys(ENSEMBLE_METHODS)) {
      combRates[cm] = combinerHits[cm] / days;
      combGe2Rates[cm] = combinerGe2[cm] / days;
      combAvgHits[cm] = combinerTotHits[cm] / days;
    }
    const indivRates = {};
    for (const k of MODEL_KEYS) indivRates[k] = indivTop5[k] / days;
    const brierEnsMean = brierEns / (days * 100.0);
    const brierBaseMean = brierBase / (days * 100.0);
    const brierSkillPct =
      brierBaseMean > 0
        ? ((brierBaseMean - brierEnsMean) / brierBaseMean) * 100.0
        : 0.0;

    return {
      mode,
      ensemble_method: method,
      test_days: days,
      baseline_prob: p0,
      top1_hit_days: top1Hits,
      top1_hit_rate: top1Rate,
      top5_any_hit_rate: top5Any / days,
      top5_ge2_hit_rate: top5Ge2 / days,
      top5_ge3_hit_rate: top5Ge3 / days,
      top5_hit_distribution: top5Dist,
      top5_avg_hits_per_day: top5Avg,
      top10_any_hit_rate: top10Any / days,
      top10_avg_hits_per_day: top10Total / days,
      ensemble_brier_score: brierEnsMean,
      brier_skill_pct: brierSkillPct,
      lift_top1: p0 > 0 ? top1Rate / p0 : 1.0,
      lift_top5: p0 > 0 ? top5Avg / (5.0 * p0) : 1.0,
      model_individual_top5_rates: indivRates,
      combiner_comparison_top5_rates: combRates,
      combiner_ge2_rates: combGe2Rates,
      combiner_avg_hits: combAvgHits,
      dan16_hit_rate: dan16Hits / days,
      dan20_hit_rate: dan20Hits / days,
      dan36_hit_rate: dan36Hits / days,
      dan64_hit_rate: dan64Hits / days,
      tu_thu_hit_rate: tuThuHits / days,
      mean_special_rank: spRankSum / days,
      optimized_weights: optWeights,
      daily_records: records.reverse(),
    };
  }

  const exported = {
    START_DATE_2026,
    sliceModernRegimeDraws,
    MIN_SUPPORTED_DATE,
    THEORETICAL_LOTO_PROB,
    THEORETICAL_SPECIAL_PROB,
    ALL_NUMBERS_2D,
    WEEKDAY_NAMES_VN,
    XSMB_STATIONS_BY_WEEKDAY,
    MODEL_METADATA,
    MODEL_KEYS,
    ENSEMBLE_METHODS,
    DEFAULT_WEIGHTS,
    isoToPyWeekday,
    localTodayIso,
    determineTargetDrawDate,
    computePrefixHashes,
    generatePrediction,
    runWalkForwardBacktest,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  root.XSMBEngine = exported;
})(typeof window !== "undefined" ? window : globalThis);
