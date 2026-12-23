/**
 * Mobile Dream Interpretation Engine (`Sổ Mơ Dân Gian` + Live V4 Đề & Lô Bridge Confluence + Google Gemini AI).
 * Mirrors `src/dream_decoder.py` with offline Vietnamese diacritic-insensitive matching,
 * real-time statistical cross-checking, and official Gemini REST API (`generateContent`) integration.
 */
(function (root) {
  "use strict";

  const STORAGE_KEY = "xsmb_gemini_dream_cfg_v1";
  const DEFAULT_GEMINI_MODEL = "auto";

  const GEMINI_MODELS = {
    auto: "⚡ Tự động chọn Model còn Quota miễn phí (Khuyên dùng)",
    "gemini-3.8-flash": "Gemini 3.8 Flash (Nhanh & Thông minh)",
    "gemini-3.8-flash-lite": "Gemini 3.8 Flash-Lite (Quota miễn phí rất cao)",
    "gemini-flash-latest": "Gemini Flash Latest (Alias Flash mới nhất)",
    "gemini-flash-lite-latest": "Gemini Flash-Lite Latest (Siêu nhẹ, chống lỗi 429)",
    "gemma-3-27b-it": "Gemma 3 27B IT (14.400 lượt/ngày miễn phí)",
    "gemini-3.8-pro": "Gemini 3.8 Pro (Chuyên sâu — hạn mức Free thấp)",
  };

  const LEGACY_DEPRECATED_MODELS = new Set([
    "gemini-2.5-flash",
    "gemini-2.5-pro",
    "gemini-2.0-flash",
    "gemini-2.5-flash-lite",
    "gemini-1.5-flash",
    "gemini-1.5-pro",
  ]);

  const STATIC_FALLBACK_MODELS = [
    "gemini-3.8-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-3.8-flash",
    "gemini-flash-latest",
    "gemma-3-12b-it",
    "gemma-3-27b-it",
    "gemini-3.8-pro",
  ];

  const DISCOVERED_MODELS_CACHE = new Map();
  const LAST_WORKING_MODEL_CACHE = new Map();

  function sanitizeGeminiModelId(modelName) {
    let raw = String(modelName || "").trim();
    if (raw.startsWith("models/")) raw = raw.slice("models/".length).trim();
    if (!raw || LEGACY_DEPRECATED_MODELS.has(raw)) return DEFAULT_GEMINI_MODEL;
    if (raw === "auto" || /^[A-Za-z0-9._-]+$/.test(raw)) return raw;
    return DEFAULT_GEMINI_MODEL;
  }

  const DREAM_CATEGORIES = {
    all: "📚 Tất cả chủ đề",
    dong_vat: "🐍 Rắn & Động vật",
    con_nguoi: "👨‍👩‍👧 Con người & Gia đình",
    tai_loc: "💰 Tiền vàng & Đồ vật",
    thien_nhien: "🌊 Nước, Lửa & Hiện tượng",
    xe_co_viec: "🚗 Xe cộ & Công việc",
    tam_linh: "👻 Tâm linh & Điềm báo",
  };

  const QUICK_DREAM_SAMPLES = [
    ["🐍 Rắn vàng", "Mơ thấy rắn vàng bò vào nhà nhưng không cắn"],
    ["💰 Nhặt tiền", "Mơ thấy nhặt được một xấp tiền lớn trên đường"],
    ["🦷 Rụng răng", "Mơ thấy tự nhiên bị rụng răng cửa không chảy máu"],
    ["🔥 Cháy nhà", "Mơ thấy lửa cháy nhà rực đỏ rồi được dập tắt"],
    ["🐟 Cá chép", "Mơ thấy lội xuống ao bắt được đôi cá chép to"],
    ["🕯️ Người khuất", "Mơ thấy người thân đã khuất về mỉm cười trò chuyện"],
    ["🚗 Biển số 68", "Mơ thấy đi xe máy nhìn rõ biển số đuôi 68"],
    ["👶 Em bé", "Mơ thấy bế một em bé sơ sinh bụ bẫm đáng yêu"],
  ];

  const RAW_DREAM_ENTRIES = [
    // 1. ĐỘNG VẬT
    ["ran_chung", "dong_vat", "Mơ thấy rắn nói chung", ["ran", "con ran", "thay ran"], ["32", "42", "72"], ["332", "442", "772"], "Biểu tượng linh vật chuyển mình, báo hiệu biến động tài lộc hoặc có quý nhân ngầm trợ giúp."],
    ["ran_vang", "dong_vat", "Mơ thấy rắn vàng / rắn bạch tạng", ["ran vang", "ran trang", "ran bach tang", "ran kim"], ["38", "83", "72"], ["838", "383", "772"], "Điềm đại cát về tài chính, dễ gặp vận may bất ngờ hoặc cơ hội hợp tác sinh lời."],
    ["ran_ho_mang", "dong_vat", "Mơ thấy rắn hổ mang bành", ["ran ho mang", "ho mang", "ran chua", "ran khong lo", "ran to"], ["32", "82", "28"], ["832", "282"], "Thể hiện uy quyền và áp lực công việc; cần quyết đoán nắm bắt thời cơ."],
    ["ran_can", "dong_vat", "Mơ thấy bị rắn cắn", ["ran can", "bi ran can", "ran mo", "ran duoi"], ["14", "59", "95", "43"], ["514", "959", "443"], "Cảnh báo tiểu nhân hoặc tranh chấp nhỏ, nhưng trong dân gian lại là điềm hóa giải vận xui thành lộc."],
    ["ran_bo_vao_nha", "dong_vat", "Mơ thấy rắn bò vào nhà", ["ran vao nha", "ran bo vao nha", "ran trong nha"], ["22", "23", "30"], ["223", "330"], "Điềm thần tài hoặc tin tức quan trọng sắp gõ cửa gia đình."],
    ["hai_con_ran", "dong_vat", "Mơ thấy 2 con rắn / rắn quấn nhau", ["hai con ran", "2 con ran", "ran quan nhau", "dan ran"], ["22", "92", "29"], ["292", "922"], "Báo hiệu sự gắn kết tình cảm hoặc song hỷ trong giao dịch làm ăn."],
    ["ca_chung", "dong_vat", "Mơ thấy cá / bắt cá", ["con ca", "bat ca", "cau ca", "thay ca"], ["56", "79", "65"], ["556", "779"], "Cá tượng trưng sự dư dả (niên niên hữu dư), công việc hanh thông thuận lợi."],
    ["ca_chep", "dong_vat", "Mơ thấy cá chép / cá vàng", ["ca chep", "ca vang", "ca koi", "ca hoa rong"], ["58", "85", "08"], ["558", "885"], "Cá chép vượt vũ môn: điềm thăng tiến, thi cử đỗ đạt và tài lộc vượng."],
    ["ca_loc_ca_den", "dong_vat", "Mơ thấy cá quả / cá lóc / cá trê đen", ["ca loc", "ca qua", "ca chuoi", "ca den", "ca tre"], ["45", "68", "48"], ["668", "445"], "Tài lộc bền bỉ từ công sức lao động thực tế, dễ thu hồi khoản nợ cũ."],
    ["ca_trang", "dong_vat", "Mơ thấy cá trắng", ["ca trang", "ca bac"], ["01", "41", "81"], ["141", "881"], "Tinh thần minh mẫn, sắp tháo gỡ được khúc mắc tồn đọng."],
    ["cho_chung", "dong_vat", "Mơ thấy chó / chó chạy vào nhà", ["con cho", "cho con", "cho vao nha", "cho sua"], ["29", "59", "95"], ["229", "959"], "Chó đến nhà thì sang: điềm báo có bạn tốt hoặc cơ hội tài lộc trung thành."],
    ["cho_can", "dong_vat", "Mơ thấy bị chó cắn / chó đuổi", ["cho can", "bi cho can", "cho duoi"], ["29", "92", "93", "38"], ["929", "393"], "Nhắc nhở cẩn trọng lời ăn tiếng nói với người quen để tránh hiểu lầm."],
    ["meo_chung", "dong_vat", "Mơ thấy mèo / mèo con", ["con meo", "meo vang", "meo trang", "meo den", "meo vao nha"], ["14", "41", "18", "81"], ["114", "418"], "Trực giác nhạy bén; mèo trắng/vàng báo tin vui nhỏ, mèo đen nhắc giữ gìn sức khỏe."],
    ["chuot", "dong_vat", "Mơ thấy chuột / chuột chạy", ["con chuot", "bat chuot", "chuot chay", "dan chuot"], ["02", "20", "55"], ["202", "555"], "Nhắc nhở kiểm soát chi tiêu lặt vặt và bảo mật kế hoạch kinh doanh."],
    ["rong", "dong_vat", "Mơ thấy rồng bay trên trời", ["con rong", "rong bay", "rong vang", "phuong hoang"], ["10", "50", "90", "26"], ["990", "550"], "Giấc mơ đại quý, báo hiệu bước ngoặt lớn về danh vọng và vị thế."],
    ["ho_cop", "dong_vat", "Mơ thấy hổ / cọp", ["con ho", "con cop", "ho gam", "ho duoi"], ["06", "46", "86"], ["686", "406"], "Biểu trưng sức mạnh lãnh đạo, vượt qua đối thủ cạnh tranh."],
    ["lon_heo", "dong_vat", "Mơ thấy lợn / heo / heo quay", ["con lon", "con heo", "heo quay", "lon de"], ["76", "07", "47", "87"], ["776", "887"], "Sung túc, ấm no, gia đạo sum vầy và tích lũy tài sản thuận lợi."],
    ["ga_vit", "dong_vat", "Mơ thấy gà trống / gà mái / trứng gà", ["con ga", "ga trong", "ga mai", "trung ga", "con vit"], ["28", "68", "00", "70"], ["268", "628", "700"], "Báo thức vận hội mới; trứng gà tượng trưng khởi đầu sinh sôi nảy nở."],
    ["trau_bo", "dong_vat", "Mơ thấy trâu / bò", ["con trau", "con bo", "dan trau", "bo vang"], ["09", "49", "89", "04", "88"], ["889", "409"], "Nền tảng công việc vững chắc, điềm tậu đất đai hoặc tài sản bền vững."],
    ["ngua", "dong_vat", "Mơ thấy ngựa chạy / cưỡi ngựa", ["con ngua", "cuoi ngua", "ngua phi", "ngua trang"], ["12", "52", "92"], ["512", "952"], "Mã đáo thành công: đi xa thuận lợi, dự án tăng tốc về đích."],
    ["voi", "dong_vat", "Mơ thấy voi", ["con voi", "cuoi voi", "dan voi"], ["13", "53", "93"], ["513", "953"], "Phúc khí dày, được người lớn tuổi hoặc cấp trên nâng đỡ."],
    ["khi", "dong_vat", "Mơ thấy khỉ", ["con khi", "bay khi"], ["23", "63", "72"], ["263", "623"], "Sự linh hoạt, thông minh giúp xoay chuyển tình thế khó khăn."],
    ["rua_ba_ba", "dong_vat", "Mơ thấy rùa / ba ba", ["con rua", "rua vang", "ba ba"], ["27", "67", "56"], ["267", "627"], "Trường thọ, bình an và quý nhân mang lại may mắn lâu dài."],
    ["ech_nhai", "dong_vat", "Mơ thấy ếch / cóc", ["con ech", "con coc", "coc vang"], ["24", "64", "86"], ["264", "686"], "Cóc tài lộc: chuyển mưa nắng thuận hòa, kinh doanh buôn bán đắt hàng."],
    ["buom_ong", "dong_vat", "Mơ thấy bướm / ong mật", ["con buom", "buom bay", "con ong", "ong dot", "mat ong"], ["19", "59", "99", "16", "56"], ["519", "956"], "Tin vui tình cảm từ phương xa hoặc thành quả ngọt ngào sau thời gian chăm chỉ."],
    ["nhen_kien", "dong_vat", "Mơ thấy nhện / đàn kiến", ["con nhen", "mang nhen", "con kien", "dan kien"], ["33", "73", "29", "14"], ["333", "733"], "Sự cần mẫn kết nối mạng lưới quan hệ đang dần sinh trái ngọt."],
    ["chim_bay", "dong_vat", "Mơ thấy chim bay / chim sẻ / bồ câu", ["con chim", "chim bay", "chim se", "bo cau", "chim dau"], ["22", "62", "76", "32"], ["262", "622"], "Tự do, tin lành từ người thân hoặc thư từ hợp đồng mới."],
    ["tom_cua_oc", "dong_vat", "Mơ thấy tôm / cua / ốc", ["con tom", "con cua", "bat cua", "con oc"], ["31", "71", "40", "80", "65"], ["371", "480"], "Lộc ăn uống, tụ họp bạn bè hoặc gỡ rối được việc tưởng chừng bế tắc."],
    ["dia_can", "dong_vat", "Mơ thấy đỉa bám chân", ["con dia", "dia bam", "dia can"], ["43", "34", "05"], ["343", "434"], "Có người đang nhờ vả hoặc bám theo lợi ích của bạn; nên rạch ròi tài chính."],

    // 2. CON NGƯỜI & GIA ĐÌNH
    ["nguoi_chet_song_lai", "con_nguoi", "Mơ thấy người chết / người thân đã khuất", ["nguoi chet", "nguoi da khuat", "nguoi mat", "gap nguoi chet", "noi chuyen voi nguoi chet", "nguoi chet song lai"], ["03", "43", "83", "75", "26"], ["403", "843", "775"], "Sự tưởng nhớ gia tiên; dân gian quan niệm người khuất về báo mộng che chở bình an."],
    ["bo_me", "con_nguoi", "Mơ thấy bố mẹ / ông bà", ["bo me", "cha me", "thay me", "thay bo", "ong ba"], ["20", "60", "21", "61", "79"], ["260", "621"], "Nhắc nhở hướng về gia đình, sum họp và nhận phúc ấm từ đấng sinh thành."],
    ["em_be", "con_nguoi", "Mơ thấy trẻ con / em bé sơ sinh", ["em be", "tre con", "tre so sinh", "be em be", "em be cuoi"], ["09", "11", "22", "46"], ["109", "211"], "Khởi đầu thuần khiết, dự án mới hoặc ý tưởng sáng tạo sắp đơm hoa."],
    ["ba_bau_sinh_con", "con_nguoi", "Mơ thấy có bầu / bà bầu / sinh con", ["ba bau", "co bau", "mang thai", "sinh con", "de con"], ["09", "29", "39", "10"], ["209", "939"], "Điềm báo cát tường về tài lộc sinh sôi và kế hoạch mới thành hình."],
    ["nguoi_yeu_cu", "con_nguoi", "Mơ thấy người yêu cũ", ["nguoi yeu cu", "nyc", "gap lai nguoi yeu cu"], ["64", "74", "47"], ["464", "774"], "Hoài niệm cảm xúc cũ; nhắc bạn khép lại quá khứ để trân trọng hiện tại."],
    ["dam_cuoi", "con_nguoi", "Mơ thấy đám cưới / kết hôn", ["dam cuoi", "ket hon", "lay chong", "lay vo", "mac ao cuoi"], ["02", "26", "62", "47"], ["226", "662"], "Bước chuyển giai đoạn mới, ký kết hợp tác hoặc cam kết quan trọng."],
    ["dam_ma", "con_nguoi", "Mơ thấy đám ma / đám tang", ["dam ma", "dam tang", "tang le", "xe tang"], ["34", "35", "36", "73"], ["335", "736"], "Sinh dữ tử lành: kết thúc chuỗi ngày trì trệ để mở ra vận may tài chính mới."],
    ["cai_nhau_danh_nhau", "con_nguoi", "Mơ thấy cãi nhau / đánh nhau", ["cai nhau", "danh nhau", "xo xat", "bi danh", "chui nhau"], ["03", "07", "59", "37", "73"], ["307", "737"], "Giải tỏa áp lực tâm lý tích tụ; ngoài đời thực dễ đạt thỏa thuận sau tranh luận."],
    ["khoc", "con_nguoi", "Mơ thấy mình khóc / người khác khóc", ["khoc", "minh khoc", "khoc to", "nuoc mat"], ["85", "87", "58"], ["885", "587"], "Khóc trong mơ là điềm vui ngoài đời: trút bỏ muộn phiền và đón tin mừng."],
    ["cuoi_vui", "con_nguoi", "Mơ thấy cười nói vui vẻ", ["cuoi", "cuoi to", "vui ve"], ["14", "52", "38"], ["514", "338"], "Tinh thần lạc quan nhưng cần giữ sự tập trung để không chủ quan trong công việc."],
    ["rung_rang", "con_nguoi", "Mơ thấy rụng răng / gãy răng", ["rung rang", "gay rang", "nho rang", "me rang"], ["31", "32", "52", "62"], ["331", "532"], "Phản ánh lo âu về sức khỏe hoặc sự thay đổi giai đoạn sống; nên chăm sóc bản thân và người thân."],
    ["cat_toc", "con_nguoi", "Mơ thấy cắt tóc / rụng tóc", ["cat toc", "rung toc", "goi dau", "nhuom toc"], ["82", "83", "85", "89"], ["882", "889"], "Làm mới hình ảnh, cắt bỏ rắc rối cũ để đón năng lượng tích cực."],
    ["ban_cu", "con_nguoi", "Mơ thấy gặp lại bạn cũ / thầy cô", ["ban cu", "ban hoc", "thay co", "gap ban"], ["38", "83", "63", "52"], ["383", "663"], "Sắp có người quen kết nối lại mang theo thông tin hữu ích."],
    ["dan_ong_phu_nu", "con_nguoi", "Mơ thấy người lạ (đàn ông / phụ nữ)", ["nguoi la", "dan ong la", "phu nu la", "co gai dep"], ["28", "82", "38", "78"], ["282", "738"], "Gặp gỡ đối tác hoặc mối nhân duyên bất ngờ trong thời gian tới."],
    ["om_hon", "con_nguoi", "Mơ thấy ôm hôn / tỏ tình", ["om hon", "hon nhau", "to tinh", "yeu nhau"], ["00", "84", "48", "75"], ["484", "848"], "Tình cảm thăng hoa, nhận được sự đồng cảm và ủng hộ từ người xung quanh."],
    ["bi_ruot_duoi", "con_nguoi", "Mơ thấy bị rượt đuổi / chạy trốn", ["bi duoi", "ruot duoi", "chay tron", "tron chay"], ["94", "83", "38", "15"], ["894", "383"], "Đang chịu deadline hoặc áp lực quyết định; đối diện trực tiếp sẽ giải quyết rất nhanh."],
    ["di_benh_vien", "con_nguoi", "Mơ thấy bị ốm / đi bệnh viện / bác sĩ", ["bi om", "benh vien", "bac si", "uong thuoc"], ["58", "85", "45"], ["558", "445"], "Cơ thể nhắc nhở nghỉ ngơi điều độ, đồng thời báo hiệu vấn đề khó sắp được chữa lành."],

    // 3. TIỀN VÀNG & ĐỒ VẬT
    ["tien_chung", "tai_loc", "Mơ thấy tiền / đếm tiền", ["thay tien", "nhieu tien", "dem tien", "tien mat", "to tien"], ["52", "82", "62", "02"], ["552", "882"], "Khát vọng và cơ hội tài chính rõ nét; dòng tiền sắp có sự luân chuyển tích cực."],
    ["nhat_duoc_tien", "tai_loc", "Mơ thấy nhặt được tiền / ví tiền", ["nhat duoc tien", "luom duoc tien", "nhat vi", "vi tien"], ["01", "76", "67", "68"], ["668", "776"], "Vận may bất ngờ, dễ nhận thưởng, hoa hồng hoặc tìm lại được cơ hội bỏ lỡ."],
    ["mat_tien_trom", "tai_loc", "Mơ thấy mất tiền / bị ăn trộm", ["mat tien", "an trom", "bi trom", "mat vi", "mat do"], ["01", "05", "90", "71"], ["105", "771"], "Của đi thay người trong mơ thường đảo chiều thành điềm giữ được tài sản và cảnh giác kịp thời."],
    ["cho_vay_tra_no", "tai_loc", "Mơ thấy trả nợ / được cho tiền", ["duoc cho tien", "tra no", "vay tien", "doi no"], ["88", "68", "56"], ["688", "556"], "Giải tỏa gánh nặng tài chính, có quý nhân hỗ trợ nguồn vốn."],
    ["tien_le_tien_xu", "tai_loc", "Mơ thấy tiền lẻ / tiền xu / đô la", ["tien le", "tien xu", "tien do", "ngoai te", "tien 500", "500 nghin"], ["50", "03", "86", "56"], ["550", "886"], "Tích tiểu thành đại; chú ý các khoản lợi nhuận nhỏ nhưng đều đặn."],
    ["vang_bac", "tai_loc", "Mơ thấy vàng / nhẫn vàng / dây chuyền vàng", ["thay vang", "nhat duoc vang", "mua vang", "nhan vang", "day chuyen vang", "thoi vang"], ["18", "24", "79", "99", "39"], ["779", "999", "339"], "Biểu tượng phú quý và chữ tín; thuận lợi cho tích sản và đầu tư giá trị thực."],
    ["kim_cuong_da_quy", "tai_loc", "Mơ thấy kim cương / ngọc / trang sức", ["kim cuong", "da quy", "ngoc trai", "trang suc"], ["36", "63", "78"], ["363", "678"], "Giá trị bản thân được công nhận, đạt thành tựu nổi bật."],
    ["trung_so", "tai_loc", "Mơ thấy vé số / trúng số độc đắc", ["trung so", "ve so", "mua ve so", "trung doc dac", "xo so"], ["86", "68", "08", "28"], ["686", "868"], "Tâm lý kỳ vọng may mắn; nên hành động có kế hoạch và quản lý vốn tỉnh táo."],
    ["dien_thoai", "tai_loc", "Mơ thấy điện thoại / vỡ điện thoại / mất điện thoại", ["dien thoai", "vo dien thoai", "mat dien thoai", "goi dien"], ["49", "53", "77", "17"], ["777", "549"], "Sắp nhận cuộc gọi hoặc tin nhắn quan trọng kết nối công việc."],
    ["dong_ho", "tai_loc", "Mơ thấy đồng hồ", ["dong ho", "deo dong ho"], ["25", "52", "95"], ["525", "952"], "Nhắc nhở thời điểm vàng đã điểm, cần đúng tiến độ và dứt khoát."],
    ["quan_ao_giay_dep", "tai_loc", "Mơ thấy quần áo mới / giày dép", ["quan ao", "mac ao moi", "mua quan ao", "giay dep", "mat dep"], ["06", "54", "09", "33", "81"], ["554", "333"], "Thay áo mới đón vận mới, cải thiện vị thế giao tiếp xã hội."],
    ["chia_khoa", "tai_loc", "Mơ thấy chìa khóa / ổ khóa", ["chia khoa", "mat chia khoa", "mo khoa"], ["58", "85", "69"], ["558", "669"], "Tìm ra lời giải then chốt cho bài toán hóc búa bấy lâu."],
    ["an_uong_tiec", "tai_loc", "Mơ thấy ăn cỗ / ăn tiệc / hoa quả", ["an co", "an tiec", "an com", "hoa qua", "trai cay"], ["69", "96", "84", "48"], ["696", "848"], "Lộc khẩu phúc, giao lưu mở rộng nhân mạch tốt đẹp."],

    // 4. NƯỚC, LỬA & HIỆN TƯỢNG
    ["lua_chay", "thien_nhien", "Mơ thấy lửa / cháy nhà / đám cháy lớn", ["thay lua", "chay nha", "dam chay", "lua chay", "chay to"], ["07", "27", "67", "87"], ["227", "667", "887"], "Hỏa sinh Thổ, lửa rực sáng báo hiệu nhiệt huyết bùng nổ và tài vận hưng thịnh."],
    ["nuoc_lu_ngap", "thien_nhien", "Mơ thấy nước dâng / lũ lụt / nước ngập vào nhà", ["nuoc lu", "nuoc ngap", "lu lut", "nuoc vao nha", "nuoc dang", "thay nuoc"], ["16", "61", "66", "06", "50"], ["666", "161"], "Tiền vào như nước: nước trong/dâng đều là điềm tài lộc dồi dào đổ về."],
    ["boi_loi_song_bien", "thien_nhien", "Mơ thấy bơi lội / tắm sông / biển lớn", ["boi loi", "tam song", "bien", "song bien", "cheo thuyen"], ["58", "85", "25", "68"], ["558", "268"], "Vượt sóng ra khơi, tầm nhìn mở rộng và thích nghi xuất sắc với môi trường mới."],
    ["nga_xuong_nuoc", "thien_nhien", "Mơ thấy ngã xuống nước / đuối nước", ["nga xuong nuoc", "roi xuong gieng", "duoi nuoc", "chim"], ["07", "16", "64", "54"], ["516", "654"], "Nhắc nhở giữ bình tĩnh trước biến động cảm xúc, sẽ có người đưa tay giúp đỡ."],
    ["mua_bao_sam_set", "thien_nhien", "Mơ thấy trời mưa / bão / sấm sét", ["troi mua", "mua to", "sam set", "set danh", "bao to"], ["08", "68", "78", "30", "55"], ["668", "778"], "Cơn mưa gột rửa khó khăn cũ, sau mưa trời lại sáng và công việc khởi sắc."],
    ["mau_chay_mau", "thien_nhien", "Mơ thấy máu / chảy máu", ["thay mau", "chay mau", "mau do", "dut tay"], ["08", "19", "29", "69"], ["229", "669", "119"], "Sắc đỏ sinh khí mạnh, trong sổ mơ dân gian báo hiệu vận đỏ và năng lượng dồi dào."],
    ["bay_tren_troi", "thien_nhien", "Mơ thấy mình biết bay / bay lên trời", ["biet bay", "bay len troi", "lo lung"], ["88", "08", "78"], ["888", "788"], "Khát vọng bứt phá giới hạn, dễ đạt bước tiến vượt bậc trong sự nghiệp."],
    ["nga_te_roi", "thien_nhien", "Mơ thấy bị ngã / rơi từ trên cao", ["bi nga", "roi tu tren cao", "truot chan", "nga cau thang"], ["16", "61", "66", "38"], ["616", "666"], "Phản xạ cơ thể khi căng thẳng; nhắc bạn kiểm tra kỹ các bước trước khi ký kết."],
    ["mat_troi_mat_trang", "thien_nhien", "Mơ thấy mặt trời / mặt trăng / ngôi sao", ["mat troi", "mat trang", "ngoi sao", "cau vong"], ["37", "77", "01", "18"], ["377", "118"], "Quang minh chính đại, hướng đi hiện tại rất sáng sủa và đúng đắn."],
    ["cay_coi_hoa", "thien_nhien", "Mơ thấy hoa nở / cây kết trái / rừng xanh", ["hoa no", "bong hoa", "cay sai qua", "hai qua", "trong cay"], ["39", "79", "49", "84"], ["379", "739"], "Phúc lộc đơm hoa kết trái, gia đình hòa thuận vui vầy."],
    ["phan_nha_ve_sinh", "thien_nhien", "Mơ thấy phân / chất bẩn", ["thay phan", "dam phai phan", "nha ve sinh"], ["31", "63", "86", "98"], ["686", "998"], "Trong dân gian đây là giấc mơ trái ngược mang điềm đại tài lộc bất ngờ."],

    // 5. XE CỘ & CÔNG VIỆC
    ["xe_may", "xe_co_viec", "Mơ thấy xe máy / đi xe máy / mất xe máy", ["xe may", "di xe may", "mat xe may", "mua xe may", "hong xe"], ["42", "47", "72", "28", "82"], ["442", "282"], "Phương tiện mưu sinh; mua xe là tiến bước mới, mất xe nhắc bảo quản tài sản."],
    ["o_to", "xe_co_viec", "Mơ thấy ô tô / lái xe hơi", ["o to", "xe hoi", "lai o to", "mua o to", "xe tai", "xe khach"], ["08", "82", "92", "40"], ["882", "992"], "Sự nghiệp tăng tốc ổn định, vị thế tài chính được nâng tầm."],
    ["tai_nan_xe", "xe_co_viec", "Mơ thấy tai nạn giao thông", ["tai nan", "tai nan giao thong", "dam xe", "nga xe"], ["00", "07", "70", "46"], ["700", "446"], "Lời nhắc đi đứng cẩn thận và tránh quyết định nóng vội trong ngày."],
    ["bien_so_xe", "xe_co_viec", "Mơ thấy nhìn rõ biển số xe", ["bien so", "bien so xe"], ["68", "86", "29", "92"], ["668", "886"], "Tín hiệu số học trực quan từ tiềm thức (hệ thống tự động tách thêm số bạn nhập)."],
    ["may_bay_tau_hoa", "xe_co_viec", "Mơ thấy máy bay / tàu hỏa / tàu thủy", ["may bay", "di may bay", "tau hoa", "tau thuy"], ["17", "71", "74", "38"], ["717", "338"], "Kế hoạch quy mô lớn, xuất hành đi xa hoặc làm việc với đối tác ngoài tỉnh/quốc tế."],
    ["xay_nha_mua_nha", "xe_co_viec", "Mơ thấy xây nhà / mua nhà mới / sửa nhà", ["xay nha", "mua nha", "nha moi", "sua nha", "chuyen nha", "ngoi nha"], ["14", "16", "68", "86", "24"], ["168", "686"], "An cư lạc nghiệp: nền móng tài chính gia đình ngày càng vững chãi."],
    ["nha_sap_do", "xe_co_viec", "Mơ thấy sập nhà / dột mái nhà", ["sap nha", "nha do", "nha dot"], ["55", "59", "95"], ["559", "955"], "Nhắc nhở củng cố lại kế hoạch hoặc quan tâm chia sẻ nhiều hơn với người nhà."],
    ["di_thi_di_hoc", "xe_co_viec", "Mơ thấy đi thi / đi học / điểm cao", ["di thi", "lam bai thi", "di hoc", "truong hoc", "diem 10"], ["62", "17", "71", "10"], ["662", "710"], "Đang đứng trước kỳ sát hạch năng lực thực tế; chuẩn bị kỹ sẽ đạt kết quả tốt."],
    ["thang_chuc_sep", "xe_co_viec", "Mơ thấy sếp / thăng chức / tăng lương", ["gap sep", "thang chuc", "tang luong", "nhan thuong", "xin viec"], ["39", "79", "56", "99"], ["379", "799"], "Nỗ lực chuyên môn sắp được ghi nhận xứng đáng."],
    ["di_du_lich", "xe_co_viec", "Mơ thấy đi du lịch / leo núi", ["du lich", "di choi xa", "leo nui", "len dinh nui"], ["44", "78", "87"], ["444", "787"], "Tâm trí cần không gian sáng tạo mới; leo lên đỉnh núi là chinh phục mục tiêu thành công."],

    // 6. TÂM LINH & ĐIỀM BÁO
    ["phat_chua", "tam_linh", "Mơ thấy Đức Phật / Bồ Tát / đi lễ chùa", ["duc phat", "phat", "quan am", "bo tat", "di chua", "ngoi chua", "thap huong"], ["57", "75", "51", "99"], ["557", "775", "999"], "Tâm hồn thanh tịnh, thiện duyên che chở tai qua nạn khỏi, vạn sự cát lành."],
    ["than_tai_ong_dia", "tam_linh", "Mơ thấy Thần Tài / Ông Địa", ["than tai", "ong dia", "ban tho than tai"], ["39", "79", "38", "78"], ["339", "779", "378"], "Cặp số Thần Tài (39-79) & Ông Địa (38-78) kinh điển, báo hiệu vượng khí kinh doanh."],
    ["ban_tho_nhang", "tam_linh", "Mơ thấy bàn thờ gia tiên / bát hương cháy", ["ban tho", "bat huong", "bat nhang", "cung gio", "le cung"], ["15", "46", "37", "73"], ["446", "373"], "Nhắc nhở chăm chút hương khói gia tiên, gia đạo được phù hộ độ trì."],
    ["quan_tai", "tam_linh", "Mơ thấy quan tài / tiểu sành", ["quan tai", "hom", "cai quan", "boc mo", "ngoi mo"], ["06", "26", "56", "99"], ["206", "556"], "Quan tài (Thăng quan phát tài): biểu tượng cổ truyền rất mạnh về lộc tài và thăng tiến."],
    ["ma_quy_ac_mong", "tam_linh", "Mơ thấy ma quỷ / bóng đè / ác mộng", ["thay ma", "ma duoi", "bong de", "ac mong", "quy"], ["72", "85", "32", "02"], ["772", "885"], "Do cơ thể mệt mỏi hoặc ngủ sai tư thế; giữ tinh thần thư thái mọi lo lắng sẽ tan biến."],
    ["nha_tho_chua", "tam_linh", "Mơ thấy nhà thờ / cầu nguyện", ["nha tho", "cau nguyen", "chua giesu", "thanh gia"], ["44", "45", "77"], ["445", "777"], "Đức tin và sự bình an nội tâm dẫn lối cho quyết định sáng suốt."],
  ];

  function normalizeVnText(text) {
    if (!text) return "";
    return String(text)
      .toLowerCase()
      .replace(/đ/g, "d")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  const DREAM_DICTIONARY = RAW_DREAM_ENTRIES.map(
    ([id, category, title, keywords, numbers_2d, numbers_3d, meaning]) => ({
      id,
      category,
      category_label: DREAM_CATEGORIES[category] || category,
      title,
      keywords,
      norm_keywords: keywords.map(normalizeVnText),
      numbers_2d,
      numbers_3d,
      meaning,
    })
  );

  let _memConfig = {
    gemini_api_key: "",
    gemini_model: DEFAULT_GEMINI_MODEL,
    history: [],
  };

  function loadDreamConfig() {
    try {
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            gemini_api_key: String(parsed.gemini_api_key || "").trim(),
            gemini_model: sanitizeGeminiModelId(parsed.gemini_model),
            history: Array.isArray(parsed.history)
              ? parsed.history.slice(0, 15)
              : [],
          };
        }
      }
    } catch (_e) {}
    return { ..._memConfig, history: _memConfig.history.slice(0, 15) };
  }

  function saveDreamApiSettings(apiKey, modelName) {
    const cfg = loadDreamConfig();
    cfg.gemini_api_key = String(apiKey || "").trim();
    cfg.gemini_model = sanitizeGeminiModelId(modelName);
    _memConfig = cfg;
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
      }
    } catch (_e) {}
    return cfg;
  }

  function appendDreamHistory(entry) {
    const cfg = loadDreamConfig();
    cfg.history = [entry, ...(cfg.history || [])].slice(0, 15);
    _memConfig = cfg;
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
      }
    } catch (_e) {}
    return cfg.history;
  }

  function searchDreamDictionary(query = "", category = "all", limit = 30) {
    const qNorm = normalizeVnText(query);
    const catKey = DREAM_CATEGORIES[category] ? category : "all";
    const scored = [];

    for (let idx = 0; idx < DREAM_DICTIONARY.length; idx++) {
      const entry = DREAM_DICTIONARY[idx];
      if (catKey !== "all" && entry.category !== catKey) continue;
      if (!qNorm) {
        scored.push([1.0, -idx, entry]);
        continue;
      }
      let bestSc = 0.0;
      const paddedQ = ` ${qNorm} `;
      const titleNorm = normalizeVnText(entry.title);
      if (
        entry.numbers_2d.includes(qNorm) ||
        entry.numbers_3d.includes(qNorm)
      ) {
        bestSc = Math.max(bestSc, 9.5);
      }
      if (titleNorm.includes(qNorm)) {
        bestSc = Math.max(bestSc, 7.0 + Math.min(2.0, qNorm.length * 0.15));
      }
      for (const kw of entry.norm_keywords) {
        if (!kw) continue;
        if (paddedQ.includes(` ${kw} `)) {
          const wCnt = kw.split(" ").length;
          bestSc = Math.max(bestSc, 5.0 + 2.2 * wCnt + kw.length * 0.08);
        } else if (
          qNorm.includes(kw) ||
          (qNorm.length >= 3 && kw.includes(qNorm))
        ) {
          bestSc = Math.max(bestSc, 3.2 + kw.length * 0.05);
        }
      }
      if (bestSc > 0) scored.push([bestSc, -idx, entry]);
    }

    scored.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    return scored.slice(0, limit).map((x) => x[2]);
  }

  function extractExplicitNumbers(dreamText) {
    const nums2d = [];
    const nums3d = [];
    const matches = String(dreamText || "").match(/\d{2,5}/g) || [];
    for (const tok of matches) {
      const s2 = tok.slice(-2);
      if (!nums2d.includes(s2)) nums2d.push(s2);
      const rev2 = s2[1] + s2[0];
      if (rev2 !== s2 && !nums2d.includes(rev2)) nums2d.push(rev2);
      if (tok.length >= 3) {
        const s3 = tok.slice(-3);
        if (!nums3d.includes(s3)) nums3d.push(s3);
      }
    }
    return { nums2d: nums2d.slice(0, 6), nums3d: nums3d.slice(0, 4) };
  }

  function analyzeDreamOffline(
    dreamText,
    lotoRes = null,
    spRep = null,
    bridgeRep = null,
    extraAi2d = null,
    extraAi3d = null
  ) {
    const cleanText = String(dreamText || "").trim();
    const qNorm = normalizeVnText(cleanText);
    const paddedQ = ` ${qNorm} `;

    const matchedScored = [];
    if (qNorm) {
      for (let idx = 0; idx < DREAM_DICTIONARY.length; idx++) {
        const entry = DREAM_DICTIONARY[idx];
        let sc = 0.0;
        for (const kw of entry.norm_keywords) {
          if (!kw) continue;
          if (paddedQ.includes(` ${kw} `)) {
            const wCnt = kw.split(" ").length;
            sc = Math.max(sc, 4.0 + 2.4 * wCnt + kw.length * 0.08);
          } else if (kw.length >= 4 && qNorm.includes(kw)) {
            sc = Math.max(sc, 2.5 + kw.length * 0.05);
          }
        }
        if (sc > 0) matchedScored.push([sc, -idx, entry]);
      }
      matchedScored.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    }

    const matchedEntries = matchedScored.slice(0, 5).map((x) => x[2]);
    const { nums2d: exp2d, nums3d: exp3d } = extractExplicitNumbers(cleanText);

    const spMap = {};
    const loai36Set = new Set((spRep && spRep.loai_36) || []);
    const top3Cham = new Set(
      ((spRep && spRep.top_cham) || []).slice(0, 3).map((x) =>
        String(Array.isArray(x) ? x[0] : x.digit)
      )
    );
    const top4Tong = new Set(
      ((spRep && spRep.top_tong) || []).slice(0, 4).map((x) =>
        Number(Array.isArray(x) ? x[0] : x.tong)
      )
    );
    let targetDate = (spRep && spRep.target_date) || (lotoRes && lotoRes.target_date) || "Hôm nay";
    let targetStation = (spRep && spRep.target_station) || (lotoRes && lotoRes.target_station) || "Miền Bắc";

    if (spRep && Array.isArray(spRep.ranked_100)) {
      for (const it of spRep.ranked_100) spMap[String(it.number)] = it;
    }
    const lotoMap = {};
    if (lotoRes && Array.isArray(lotoRes.predictions)) {
      for (const p of lotoRes.predictions) lotoMap[String(p.number)] = p;
    }

    const danCauDeSet = new Set(
      (bridgeRep && bridgeRep.synthesized_dan_cau_de) || []
    );
    const topCauLoSet = new Set();
    if (bridgeRep && Array.isArray(bridgeRep.loto_song_thu_bridges)) {
      for (const br of bridgeRep.loto_song_thu_bridges.slice(0, 5)) {
        const rawPn = br.predicted_numbers || br.predicted_today || "";
        const pnStr = Array.isArray(rawPn) ? rawPn.join(" ") : String(rawPn);
        const toks = pnStr.match(/\d{2}/g) || [];
        for (const tk of toks) topCauLoSet.add(tk);
      }
    }

    const candSources = {};
    const candDreamW = {};
    const cand3dList = exp3d.slice();

    const addSource = (num, lbl) => {
      if (!candSources[num]) candSources[num] = [];
      if (!candSources[num].includes(lbl)) candSources[num].push(lbl);
    };

    for (const ne of exp2d) {
      addSource(ne, "Số xuất hiện trong mơ");
      candDreamW[ne] = Math.max(candDreamW[ne] || 0.0, 1.35);
    }

    matchedScored.slice(0, 5).forEach(([scE, _neg, entry], rankE) => {
      const relW = Math.max(0.7, 1.25 - 0.11 * rankE) * Math.min(1.3, scE / 7.5);
      entry.numbers_2d.forEach((n2, posN) => {
        const s2 = String(n2).padStart(2, "0");
        addSource(s2, entry.title.replace(/^Mơ thấy\s+/i, ""));
        candDreamW[s2] = (candDreamW[s2] || 0.0) + relW * (1.0 - 0.08 * posN);
      });
      for (const n3 of entry.numbers_3d) {
        if (!cand3dList.includes(n3)) cand3dList.push(n3);
      }
    });

    if (Array.isArray(extraAi2d)) {
      extraAi2d.forEach((nAi, posAi) => {
        const s2 = String(nAi).padStart(2, "0").slice(-2);
        if (/^\d{2}$/.test(s2)) {
          addSource(s2, "AI Gemini giải mã");
          candDreamW[s2] = (candDreamW[s2] || 0.0) + Math.max(0.75, 1.22 - 0.07 * posAi);
        }
      });
    }
    if (Array.isArray(extraAi3d)) {
      for (const n3Ai of extraAi3d) {
        const s3 = String(n3Ai).padStart(3, "0").slice(-3);
        if (/^\d{3}$/.test(s3) && !cand3dList.includes(s3)) {
          cand3dList.unshift(s3);
        }
      }
    }

    let usedFallback = false;
    if (Object.keys(candDreamW).length === 0 && cleanText) {
      usedFallback = true;
      const srcStr = qNorm || cleanText;
      let hVal = 0;
      for (let i = 0; i < srcStr.length; i++) hVal += (i + 1) * srcStr.charCodeAt(i);
      const seedA = String(hVal % 100).padStart(2, "0");
      const seedB = seedA[1] + seedA[0];
      for (const sFb of [seedA, seedB]) {
        candSources[sFb] = ["Số linh cảm ngữ nghĩa (nên bấm Hỏi AI Gemini)"];
        candDreamW[sFb] = 0.8;
      }
      if (spRep && Array.isArray(spRep.ranked_100)) {
        for (const topIt of spRep.ranked_100.slice(0, 4)) {
          const sn = String(topIt.number);
          if (!candDreamW[sn]) {
            candSources[sn] = ["Hội tụ Động Cơ Đề V5 hôm nay"];
            candDreamW[sn] = 0.72;
          }
        }
      }
    }

    const rankedCandidates = Object.entries(candDreamW).map(([numStr, dW]) => {
      const spInfo = spMap[numStr];
      const deRank = spInfo ? Number(spInfo.rank) : 50;
      const deProb = spInfo ? Number(spInfo.probability) : 0.01;
      const deLift = spInfo ? Number(spInfo.lift) : 1.0;
      const bTags = spInfo && Array.isArray(spInfo.bridge_tags) ? spInfo.bridge_tags.slice() : [];

      if (danCauDeSet.has(numStr) && !bTags.includes("DànCầuĐề 16")) bTags.push("DànCầuĐề 16");
      if (topCauLoSet.has(numStr) && !bTags.includes("CầuLô Thông")) bTags.push("CầuLô Thông");
      if ((top3Cham.has(numStr[0]) || top3Cham.has(numStr[1])) && bTags.length < 5) {
        const chHit = top3Cham.has(numStr[0]) ? numStr[0] : numStr[1];
        const tc = `TopChạm ${chHit}`;
        if (!bTags.includes(tc)) bTags.push(tc);
      }
      const uTg = (parseInt(numStr[0], 10) + parseInt(numStr[1], 10)) % 10;
      if (top4Tong.has(uTg) && bTags.length < 6) {
        const tt = `TopTổng ${uTg}`;
        if (!bTags.includes(tt)) bTags.push(tt);
      }

      const loInfo = lotoMap[numStr];
      const loRank = loInfo ? Number(loInfo.rank) : 50;
      const loProb = loInfo ? Number(loInfo.probability) : 0.2377;
      const loCons = loInfo ? Number(loInfo.consensus_count) : 8;
      const inDead = loai36Set.has(numStr);

      const deComp = 28.0 * Math.min(1.65, deLift) + Math.max(0.0, (55 - deRank) * 0.28);
      const loComp = 16.0 * Math.min(1.45, loProb / 0.2377) + Math.max(0.0, (45 - loRank) * 0.18);
      const brComp = Math.min(18.0, bTags.length * 4.2);
      const drComp = Math.min(26.0, dW * 16.5);
      const deadPen = inDead ? -14.0 : 0.0;
      const confSc = Number(
        Math.max(12.0, Math.min(99.5, drComp + deComp + loComp + brComp + deadPen)).toFixed(1)
      );

      let badge = "📌 Tham Khảo Lót Nhẹ Theo Sổ Mơ";
      if (!inDead && deRank <= 20 && bTags.length >= 2) {
        badge = "🔥 Đại Cát: Trùng Top Đề V5 & Hội Tụ Cầu";
      } else if (!inDead && (deRank <= 36 || loRank <= 15)) {
        badge = "✅ Đẹp: Thuận Xác Suất & Cầu Hôm Nay";
      } else if (inDead && loRank <= 20) {
        badge = "⚡ Ưu Tiên Đánh Lô (Nằm Vùng Loại ĐB 36)";
      } else if (inDead) {
        badge = "⚠️ Cẩn Trọng Đề (Thuộc 36 Số Vùng Chết ĐB)";
      }

      return {
        number: numStr,
        dream_sources: candSources[numStr] || [],
        dream_score: Number(dW.toFixed(3)),
        de_rank: deRank,
        de_prob: deProb,
        de_lift: deLift,
        loto_rank: loRank,
        loto_prob: loProb,
        loto_consensus: loCons,
        bridge_count: bTags.length,
        bridge_tags: bTags,
        in_loai_36: inDead,
        confluence_score: confSc,
        verdict_badge: badge,
      };
    });

    rankedCandidates.sort(
      (a, b) =>
        b.confluence_score - a.confluence_score ||
        a.de_rank - b.de_rank ||
        a.loto_rank - b.loto_rank
    );

    const nonDead = rankedCandidates.filter((c) => !c.in_loai_36).map((c) => c.number);
    const allNums = rankedCandidates.map((c) => c.number);
    const btDe = nonDead[0] || allNums[0] || "68";
    const stDe = (nonDead.length >= 2 ? nonDead.slice(0, 2) : allNums.slice(0, 2));
    if (stDe.length === 0) stDe.push("68", "86");
    else if (stDe.length === 1) {
      const rev = stDe[0][1] + stDe[0][0];
      stDe.push(rev !== stDe[0] ? rev : "86");
    }

    const byLoto = rankedCandidates.slice().sort((a, b) => b.loto_prob - a.loto_prob || a.loto_rank - b.loto_rank);
    const stLo = byLoto.slice(0, 2).map((c) => c.number);
    if (stLo.length === 0) stLo.push(...stDe);
    else if (stLo.length === 1) {
      const rev = stLo[0][1] + stLo[0][0];
      stLo.push(rev !== stLo[0] ? rev : "68");
    }

    const danHoiTu = (nonDead.length >= 4 ? nonDead.slice(0, 6) : allNums.slice(0, 6));
    if (!danHoiTu.length) danHoiTu.push(...stDe);

    const cangDigits = Array.from(top3Cham);
    for (const cd of (cangDigits.length ? cangDigits.slice(0, 2) : ["6", "8"])) {
      const g3 = `${cd}${btDe}`;
      if (!cand3dList.includes(g3)) cand3dList.push(g3);
    }
    const baCang = cand3dList.slice(0, 6);

    const lines = [];
    if (matchedEntries.length > 0) {
      lines.push("📖 GIẢI MÃ SỔ MƠ DÂN GIAN:");
      for (const ent of matchedEntries.slice(0, 3)) {
        lines.push(
          `• ${ent.title} → Bộ số: [${ent.numbers_2d.join(", ")}]. ${ent.meaning}`
        );
      }
    } else if (usedFallback) {
      lines.push(
        "💡 Giấc mơ tự do chưa khớp từ khóa cố định trong Sổ Mơ Dân Gian. Hãy gắn Gemini API Key và bấm [✨ Giải Mã AI Gemini] để AI luận giải chuyên sâu!"
      );
    }
    if (exp2d.length > 0) {
      lines.push(`🔢 Số xuất hiện trực tiếp trong lời kể: ${exp2d.join(", ")}.`);
    }
    if (rankedCandidates.length > 0) {
      const topC = rankedCandidates[0];
      const brTxt = topC.bridge_tags.length ? topC.bridge_tags.join(", ") : "Ổn định";
      lines.push(
        `\n🌉 ĐỐI CHIẾU 15 THUẬT TOÁN GIẢI ĐB V5 & CẦU (${targetDate} - Đài ${targetStation}):\n` +
          `• Bạch thủ Đề Mơ hội tụ: [${btDe}] (Điểm ${topC.confluence_score}/100 | Hạng ĐB #${topC.de_rank}, XS ${(topC.de_prob * 100).toFixed(2)}% | Cầu: ${brTxt}).\n` +
          `• Song thủ Đề Mơ: ${stDe.join(" - ")} | Song thủ Lô Mơ: ${stLo.join(" - ")}\n` +
          `• Dàn Mơ kết hợp Cầu: ${danHoiTu.join(", ")} | 3 Càng: ${baCang.join(", ")}`
      );
    }

    return {
      dream_text: cleanText,
      target_date: targetDate,
      target_station: targetStation,
      matched_entries: matchedEntries,
      explicit_numbers_2d: exp2d,
      explicit_numbers_3d: exp3d,
      ranked_candidates: rankedCandidates,
      bach_thu_de_mo: btDe,
      song_thu_de_mo: stDe,
      song_thu_lo_mo: stLo,
      dan_mo_hoi_tu: danHoiTu,
      ba_cang_goi_y: baCang,
      offline_summary_text: lines.join("\n"),
      ai_response_text: "",
      ai_model_used: "",
    };
  }

  function parseGeminiDreamJsonFooter(aiText) {
    if (!aiText) return { cleanText: "", meta: {} };
    let cleaned = String(aiText).trim();
    let meta = {};
    const m = cleaned.match(/```json\s*(\{[\s\S]*?\})\s*```/);
    if (m) {
      try {
        meta = JSON.parse(m[1]);
        cleaned = (cleaned.slice(0, m.index) + cleaned.slice(m.index + m[0].length)).trim();
      } catch (_e) {}
    } else {
      const lines = cleaned.split(/\r?\n/);
      const last = lines[lines.length - 1].trim();
      if (last.startsWith("{") && last.endsWith("}")) {
        try {
          meta = JSON.parse(last);
          cleaned = lines.slice(0, -1).join("\n").trim();
        } catch (_e) {}
      }
    }
    return { cleanText: cleaned, meta };
  }

  function buildGeminiDreamPrompt(dreamText, offlineRes, lotoRes, spRep) {
    const matchedLines = (offlineRes.matched_entries || [])
      .slice(0, 4)
      .map(
        (e) =>
          `- ${e.title}: 2 số [${e.numbers_2d.join(", ")}], 3 càng [${e.numbers_3d.join(", ")}] (${e.meaning})`
      );
    const matchedBlock = matchedLines.length
      ? matchedLines.join("\n")
      : "- Chưa có mục trùng khớp trực tiếp trong từ điển tĩnh (hãy suy luận sâu từ biểu tượng giấc mơ).";

    let spCtx = "";
    if (spRep && Array.isArray(spRep.ranked_100)) {
      const top12De = spRep.ranked_100
        .slice(0, 12)
        .map(
          (x) =>
            `${x.number}(${(x.probability * 100).toFixed(2)}%, cầu:${x.bridge_count || 0})`
        )
        .join(", ");
      const topCh = (spRep.top_cham || [])
        .slice(0, 4)
        .map((x) => (Array.isArray(x) ? x[0] : x.digit))
        .join(", ");
      const topTg = (spRep.top_tong || [])
        .slice(0, 4)
        .map((x) => (Array.isArray(x) ? x[0] : x.tong))
        .join(", ");
      const topBo = (spRep.top_bo || [])
        .slice(0, 4)
        .map((x) => (Array.isArray(x) ? x[0] : x.bo))
        .join(", ");
      const loaiSample = (spRep.loai_36 || []).slice(0, 18).join(", ");
      spCtx =
        `- Kỳ dự báo: ${offlineRes.target_date} (Đài ${offlineRes.target_station})\n` +
        `- Top 12 Giải Đặc Biệt V5 (15 thuật toán + Siêu tổ hợp Hedge & Borda): ${top12De}\n` +
        `- Chạm mạnh hôm nay: Chạm ${topCh} | Tổng mạnh: Tổng ${topTg} | Bộ mạnh: Bộ ${topBo}\n` +
        `- Một số con thuộc vùng chết Loại 36 ĐB cần tránh đánh Đề: ${loaiSample}`;
    }

    let loCtx = "";
    if (lotoRes && Array.isArray(lotoRes.predictions)) {
      const top10Lo = lotoRes.predictions
        .slice(0, 10)
        .map((p) => `${p.number}(${(p.probability * 100).toFixed(1)}%)`)
        .join(", ");
      loCtx = `- Top 10 Lô tô 27 giải (16 thuật toán): ${top10Lo}`;
    }

    return (
      "Bạn là chuyên gia giải mã giấc mơ văn hóa phương Đông - Sổ Mơ Dân Gian Việt Nam kết hợp chuyên gia phân tích xác suất thống kê Xổ Số Miền Bắc (XSMB).\n\n" +
      `NGƯỜI DÙNG KỂ GIẤC MƠ:\n"""${String(dreamText || "").trim()}"""\n\n` +
      `DỮ LIỆU SỔ MƠ TRUYỀN THỐNG THAM CHIẾU:\n${matchedBlock}\n\n` +
      `DỮ LIỆU ĐỊNH LƯỢNG & CẦU XSMB HÔM NAY:\n${spCtx}\n${loCtx}\n\n` +
      "Hãy trả lời bằng tiếng Việt rõ ràng, súc tích theo đúng 4 mục:\n" +
      "🔮 1. Ý nghĩa giấc mơ & Điềm báo tâm lý - dân gian.\n" +
      "🔢 2. Luận giải các con số gắn với tình tiết giấc mơ (2 số & 3 càng).\n" +
      "🌉 3. Đối chiếu hội tụ với 15 thuật toán Giải Đặc Biệt V5 & Cầu hôm nay (chỉ rõ số mơ nào trùng Chạm/Tổng/Bộ/Top xác suất và số nào vướng vùng chết).\n" +
      "🎯 4. Chốt bộ số tham khảo tối ưu: Bạch thủ Đề mơ, Song thủ Đề, Song thủ Lô, Dàn lót và 3 Càng.\n\n" +
      "Ở cuối câu trả lời, bắt buộc đính kèm 1 khối JSON theo mẫu:\n" +
      "```json\n" +
      '{"numbers_2d":["68","86"],"numbers_3d":["668","886"],"bach_thu_de":"68","song_thu_lo":["68","86"]}\n' +
      "```"
    );
  }

  function scoreDiscoveredGeminiModel(mid) {
    const low = mid.toLowerCase();
    if (low.startsWith("gemma-")) {
      const mg = low.match(/gemma-(\d+).*?(\d+)b/);
      const gMaj = mg ? parseInt(mg[1], 10) : 3;
      const gSize = mg ? parseInt(mg[2], 10) : 12;
      const speedRank = 30 - Math.abs(12 - gSize);
      return 2 * 1000000 + 100000 + gMaj * 1000 + speedRank;
    }
    const m = low.match(/gemini-(\d+)(?:\.(\d+))?/);
    const major = m ? parseInt(m[1], 10) : low.includes("latest") ? 99 : 0;
    const minor = m && m[2] ? parseInt(m[2], 10) : 0;
    const isPreview = /exp|preview|tuning|alpha|beta/.test(low);
    const isCanonical = /^gemini-(\d+(\.\d+)?-)?flash(-lite)?(-latest)?$/.test(low);
    let tier = 2;
    if (low.includes("lite")) {
      tier = isPreview ? 3 : isCanonical ? 6 : 4;
    } else if (low.includes("flash")) {
      tier = isPreview ? 3 : isCanonical ? 5 : 4;
    } else if (low.includes("pro")) {
      tier = 1;
    }
    return tier * 1000000 + (isPreview ? 0 : 100000) + major * 1000 + minor;
  }

  async function discoverAvailableGeminiModels(apiKey, forceRefresh = false) {
    const cleanKey = String(apiKey || "").trim();
    if (!cleanKey) return [];
    const cacheK = `${cleanKey.slice(0, 12)}:${cleanKey.length}`;
    if (!forceRefresh && DISCOVERED_MODELS_CACHE.has(cacheK)) {
      return DISCOVERED_MODELS_CACHE.get(cacheK).slice();
    }
    const excluded = [
      "embedding",
      "imagen",
      "veo",
      "tts",
      "aqa",
      "audio",
      "robotics",
      "computer-use",
      "image",
      "learnlm",
      "thinking",
      "customtools",
      "deep-research",
      "live",
      "ultra",
    ];
    try {
      const resp = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models?pageSize=100",
        {
          method: "GET",
          headers: { "x-goog-api-key": cleanKey },
        }
      );
      if (!resp.ok) return [];
      const data = await resp.json();
      const found = [];
      for (const item of data.models || []) {
        const methods = item.supportedGenerationMethods || [];
        if (!methods.includes("generateContent")) continue;
        let name = String(item.name || "").trim();
        if (name.startsWith("models/")) name = name.slice("models/".length);
        const low = name.toLowerCase();
        const isGemini = low.startsWith("gemini-");
        const isGemmaIt = low.startsWith("gemma-") && low.endsWith("-it");
        if (!isGemini && !isGemmaIt) continue;
        if (excluded.some((t) => low.includes(t))) continue;
        if (!LEGACY_DEPRECATED_MODELS.has(name) && !found.includes(name)) {
          found.push(name);
        }
      }
      found.sort(
        (a, b) => scoreDiscoveredGeminiModel(b) - scoreDiscoveredGeminiModel(a)
      );
      if (found.length > 0) DISCOVERED_MODELS_CACHE.set(cacheK, found);
      return found;
    } catch (_e) {
      return [];
    }
  }

  function extractSuggestedModelsFrom404(errText, failedModel) {
    if (!errText) return [];
    const hints = [];
    const matches = String(errText).matchAll(/models\/([A-Za-z0-9._-]+)/g);
    for (const m of matches) {
      const cand = String(m[1] || "").replace(/[.,;"']+$/, "");
      if (
        cand &&
        cand !== failedModel &&
        !LEGACY_DEPRECATED_MODELS.has(cand) &&
        !hints.includes(cand)
      ) {
        hints.push(cand);
      }
    }
    return hints;
  }

  function extractGeminiErrorSummary(errTxt) {
    if (!errTxt) return "";
    try {
      const obj = JSON.parse(errTxt);
      const msg = String(obj?.error?.message || "").trim();
      if (msg) return msg.split(/\r?\n/)[0].slice(0, 180);
    } catch (_e) {}
    return String(errTxt).trim().split(/\r?\n/)[0].slice(0, 180);
  }

  async function callGeminiRest(
    apiKey,
    modelName,
    promptText,
    maxOutputTokens = 2500,
    timeoutMs = 60000
  ) {
    const cleanKey = String(apiKey || "").trim();
    if (!cleanKey) {
      throw new Error("Bạn chưa nhập Google Gemini API Key.");
    }
    const cacheK = `${cleanKey.slice(0, 12)}:${cleanKey.length}`;
    let reqMdl = String(modelName || "").trim();
    if (reqMdl.startsWith("models/")) reqMdl = reqMdl.slice("models/".length).trim();

    const candidates = [];
    let discoveryAttempted = false;
    if (!reqMdl || reqMdl === "auto" || LEGACY_DEPRECATED_MODELS.has(reqMdl)) {
      const lastGood = LAST_WORKING_MODEL_CACHE.get(cacheK);
      if (lastGood) candidates.push(lastGood);
      discoveryAttempted = true;
      const disc = await discoverAvailableGeminiModels(cleanKey, false);
      for (const dm of disc) if (!candidates.includes(dm)) candidates.push(dm);
      for (const fb of STATIC_FALLBACK_MODELS) {
        if (!candidates.includes(fb)) candidates.push(fb);
      }
    } else {
      candidates.push(reqMdl);
    }

    const bodyStr = JSON.stringify({
      contents: [{ role: "user", parts: [{ text: promptText }] }],
      generationConfig: {
        temperature: 0.45,
        maxOutputTokens,
      },
    });

    const tried = new Set();
    const quota429Models = [];
    let all429ZeroLimit = true;
    let last429Detail = "";
    let lastErr = null;
    let idx = 0;
    const maxAttempts = 8;

    while (idx < candidates.length && tried.size < maxAttempts) {
      const mdl = candidates[idx];
      idx += 1;
      if (!mdl || tried.has(mdl)) continue;
      tried.add(mdl);

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${mdl}:generateContent`;
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timerId = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
      try {
        const resp = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": cleanKey,
          },
          body: bodyStr,
          signal: ctrl ? ctrl.signal : undefined,
        });
        if (timerId) clearTimeout(timerId);
        if (!resp.ok) {
          const errTxt = await resp.text().catch(() => "");
          if ([404, 429, 503].includes(resp.status)) {
            if (resp.status === 404) {
              lastErr = new Error(
                `Lỗi Gemini API (HTTP 404 - ${mdl}): ${extractGeminiErrorSummary(errTxt)}`
              );
              for (const hinted of extractSuggestedModelsFrom404(errTxt, mdl)) {
                if (!tried.has(hinted) && !candidates.slice(idx).includes(hinted)) {
                  candidates.splice(idx, 0, hinted);
                }
              }
            } else if (resp.status === 429) {
              quota429Models.push(mdl);
              last429Detail = extractGeminiErrorSummary(errTxt);
              if (
                !errTxt.includes("limit: 0") &&
                !errTxt.replace(/\s+/g, "").includes('"limit":0')
              ) {
                all429ZeroLimit = false;
              }
              if (LAST_WORKING_MODEL_CACHE.get(cacheK) === mdl) {
                LAST_WORKING_MODEL_CACHE.delete(cacheK);
              }
            } else {
              lastErr = new Error(`Máy chủ mô hình ${mdl} đang bận tạm thời (HTTP 503).`);
            }

            if (!discoveryAttempted) {
              discoveryAttempted = true;
              const disc = await discoverAvailableGeminiModels(cleanKey, true);
              for (const dm of disc) {
                if (!tried.has(dm) && !candidates.includes(dm)) {
                  candidates.push(dm);
                }
              }
            }
            for (const fb of STATIC_FALLBACK_MODELS) {
              if (!tried.has(fb) && !candidates.includes(fb)) {
                candidates.push(fb);
              }
            }

            const hasMore =
              candidates.slice(idx).some((c) => !tried.has(c)) &&
              tried.size < maxAttempts;
            if (hasMore) {
              if (resp.status === 429 || resp.status === 503) {
                await new Promise((r) => setTimeout(r, 150));
              }
              continue;
            }

            if (quota429Models.length > 0) {
              const triedStr = quota429Models.slice(0, 5).join(", ");
              if (all429ZeroLimit) {
                throw new Error(
                  `API Key này bị Google giới hạn mức miễn phí = 0 trên cả ${quota429Models.length} mô hình (${triedStr} — HTTP 429 limit: 0). Hãy vào aistudio.google.com/apikey bấm 'Create API key in new project' để lấy Key ở Project mới có sẵn Free Quota!`
                );
              }
              throw new Error(
                `Đã tự động thử ${quota429Models.length} mô hình (${triedStr}) nhưng tất cả đều đang chạm trần tần suất (HTTP 429). Vui lòng đợi 30–60 giây rồi thử lại. (${last429Detail})`
              );
            }
            throw lastErr || new Error("Gọi Gemini API thất bại.");
          }
          if ([400, 401, 403].includes(resp.status)) {
            throw new Error(
              `API Key Gemini không hợp lệ hoặc chưa cấp quyền (HTTP ${resp.status}). Vui lòng kiểm tra lại Key từ Google AI Studio.`
            );
          }
          throw new Error(
            `Lỗi Gemini API (HTTP ${resp.status}): ${extractGeminiErrorSummary(errTxt)}`
          );
        }
        const data = await resp.json();
        const parts = data?.candidates?.[0]?.content?.parts || [];
        let cleanParts = parts.filter((p) => p?.text && !p?.thought);
        if (!cleanParts.length) cleanParts = parts.filter((p) => p?.text);
        const fullText = cleanParts
          .map((p) => p.text)
          .join("\n")
          .trim();
        if (!fullText) {
          throw new Error("Phản hồi từ Gemini API rỗng.");
        }
        LAST_WORKING_MODEL_CACHE.set(cacheK, mdl);
        return { text: fullText, modelUsed: mdl };
      } catch (err) {
        if (timerId) clearTimeout(timerId);
        lastErr = err;
        const msgStr = String(err?.message || err || "");
        if (err?.name === "AbortError" || /timed out|timeout|aborted/i.test(msgStr)) {
          if (LAST_WORKING_MODEL_CACHE.get(cacheK) === mdl) {
            LAST_WORKING_MODEL_CACHE.delete(cacheK);
          }
          if (!discoveryAttempted) {
            discoveryAttempted = true;
            const disc = await discoverAvailableGeminiModels(cleanKey, true);
            for (const dm of disc) {
              if (!tried.has(dm) && !candidates.includes(dm)) candidates.push(dm);
            }
          }
          for (const fb of STATIC_FALLBACK_MODELS) {
            if (!tried.has(fb) && !candidates.includes(fb)) candidates.push(fb);
          }
          if (
            candidates.slice(idx).some((c) => !tried.has(c)) &&
            tried.size < maxAttempts
          ) {
            continue;
          }
          throw new Error(
            `Mô hình ${mdl} phản hồi quá thời gian chờ (${Math.round(timeoutMs / 1000)}s). Vui lòng bấm thử lại.`
          );
        }
        if (err && /Failed to fetch|NetworkError/i.test(msgStr)) {
          throw new Error(
            "Không có kết nối mạng tới máy chủ Google Gemini — bạn vẫn xem được kết quả Sổ Mơ & Đối Chiếu Cầu Offline."
          );
        }
        break;
      }
    }
    throw lastErr || new Error("Gọi Gemini API thất bại.");
  }

  async function verifyGeminiApiKey(apiKey, modelName = DEFAULT_GEMINI_MODEL) {
    try {
      const discovered = await discoverAvailableGeminiModels(apiKey, true);
      const { text, modelUsed } = await callGeminiRest(
        apiKey,
        modelName,
        "Trả lời đúng 1 câu ngắn bằng tiếng Việt: Kết nối Gemini AI thành công.",
        256,
        45000
      );
      if (modelUsed && !discovered.includes(modelUsed)) {
        discovered.unshift(modelUsed);
      }
      const line1 = text.split(/\r?\n/)[0].slice(0, 90);
      return {
        ok: true,
        message: `✅ Kết nối thành công (${modelUsed}): ${line1}`,
        modelUsed,
        discoveredModels: discovered,
      };
    } catch (err) {
      return {
        ok: false,
        message: `❌ ${err.message || err}`,
        modelUsed: "",
        discoveredModels: [],
      };
    }
  }

  async function decodeDreamWithGemini(
    apiKey,
    dreamText,
    modelName = DEFAULT_GEMINI_MODEL,
    lotoRes = null,
    spRep = null,
    bridgeRep = null
  ) {
    const cleanDream = String(dreamText || "").trim();
    if (!cleanDream) {
      throw new Error("Vui lòng nhập nội dung giấc mơ cần giải mã.");
    }
    const initOffline = analyzeDreamOffline(cleanDream, lotoRes, spRep, bridgeRep);
    const prompt = buildGeminiDreamPrompt(cleanDream, initOffline, lotoRes, spRep);
    const { text: rawReply, modelUsed } = await callGeminiRest(
      apiKey,
      modelName,
      prompt,
      2500,
      60000
    );
    const { cleanText, meta } = parseGeminiDreamJsonFooter(rawReply);

    const ai2d = Array.isArray(meta.numbers_2d) ? meta.numbers_2d.map(String) : [];
    if (meta.bach_thu_de && /^\d{2}$/.test(String(meta.bach_thu_de))) {
      const b = String(meta.bach_thu_de);
      if (!ai2d.includes(b)) ai2d.unshift(b);
    }
    if (Array.isArray(meta.song_thu_lo)) {
      for (const s of meta.song_thu_lo) {
        const ss = String(s).trim();
        if (/^\d{2}$/.test(ss) && !ai2d.includes(ss)) ai2d.push(ss);
      }
    }
    const ai3d = Array.isArray(meta.numbers_3d) ? meta.numbers_3d.map(String) : [];

    const merged = analyzeDreamOffline(
      cleanDream,
      lotoRes,
      spRep,
      bridgeRep,
      ai2d,
      ai3d
    );
    merged.ai_response_text = cleanText;
    merged.ai_model_used = modelUsed;
    return merged;
  }

  const exported = {
    GEMINI_MODELS,
    DEFAULT_GEMINI_MODEL,
    DREAM_CATEGORIES,
    QUICK_DREAM_SAMPLES,
    DREAM_DICTIONARY,
    sanitizeGeminiModelId,
    discoverAvailableGeminiModels,
    normalizeVnText,
    loadDreamConfig,
    saveDreamApiSettings,
    appendDreamHistory,
    searchDreamDictionary,
    analyzeDreamOffline,
    parseGeminiDreamJsonFooter,
    buildGeminiDreamPrompt,
    verifyGeminiApiKey,
    decodeDreamWithGemini,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  root.XSMBDreamDecoder = exported;
})(typeof window !== "undefined" ? window : globalThis);
