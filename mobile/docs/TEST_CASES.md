# UniShare Mobile — Test Cases

Tài liệu mô tả các trường hợp kiểm thử cho backend API và ứng dụng mobile.

## 1. Backend tự động

Chạy:

```powershell
cd D:\hust\web\unishare-java
D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd -B test
```

Bộ test Java gồm **12 test**:

| Nhóm | Số test | Nội dung |
| --- | --- | --- |
| `ApiApprovalFlowTest` | 4 | API duyệt trả `200`, admin sau nhận `409`, không tìm thấy `404`, yêu cầu xác thực |
| `ApprovalConcurrencyTest` | 4 | 3 admin duyệt song song, duyệt tài liệu, duyệt yêu cầu, dữ liệu người xử lý |
| `WebPagesSmokeTest` | 4 | Trang auth, trang sinh viên, trang admin, chặn sinh viên vào trang admin (`403`) |

Kỳ vọng: `Tests run: 12, Failures: 0, Errors: 0`.

## 2. Mobile thủ công

Chạy backend Java và app:

```powershell
cd D:\hust\web\unishare-java
D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd -B spring-boot:run

# Terminal khác
cd D:\hust\web\unishare-java\mobile
npx expo start --lan
```

Điện thoại và máy tính phải cùng Wi-Fi. API mặc định là `http://<LAN-IP>:8080/api`.

### 2.1 Khởi động & xác thực

| # | Thao tác | Kỳ vọng |
| --- | --- | --- |
| M1 | Mở app lần đầu | Hiện màn hình đăng nhập, không crash |
| M2 | Đăng nhập `student@unishare.test` / `password` | Vào tab Trang chủ, hiện tên sinh viên |
| M3 | Đăng nhập sai mật khẩu | Hiện lỗi tiếng Việt, không vào app |
| M4 | Đăng ký tài khoản mới | Tự đăng nhập và vào Trang chủ |
| M5 | Đăng ký mật khẩu < 8 ký tự | Báo lỗi phía client |
| M6 | Đóng app rồi mở lại | Khôi phục phiên, vào thẳng Trang chủ |
| M7 | Đăng xuất ở tab Cá nhân | Quay về màn hình đăng nhập |
| M8 | Token bị thay thế (đăng nhập cùng tài khoản ở máy khác) | API trả `401`, app về màn hình đăng nhập |

### 2.2 Trang chủ

| # | Thao tác | Kỳ vọng |
| --- | --- | --- |
| M9 | Mở tab Trang chủ | Hiện lời chào, thống kê, tài liệu mới, yêu cầu |
| M10 | Kéo để làm mới | Dữ liệu cập nhật, không mất phiên |
| M11 | Bấm "Khám phá thư viện" | Chuyển sang tab Thư viện |
| M12 | Bấm "Tài liệu của tôi" | Mở màn hình Tài liệu của tôi |
| M13 | Bấm một tài liệu mới | Mở chi tiết tài liệu |

### 2.3 Thư viện & tải file

| # | Thao tác | Kỳ vọng |
| --- | --- | --- |
| M14 | Mở tab Thư viện | Hiện danh sách tài liệu đã duyệt |
| M15 | Nhập từ khóa tìm kiếm | Danh sách lọc sau ~400ms |
| M16 | Chọn một danh mục | Danh sách chỉ còn tài liệu thuộc danh mục |
| M17 | Chọn "Tất cả" | Bỏ lọc danh mục |
| M18 | Xóa từ khóa | Hiện lại toàn bộ tài liệu |
| M19 | Kéo xuống cuối danh sách | Tự tải trang tiếp theo (nếu có) |
| M20 | Bấm "Tải" trên card | Mở share sheet / lưu file; không crash |
| M21 | Bấm vào card | Mở chi tiết tài liệu |
| M22 | Tải tài liệu trong chi tiết | File tải được, lượt tải tăng sau khi refresh |

### 2.4 Đăng tài liệu

| # | Thao tác | Kỳ vọng |
| --- | --- | --- |
| M23 | Mở tab Đăng tài liệu | Form hiện đầy đủ, danh mục tải được |
| M24 | Gửi khi thiếu tên | Báo lỗi "Vui lòng nhập tên tài liệu" |
| M25 | Gửi khi chưa chọn file | Báo lỗi "Vui lòng chọn file" |
| M26 | Chọn file PDF hợp lệ | Hiện tên file và dung lượng |
| M27 | Gửi file PDF | `201`, thông báo chờ duyệt, chuyển Tài liệu của tôi |
| M28 | Chọn file > 20MB | App chặn trước khi upload |
| M29 | Gửi file sai định dạng | API trả `422`, app hiện lỗi |
| M30 | Tài liệu mới trong "Tài liệu của tôi" | Trạng thái "Chờ duyệt", không có nút tải |
| M31 | Admin duyệt trên web hoặc app, refresh app | Trạng thái "Đã duyệt", có nút tải |

### 2.5 Yêu cầu tài liệu

| # | Thao tác | Kỳ vọng |
| --- | --- | --- |
| M32 | Mở tab Yêu cầu | Hiện yêu cầu cộng đồng đã duyệt |
| M33 | Chuyển sang "Của tôi" | Chỉ hiện yêu cầu của tài khoản hiện tại |
| M34 | Tạo yêu cầu mới | Gửi thành công, quay lại tab Yêu cầu |
| M35 | Yêu cầu mới trong "Của tôi" | Trạng thái "Chờ duyệt" |
| M36 | Gửi thiếu tiêu đề / mô tả | Báo lỗi phía client |
| M37 | Admin duyệt yêu cầu trên web hoặc app | Yêu cầu xuất hiện ở tab Cộng đồng sau refresh |

### 2.6 Hồ sơ & kết nối

| # | Thao tác | Kỳ vọng |
| --- | --- | --- |
| M38 | Mở tab Cá nhân | Hiện tên, email, vai trò |
| M39 | Xem "Máy chủ API" | Hiện đúng URL đang dùng |
| M40 | Đổi `EXPO_PUBLIC_API_URL`, restart `-c` | App dùng URL mới |
| M41 | Tắt backend rồi refresh | Hiện lỗi kết nối, có nút thử lại |
| M42 | Bật lại backend, bấm thử lại | Dữ liệu tải lại bình thường |
| M43 | Đăng xuất | Xoá phiên, về màn hình đăng nhập |

### 2.7 Quản trị trên app

| # | Thao tác | Kỳ vọng |
| --- | --- | --- |
| M44 | Đăng nhập `admin@unishare.test` | Hiện 4 tab: Tổng quan, Tài liệu, Yêu cầu, Cá nhân |
| M45 | Mở tab Tổng quan | Hiện thống kê và danh sách chờ duyệt |
| M46 | Duyệt một tài liệu ở tab Tài liệu | Thông báo thành công, bản ghi biến khỏi danh sách chờ |
| M47 | Từ chối tài liệu | Bắt buộc nhập lý do, trạng thái chuyển "Từ chối" |
| M48 | Duyệt một yêu cầu | Thông báo thành công, danh sách chờ cập nhật |
| M49 | Từ chối yêu cầu kèm lý do | Lý do hiển thị trong card |
| M50 | Hai admin cùng duyệt một bản ghi | Một admin thành công; admin còn lại thấy banner "đã được xử lý" kèm tên và thời gian |

## 3. Kiểm tra build

```bash
cd mobile
npx expo-doctor
npx expo export --platform android
```

Kỳ vọng:

- `expo-doctor`: 20/20 checks passed.
- `expo export`: tạo bundle Android thành công, không lỗi import.
