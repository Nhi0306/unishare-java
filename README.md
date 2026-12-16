# UniShare — Java Spring Boot + Expo Mobile

Hệ thống chia sẻ tài liệu UniShare gồm:

- **Backend Java 11 + Spring Boot 2.7.18** (web Thymeleaf + REST API).
- **App di động Expo SDK 58 + React Native** trong thư mục `mobile/`.

## 1. Tính năng

- Đăng ký / đăng nhập sinh viên và admin (web session + Bearer token cho API).
- Sinh viên: thư viện tài liệu đã duyệt, tải tài liệu, đăng tài liệu, gửi yêu cầu tìm tài liệu, theo dõi trạng thái.
- Admin: dashboard, duyệt / từ chối tài liệu và yêu cầu trên web **và app**.
- App admin hiển thị banner khi bản ghi đã được admin khác xử lý, kèm tên và thời điểm.
- Duyệt song song an toàn: **đúng một admin thắng**, các admin đến sau nhận `409 Conflict`.

## 2. Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Backend | Java 11, Spring Boot 2.7.18 (Web, Security, Data JPA, Validation) |
| Template | Thymeleaf |
| Database | H2 file (`./data/unishare`) |
| Build | Maven 3.9 |
| Test | JUnit 5, Spring Boot Test, MockMvc |
| Mobile | Expo SDK 58, React Native 0.88, React Navigation 7 |

## 3. Chạy backend

```powershell
cd D:\hust\web\unishare-java
D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd -B spring-boot:run
```

Mở <http://localhost:8080>.

Build JAR:

```powershell
D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd -B package
java -jar target\unishare-0.0.1-SNAPSHOT.jar
```

## 4. Chạy app trên điện thoại

```powershell
cd D:\hust\web\unishare-java\mobile
npm install        # lần đầu
npx expo start --lan
```

1. Cài **Expo Go** trên điện thoại.
2. Điện thoại và máy tính cùng Wi-Fi.
3. Quét QR trong terminal (Android: Expo Go; iOS: Camera).
4. App tự lấy IP máy tính từ Metro: `http://<LAN-IP>:8080/api`.

Ví dụ máy tính có IP `192.168.10.85` → API `http://192.168.10.85:8080/api`.

Nếu cần chỉ định thủ công, tạo `mobile/.env`:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.10.85:8080/api
```

rồi chạy `npx expo start -c`.

Cho phép firewall Windows (PowerShell Administrator):

```powershell
New-NetFirewallRule -DisplayName "UniShare API 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow
New-NetFirewallRule -DisplayName "UniShare Metro 8081" -Direction Inbound -Protocol TCP -LocalPort 8081 -Action Allow
```

Chi tiết xem [`mobile/README.md`](mobile/README.md).

## 5. Tài khoản mẫu (mật khẩu: `password`)

| Email | Vai trò |
|---|---|
| `admin@unishare.test` | Admin |
| `admin2@unishare.test` | Admin (test duyệt song song) |
| `admin3@unishare.test` | Admin (test duyệt song song) |
| `student@unishare.test` | Sinh viên |
| `test@example.com` | Sinh viên |

Mỗi tài khoản có một API token; đăng nhập cùng tài khoản trên thiết bị thứ hai sẽ làm token thiết bị đầu hết hiệu lực.

## 6. Chống duyệt trùng khi nhiều admin bấm cùng lúc

`ApprovalService` kết hợp 3 lớp bảo vệ:

1. **Khóa bi quan** `SELECT ... FOR UPDATE` trên dòng tài liệu / yêu cầu (`findByIdForUpdate`).
2. **Cập nhật có điều kiện** `UPDATE ... WHERE status = 'PENDING'`; chỉ request đầu tiên nhận `rows = 1`.
3. **Khóa lạc quan** `@Version` trên entity để chặn ghi đè do transaction cũ.

Kết quả:

- Admin thắng: `200 OK`, `success = true`.
- Admin đến sau: `409 Conflict`, `success = false`, kèm `reviewed_by`, `reviewed_at`, `status`.
- Không tìm thấy: `404 Not Found`.

Chạy demo:

```powershell
pwsh -File scripts\concurrent-approve.ps1
```

Chạy test:

```powershell
D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd -B test
```

Bộ test gồm **12 test**:

- `ApprovalConcurrencyTest`: 3 admin duyệt song song → đúng 1 thắng.
- `ApiApprovalFlowTest`: API 200 / 409 / 404 và nội dung thông báo.
- `WebPagesSmokeTest`: render toàn bộ trang web, chặn sinh viên vào trang admin.

## 7. API cho app di động

Base URL: `http://<host>:8080/api`

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/login` | Đăng nhập, trả `token` + `user` |
| POST | `/register` | Đăng ký |
| GET | `/me` | Thông tin người dùng hiện tại |
| POST | `/logout` | Thu hồi token |
| GET | `/documents` | Thư viện tài liệu đã duyệt (phân trang) |
| GET | `/documents/{id}` | Chi tiết tài liệu |
| GET | `/documents/{id}/download` | Tải tài liệu |
| POST | `/documents` | Sinh viên đăng tài liệu (multipart) |
| GET | `/my-documents` | Tài liệu của tôi |
| GET | `/requests` | Danh sách yêu cầu đã duyệt |
| POST | `/requests` | Tạo yêu cầu |
| GET | `/my/requests` | Yêu cầu của tôi |
| GET | `/categories` | Danh mục |
| GET | `/admin/dashboard` | Thống kê + bản ghi chờ duyệt |
| GET | `/admin/documents?status=pending` | Tài liệu cho admin |
| POST | `/admin/documents/{id}/approve` | Duyệt tài liệu |
| POST | `/admin/documents/{id}/reject` | Từ chối tài liệu |
| GET | `/admin/requests?status=pending` | Yêu cầu cho admin |
| POST | `/admin/requests/{id}/approve` | Duyệt yêu cầu |
| POST | `/admin/requests/{id}/reject` | Từ chối yêu cầu (body `admin_note`) |
| GET | `/admin/documents/{id}/download` | Tải tài liệu cho admin |

Gọi API cần header:

```http
Authorization: Bearer <token>
Accept: application/json
```

## 8. Cấu hình

`src/main/resources/application.properties`:

```properties
server.port=8080
spring.datasource.url=jdbc:h2:file:./data/unishare;DB_CLOSE_ON_EXIT=FALSE
unishare.storage.documents=./storage/documents
```

Dữ liệu H2 và file tài liệu nằm ngoài Git (`data/`, `storage/`).

## 9. Cấu trúc dự án

```text
unishare-java/
├── pom.xml
├── README.md
├── scripts/concurrent-approve.ps1
├── mobile/                    # Expo app (sinh viên + admin)
├── src/main/java/vn/hust/unishare/
│   ├── api/                   # REST API + DTO
│   ├── config/                # Security, seed data
│   ├── domain/                # JPA entities
│   ├── repo/                  # Spring Data repositories
│   ├── security/              # Principal, token filter
│   ├── service/               # Business logic, approval locking
│   └── web/                   # MVC controllers
├── src/main/resources/
│   ├── application.properties
│   ├── static/css/
│   └── templates/
└── src/test/java/vn/hust/unishare/
```
