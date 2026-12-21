# XSMB Nghiên Cứu — app cho iPhone

App web cài lên màn hình chính iPhone (PWA), không cần App Store.

- Kèm sẵn 1.795 kỳ XSMB từ 01/01/2022 (tệp `data/xsmb.json`, ~300 KB).
- Mở được khi không có mạng (lưu trong bộ nhớ đệm của Safari).
- Cập nhật hằng ngày theo 2 đường:
  1. GitHub Actions (`.github/workflows/update-data.yml`) tự tải kết quả lúc 18:50, 20:00 và 08:00 sáng, ghi vào `data/xsmb.json`.
  2. Mỗi lần mở app, nếu thiếu kỳ mới, iPhone tự tải thêm từ kho dữ liệu XSMB công khai trên GitHub.
- 5 màn hình: Hôm nay (kết quả mới nhất, Số nổi bật 5 lô + 5 đề, gan, theo dõi), Kết quả (tra theo ngày, bảng lô tô), Thống kê (bản đồ 00–99 tần suất/gan, đầu đuôi), Thuật toán (xếp hạng 100 số, từng thuật toán trong 16), Dữ liệu.
- Chạm vào bất kỳ số nào để xem chi tiết: % lô/đề theo từng thuật toán và hạng, gan hiện tại/kỷ lục, tần suất 30/100/365 kỳ, các lần về gần đây.

## Cài đặt (làm một lần)

1. Tạo tài khoản miễn phí tại https://github.com (nếu chưa có).
2. Bấm **New repository**, đặt tên `xsmb`, chọn **Public**, KHÔNG tick "Add a README", bấm **Create repository**. Chép địa chỉ dạng `https://github.com/<tên>/xsmb.git`.
3. Trên máy tính, nháy đúp `Dua_App_iPhone_Len_GitHub.bat` (ở thư mục cha), dán địa chỉ kho, đăng nhập GitHub trong cửa sổ trình duyệt hiện ra.
4. Trên GitHub, mở kho → **Settings** → **Pages** → Source: **Deploy from a branch**, Branch: **main**, thư mục **/ (root)** → **Save**. Đợi 1–2 phút.
5. Trên iPhone, mở **Safari**, vào `https://<tên>.github.io/xsmb/`, bấm **Chia sẻ** → **Thêm vào MH chính** → **Thêm**.

Muốn đẩy bản mới (sửa giao diện, thêm dữ liệu từ app máy tính): chạy lại `Dua_App_iPhone_Len_GitHub.bat`.

## Thử trên máy tính

```
cd XSMB_iPhone
python -m http.server 8766
```
Mở http://localhost:8766

## Cập nhật dữ liệu thủ công

```
python tools/update_data.py --from-dir ../dist/data
```
