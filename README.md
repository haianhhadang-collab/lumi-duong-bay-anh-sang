# Lumi – Đường bay ánh sáng

Game từ vựng phản xạ cùng thể loại "bay ba làn, chọn cổng đúng" (tham khảo cơ chế Sky Runner của Parroto). Giao diện lấy cảm hứng không khí rừng phát sáng (cảnh nhiều lớp, sương, chữ mảnh, viền sáng mảnh), nhân vật và hình vẽ đều tự làm.

## Chạy thử

```
node lumi/serve.js      → http://localhost:5190
```
Hoặc mở thẳng `lumi/www/index.html` bằng Chrome/Edge. Game chạy hoàn toàn không cần mạng: phông chữ đóng gói sẵn trong `www/fonts` (Cormorant Garamond, Quicksand; giấy phép SIL OFL, file `OFL-*.txt` cùng thư mục).

## Bản Android (APK)

```
powershell -File lumi/build-apk.ps1   → Lumi.apk ở thư mục gốc
```
Dự án Android ở `android/` (vỏ WebView, chép `www/` vào assets khi build; đọc to qua TextToSpeech của máy). Script tạm gán ổ ảo L:/M:/N:/O: vì đường dẫn có dấu tiếng Việt. Nút Quay lại: đang chơi thì tạm dừng, màn phụ thì về màn chính.

## Cách chơi
- Thẻ trên cùng cho nghĩa tiếng Việt (hoặc từ tiếng Anh, hoặc đọc to). Cổng ánh sáng mang ba từ, lái Lumi sang làn đúng trước khi tới cổng.
- Phím ← → / A D / 1 2 3; điện thoại: vuốt, chạm một phần ba màn hình, hoặc chạm ba nút từ.
- Đúng liên tiếp: chuỗi tăng, bay nhanh hơn, điểm cao hơn. Sai: mất 1 trong 4 cánh sáng, chuỗi về 0, chậm lại.
- Hành trình 15 cổng (3 sao nếu không sai, 2 sao nếu sai 1–2), Bay mãi đến khi hết cánh sáng.
- Ba hướng hỏi: Nghĩa → Từ, Từ → Nghĩa, Nghe → Từ. Cứ 5 cổng đổi vùng rừng (hoàng hôn, đêm lam, thung lũng tím, suối ngọc).

## Tệp
- `www/words.js`: bộ từ dùng chung với Word Runners (22 chủ đề, 277 từ). Sửa ở đây để thêm chủ đề.
- `www/game.js`: vẽ giả 3D trên canvas 2D, luật chơi, âm thanh tự tổng hợp (WebAudio), đọc to (Web Speech, hoặc `AndroidTTS` nếu chạy trong vỏ Android).
- `www/style.css`, `www/index.html`: giao diện.

## Trên GitHub
- Repo: https://github.com/haianhhadang-collab/lumi-duong-bay-anh-sang · tải APK ở mục Releases.
- `.github/workflows/build-apk.yml`: mỗi lần đẩy lên nhánh `main` thì GitHub Actions tự build APK (tải ở tab Actions → Artifacts → `Lumi-apk`). Gắn tag `v*` (ví dụ `v1.0`) thì APK được đính vào mục Releases.
- `.github/workflows/pages.yml`: đưa bản web (`www/`) lên GitHub Pages, chơi ngay trên trình duyệt điện thoại tại https://haianhhadang-collab.github.io/lumi-duong-bay-anh-sang/.
- APK build trên GitHub ký bằng khóa debug của máy chủ GitHub, khác khóa của máy nhà: muốn cài đè lên bản cũ build ở máy nhà thì gỡ bản cũ trước.
