# XSMB Nghiên Cứu — App cho iPhone (PWA + Giải Mã Giấc Mơ AI Gemini + Đề V5)

App web cài trực tiếp lên màn hình chính iPhone (PWA), không cần App Store.

- Kèm sẵn toàn bộ lịch sử XSMB từ 01/01/2022 đến nay (`data/xsmb.json`).
- Mở được ngay cả khi không có mạng (lưu trong bộ nhớ đệm Offline của Safari).
- Cập nhật hằng ngày theo 2 đường:
  1. GitHub Actions (`.github/workflows/update-data.yml`) tự tải kết quả lúc 18:50, 20:00 và 08:00 sáng, ghi vào `data/xsmb.json`.
  2. Mỗi lần mở app, nếu thiếu kỳ mới, iPhone tự tải thêm từ kho dữ liệu XSMB công khai trên GitHub.
- **6 màn hình chuyên sâu:**
  1. **Hôm nay:** Kết quả 27 giải mới nhất, Số nổi bật (5 Lô + 5 Đề V5), **Phễu Dàn Đề V5 (Dàn 16 EV · Giao Thoa 18 · Dàn 10 · Dàn 20 · Dàn 36 · Loại 36)**, lối tắt **🌙 Giải mã giấc mơ**, thống kê Gan và Theo dõi kết quả tự động.
  2. **Kết quả:** Tra cứu bảng 27 giải & bảng Lô tô Đầu–Đuôi theo từng ngày.
  3. **Thống kê:** Bản đồ nhiệt 00–99 tần suất & số kỳ gan, biểu đồ Đầu/Đuôi.
  4. **Thuật toán:** Bảng xếp hạng 100 số với **15 thuật toán Giải Đặc Biệt V5 (Siêu học máy thích nghi Online Hedge + Borda)**, 4 chế độ siêu tổ hợp, Cầu Đề 107 chữ số đang thông và **16 thuật toán Lô tô 27 giải**.
  5. **🌙 Giấc mơ (Giải Mã Giấc Mơ & AI Gemini):** Tra cứu hơn 80 mục **Sổ Mơ Dân Gian** (có dấu/không dấu), tự tách số/biển số trong lời kể, chấm **Điểm Hội Tụ (0–100)** với Động cơ Đề V5 & Lô 27 giải, và cho phép gắn **Google Gemini API Key** để AI trực tiếp luận giải chuyên sâu.
  6. **Dữ liệu:** Kiểm tra trạng thái đồng bộ, hướng dẫn cài màn hình chính iPhone và làm mới bộ nhớ đệm.
