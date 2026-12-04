# Bubble Shooter – Pastel Edition

Game Bubble Shooter chạy trực tiếp trên trình duyệt, không cần backend.

## Chạy trên máy tính
1. Giải nén thư mục.
2. Mở `index.html` bằng Chrome, Edge, Firefox hoặc Safari.

## Đưa game lên Internet miễn phí bằng GitHub Pages
1. Tạo tài khoản tại https://github.com nếu chưa có.
2. Tạo repository mới, ví dụ `bubble-shooter`.
3. Upload 4 file trong thư mục này (`index.html`, `style.css`, `game.js`, `README.md`) lên repository.
4. Mở **Settings → Pages**.
5. Ở phần **Build and deployment**, chọn:
   - Source: **Deploy from a branch**
   - Branch: **main**
   - Folder: **/ (root)**
6. Nhấn **Save** và chờ GitHub Pages triển khai.
7. Link game sẽ có dạng: `https://TEN-GITHUB-CUA-BAN.github.io/bubble-shooter/`

## Tuỳ chỉnh
- Màu bóng: chỉnh mảng `COLORS` và `DARK_COLORS` trong `game.js`.
- Số lượt bắn: chỉnh `shotsLeft = 30` trong hàm `startGame()`.
- Giao diện: chỉnh `style.css`.
- Nội dung và tiêu đề: chỉnh `index.html`.

Lưu ý: đây là game frontend thuần. Điểm cao được lưu trong trình duyệt của từng người chơi bằng localStorage, chưa có bảng xếp hạng chung giữa nhiều người.
