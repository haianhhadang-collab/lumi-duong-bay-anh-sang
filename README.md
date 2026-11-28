# Lumi – Đường bay ánh sáng

Game từ vựng phản xạ cùng thể loại "bay theo làn, chọn cổng đúng" (tham khảo cơ chế Sky Runner của Parroto). Giao diện lấy cảm hứng không khí rừng phát sáng (cảnh nhiều lớp, sương, chữ mảnh, viền sáng mảnh), nhân vật, trang phục, hình vẽ và nhạc đều tự làm.

## Chạy thử

```
node lumi/serve.js      → http://localhost:5190
```
Hoặc mở thẳng `lumi/www/index.html` bằng Chrome/Edge. Game chạy hoàn toàn không cần mạng: phông chữ đóng gói sẵn trong `www/fonts` (Cormorant Garamond, Quicksand; giấy phép SIL OFL, file `OFL-*.txt` cùng thư mục), nhạc tự tổng hợp bằng WebAudio.

## Bản Android (APK)

```
powershell -File lumi/build-apk.ps1   → Lumi.apk ở thư mục gốc
```
Dự án Android ở `android/` (vỏ WebView, chép `www/` vào assets khi build; đọc to qua TextToSpeech của máy). Script tạm gán ổ ảo L:/M:/N:/O: vì đường dẫn có dấu tiếng Việt. Nút Quay lại: đang chơi thì tạm dừng, màn phụ thì về màn chính.

## Cách chơi (bản 2.1)
- Thẻ trên cùng cho nghĩa tiếng Việt (hoặc từ tiếng Anh, hoặc đọc to). Cổng ánh sáng mang 3–5 từ, lái Lumi sang làn đúng trước khi tới cổng.
- Phím ← → / A D / 1–5; điện thoại: vuốt, chạm vào một vùng màn hình, hoặc chạm nút từ dưới thẻ.
- **Ba cấp:** Dễ 3 làn (3 lựa chọn), Trung bình 4 làn, Khó 5 làn.
- **Leo cấp:** mỗi cấp 4 bài 15 → 20 → 25 → 30 câu. Qua bài khi đúng đủ tỉ lệ câu (Dễ 50%, Trung bình 70%, Khó 90%) **và** đủ điểm (8 điểm cho mỗi câu cần đúng). Không đạt thì chơi lại bài đó và bị trừ điểm tích lũy (Dễ 10, Trung bình 20, Khó 30); sai nhiều tới mức không còn đủ câu thì bài dừng sớm. Qua bài mới mở bài sau; qua hết 4 bài mới mở cấp trên. Sao: không sai 3 sao, đúng từ giữa ngưỡng đạt và 100% trở lên 2 sao, qua bài 1 sao.
- **Câu khó dần trong bài:** 40% đầu từ dễ, 32% sau trung bình, còn lại khó (bài 25 câu: 10 – 8 – 7).
- **Điểm:** đúng +10 cộng thưởng chuỗi (2 × độ dài chuỗi, tối đa 30); sai −5. Qua bài lần đầu được thưởng thêm 50 / 100 / 150 điểm tích lũy.
- **Bay mãi:** 4 cánh sáng, sai mất một cánh, hết cánh thì dừng; điểm ván cộng vào điểm tích lũy. Ván tự lên cấp: 10 cổng đầu Dễ (3 làn, từ dễ), 8 cổng sau Trung bình (4 làn, từ trung bình), từ cổng 19 Khó (5 làn, chủ yếu từ khó). Mỗi lần lên cấp được thưởng 25 / 50 điểm. Chọn sẵn cấp Trung bình hay Khó thì bắt đầu luôn từ cấp đó (bản 2.1).
- **Trên đường bay:** ⭐ +5, 💎 +20, 🛡️ khiên đỡ một lần sai hoặc một lần chạm mây, 🧲 hút sao 3 cổng, ×2 nhân đôi điểm 3 câu đúng, ⏳ bay chậm 2 cổng, 💡 gạch bớt đáp án sai ở cổng đang tới, 💖 thêm cánh sáng (chỉ Bay mãi). **Mây giông** ⛈️ là vật cản: chạm vào ở Leo cấp thì bài thêm 1 câu và phải đúng thêm 1 câu; ở Bay mãi thì chuỗi về 0.
- **Năm vùng cảnh:** Rừng ánh sáng, Biển mây, Đại dương, Sa mạc, Núi tuyết. Mỗi vùng dài 6 cổng, ánh sáng chuyển dần sáng → trưa → chiều → tối rồi sang vùng mới vào buổi sáng. Mỗi vùng có đồ trang trí riêng (cây và nấm phát sáng, mây bông và khinh khí cầu, phao và hải đăng, xương rồng, thông tuyết và cực quang).
- **Tủ đồ:** dùng điểm tích lũy ❖ đổi 10 trang phục (Mèo con, Siêu anh hùng, Công chúa, Thủy thủ Trăng Non, Phi hành gia, Phù thủy nhỏ, Cướp biển tí hon, Nàng tiên, Rồng con, Kỳ lân cầu vồng; 150–2000 ❖) và 8 màu ánh sáng (100–1000 ❖). Trang phục vẽ theo hình tượng chung, không dùng tên hay trang phục của nhân vật có bản quyền.
- **Nhạc nền:** 6 bản tự soạn (Nắng sớm, Mây bông, Sóng vui, Cát vàng, Tuyết lấp lánh, Đốm sáng nhỏ), mỗi vùng một bản, màn chính một bản. Cài đặt chọn được "Theo cảnh" hoặc một bản cố định. Nhạc tự nhỏ lại khi đọc to từ.

## Tệp
- `www/words.js`: bộ từ 41 chủ đề, 785 từ và cụm từ (218 dễ / 306 trung bình / 261 khó; 135 cụm nhiều chữ), xếp 8 nhóm (Con vật, Ăn uống, Quanh em, Con người, Thế giới quanh ta, Khái niệm, Truyện và lễ hội, Cụm từ). Bản 2.1 thêm từ cho mọi chủ đề cũ và 6 chủ đề mới: Thời tiết, Truyện cổ tích, Mùa và lễ hội, Hỏi và đáp, Em nói cảm giác, Lời nói hay. Mỗi mục `[tiếng Anh, tiếng Việt, emoji, mức 1–3]`. Gốc chung với Word Runners; bản của Lumi có thêm mức khó, nhóm và 7 chủ đề cụm từ (Chào hỏi, Việc hằng ngày, Trong lớp học, Đi chơi, Hỏi và đáp, Em nói cảm giác, Lời nói hay).
- `www/game.js`: vẽ giả 3D trên canvas 2D, luật chơi, cảnh và giờ trong ngày, vật phẩm, tủ đồ, âm thanh hiệu ứng, đọc to (Web Speech, hoặc `AndroidTTS` nếu chạy trong vỏ Android).
- `www/music.js`: bộ phát nhạc nền theo bước, 6 bản nhạc ghi bằng bậc âm.
- `www/looks.js`: vẽ trang phục và danh sách màu ánh sáng.
- `www/style.css`, `www/index.html`: giao diện.
- Tiến độ lưu trong `localStorage` (khóa `lumi.v1`): bài đã qua và sao, kỷ lục, điểm tích lũy, đồ đã đổi. Chế độ Hành trình của bản 1.0 được chuyển thành Leo cấp.

## Trên GitHub
- Repo: https://github.com/haianhhadang-collab/lumi-duong-bay-anh-sang · tải APK ở mục Releases.
- `.github/workflows/build-apk.yml`: mỗi lần đẩy lên nhánh `main` thì GitHub Actions tự build APK (tải ở tab Actions → Artifacts → `Lumi-apk`). Gắn tag `v*` (ví dụ `v2.0`) thì APK được đính vào mục Releases.
- `.github/workflows/pages.yml`: đưa bản web (`www/`) lên GitHub Pages, chơi ngay trên trình duyệt điện thoại tại https://haianhhadang-collab.github.io/lumi-duong-bay-anh-sang/.
- Khóa ký cố định (từ 28/11, bản 2.1): GitHub Actions ký APK bằng đúng khóa debug của máy nhà (`~/.android/debug.keystore`, lưu dạng base64 trong secret `LUMI_DEBUG_KEYSTORE_B64` của repo). APK build ở máy nhà và APK trên GitHub cài đè lên nhau được, giữ tiến độ của bé. Thiếu secret thì workflow dừng chứ không phát hành APK ký khóa lạ. Đổi máy build thì chép tệp `debug.keystore` cũ sang máy mới, đừng để máy mới tự tạo khóa. Bản 2.0 tải từ GitHub (và bản 2.1 tải trước khi sửa) ký khóa khác, cần gỡ một lần.
- Mỗi bản phát hành mới tăng `versionCode` trong `android/app/build.gradle` (2.1 → 21).
