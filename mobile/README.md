# UniShare Mobile

Ứng dụng di động **Expo SDK 58 + React Native 0.88** cho hệ thống chia sẻ tài liệu UniShare. App kết nối trực tiếp với backend **Java Spring Boot** trong cùng repository (`../`), mặc định ở cổng `8080`.

## Tính năng

**Sinh viên**
- Đăng nhập / đăng ký.
- Trang chủ: thống kê, tài liệu mới, yêu cầu cộng đồng.
- Thư viện: tìm kiếm, lọc danh mục, tải tài liệu.
- Đăng tài liệu PDF/DOC/DOCX/PPT/PPTX (tối đa 20MB), chờ admin duyệt.
- Tài liệu của tôi, yêu cầu của tôi, tạo yêu cầu tìm tài liệu.

**Quản trị viên**
- Tab Tổng quan: thống kê và bản ghi đang chờ duyệt.
- Tab Tài liệu: duyệt / từ chối tài liệu.
- Tab Yêu cầu: duyệt / từ chối yêu cầu kèm lý do.
- Khi bản ghi đã được admin khác xử lý, app hiện banner cảnh báo kèm tên và thời điểm người đã duyệt.

## 1. Chuẩn bị

- Node.js 20+ và npm.
- Điện thoại có **Expo Go** (Android: Play Store, iOS: App Store).
- Điện thoại và máy tính cùng mạng Wi-Fi.
- Backend Java đang chạy (xem bên dưới).

## 2. Chạy backend Java

```powershell
cd D:\hust\web\unishare-java
D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd -B spring-boot:run
```

Kiểm tra: <http://localhost:8080/login>

## 3. Chạy app trên điện thoại

```powershell
cd D:\hust\web\unishare-java\mobile
npm install        # lần đầu
npx expo start --lan
```

Sau đó:

1. Mở **Expo Go** trên điện thoại.
2. Quét QR code trong terminal (Android: quét trong Expo Go; iOS: quét bằng Camera).
3. App tự lấy IP máy tính từ Metro và gọi API:

```text
http://<IP-máy-tính>:8080/api
```

Ví dụ máy tính có IP `192.168.10.85` → API là `http://192.168.10.85:8080/api`.

### Nếu điện thoại không kết nối được

1. Kiểm tra điện thoại mở được `http://<IP-máy-tính>:8080/login`.
2. Cho phép firewall Windows cho cổng `8080` và `8081` (PowerShell Administrator):

```powershell
New-NetFirewallRule -DisplayName "UniShare API 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow
New-NetFirewallRule -DisplayName "UniShare Metro 8081" -Direction Inbound -Protocol TCP -LocalPort 8081 -Action Allow
```

3. Nếu vẫn lỗi, chỉ định rõ URL API trong `mobile/.env`:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.10.85:8080/api
```

Rồi khởi động lại Metro:

```powershell
npx expo start -c
```

### Một số môi trường

| Môi trường | API URL |
| --- | --- |
| Điện thoại thật cùng Wi-Fi | `http://<LAN-IP>:8080/api` |
| Android Emulator | `http://10.0.2.2:8080/api` |
| iOS Simulator | `http://localhost:8080/api` |

URL đang dùng được hiển thị trong tab **Cá nhân → Máy chủ API**.

## 4. Tài khoản mẫu

Mật khẩu: `password`

| Vai trò | Email |
| --- | --- |
| Sinh viên | `student@unishare.test` |
| Admin | `admin@unishare.test` |
| Admin 2 | `admin2@unishare.test` |
| Admin 3 | `admin3@unishare.test` |

Dùng `admin`, `admin2`, `admin3` trên các thiết bị khác nhau để thử duyệt song song.

> Mỗi tài khoản chỉ có một API token. Đăng nhập cùng một tài khoản trên thiết bị thứ hai sẽ làm token thiết bị đầu hết hiệu lực.

## 5. Kiểm thử

```powershell
# Backend
cd D:\hust\web\unishare-java
D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd -B test

# Mobile
cd D:\hust\web\unishare-java\mobile
npx expo-doctor
npx expo export --platform android
```

## 6. Build APK / AAB

```powershell
npx eas build --platform android
```

Cần đăng nhập Expo và tạo `eas.json` trước khi build bản phát hành. Khi build standalone dùng API `http://` trong mạng LAN, cần bật cleartext traffic cho Android (hoặc dùng HTTPS).

## 7. Xử lý sự cố

| Lỗi | Cách xử lý |
| --- | --- |
| `Không thể kết nối đến máy chủ UniShare` | Backend chưa chạy, sai IP/port, khác Wi-Fi hoặc firewall chặn cổng 8080. |
| Expo Go báo không tương thích SDK | Cập nhật Expo Go, hoặc dùng development build `npx expo run:android`. |
| `401 Unauthorized` | Token bị thay thế hoặc database đã reset. Đăng xuất rồi đăng nhập lại. |
| Upload trả `422` | Sai định dạng hoặc file quá 20MB. |
| Đổi `.env` nhưng app không nhận | Chạy `npx expo start -c`. |
| Không quét được QR | Dùng `npx expo start --tunnel` cho Metro; sau đó phải đặt `EXPO_PUBLIC_API_URL` trỏ tới backend có thể truy cập từ Internet. |

## 8. Cấu trúc

```text
mobile/
├── App.js
├── app.json
├── .env.example
├── docs/TEST_CASES.md
└── src/
    ├── api/            # client.js, unishare.js
    ├── auth/           # AuthContext
    ├── components/
    ├── navigation/     # Auth stack, MainTabs theo vai trò
    ├── screens/        # student + admin screens
    ├── theme.js
    └── utils/
```
