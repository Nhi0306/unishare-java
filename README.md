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
- Tóm tắt tài liệu bằng AI (OpenRouter, mặc định Qwen3-32B): admin xem tóm tắt + ngôn ngữ tài liệu trước khi duyệt/từ chối; sinh viên xem tóm tắt + ngôn ngữ trước khi tải xuống.

## 2. Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Backend | Java 11, Spring Boot 2.7.18 (Web, Security, Data JPA, Validation) |
| Template | Thymeleaf |
| Database | MySQL 8.4 (database `unishare`) |
| Build | Maven 3.9 |
| Mobile | Expo SDK 58, React Native 0.88, React Navigation 7 |

## 3. Chạy backend

### MySQL

Backend dùng **MySQL 8.4** (database `unishare`, user `unishare`). MySQL hiện chạy trong Docker container `unishare-mysql`, dữ liệu lưu tại `./data/mysql`:

```powershell
# Khởi động lại container nếu đang dừng
docker start unishare-mysql

# Tạo lại container từ đầu (chỉ khi chưa có dữ liệu)
docker run -d --name unishare-mysql --restart unless-stopped -p 3306:3306 `
  -e MYSQL_ROOT_PASSWORD=unishare_root_dev `
  -e MYSQL_DATABASE=unishare `
  -e MYSQL_USER=unishare `
  -e MYSQL_PASSWORD=unishare_dev `
  -v "D:\hust\web\unishare-java\data\mysql:/var/lib/mysql" `
  mysql:8.4 --character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci
```

Thông tin kết nối đặt trong `.env` (xem mục 8).

### Chạy backend

Cách khuyến nghị (tự kiểm tra backend đã chạy chưa, tránh khởi động trùng):

```powershell
cd D:\hust\web\unishare-java
pwsh -File scripts\start-backend.ps1
```

Script chạy nền và ghi log vào `logs\backend.log`. Nếu muốn chạy trực tiếp trong terminal:

```powershell
pwsh -File scripts\start-backend.ps1 -Foreground
```

Hoặc chạy thủ công:

```powershell
cd D:\hust\web\unishare-java
D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd -B spring-boot:run
```

> Không chạy hai backend cùng lúc. Cần bật MySQL (`docker start unishare-mysql`) trước khi khởi động backend; kiểm tra cổng 8080 trước khi khởi động lại.

Mở <http://localhost:8080>.

### Tóm tắt tài liệu bằng AI (OpenRouter)

1. Mở file `unishare-java/.env`, dán OpenRouter API key vào:
   ```dotenv
   OPENROUTER_API_KEY=sk-or-v1-...
   OPENROUTER_MODEL=qwen/qwen3-32b
   ```
   (`.env` đã được `.gitignore` bỏ qua; xem mẫu ở `.env.example`.)
   Model mặc định là `qwen/qwen3-32b` vì một số model Google/OpenAI (như Gemini) bị giới hạn khu vực từ mạng hiện tại; có thể đổi `OPENROUTER_MODEL` sang model OpenRouter khác hỗ trợ `response_format` nếu cần.
2. Chạy lại backend bằng `scripts\start-backend.ps1` để đọc `.env`.
3. Tính năng hoạt động:
   - Hỗ trợ trích xuất chữ từ **PDF, DOC, DOCX, PPT, PPTX** bằng Apache Tika (chưa OCR file ảnh/PDF quét).
   - Tóm tắt luôn bằng **tiếng Việt**, kèm 3–6 ý chính và ngôn ngữ tài liệu gốc.
   - Tài liệu mới upload sẽ tự xếp hàng tóm tắt chạy nền; tài liệu cũ chưa có tóm tắt tự xếp hàng khi admin mở trang quản lý hoặc bấm **“Tạo tóm tắt cho tài liệu cũ còn thiếu”**.
   - Admin xem tóm tắt trước khi Duyệt/Từ chối và có thể bấm **Tạo lại tóm tắt AI** trên từng tài liệu.
   - Sinh viên thấy tóm tắt + ngôn ngữ tài liệu trước nút tải xuống (web và app).
   - Nếu AI lỗi hoặc chưa có key, việc duyệt/tải tài liệu vẫn hoạt động bình thường; lỗi được hiển thị cho admin.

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
server.port=${PORT:8080}
spring.datasource.url=jdbc:mysql://${MYSQL_HOST:localhost}:${MYSQL_PORT:3306}/${MYSQL_DATABASE:unishare}?useUnicode=true&characterEncoding=utf8&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
unishare.storage.documents=${UNISHARE_STORAGE_DOCUMENTS:./storage/documents}
```

Cấu hình MySQL thật nằm trong `.env` (không commit):

```dotenv
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_DATABASE=unishare
MYSQL_USER=unishare
MYSQL_PASSWORD=unishare_dev
```

Dữ liệu MySQL (bind mount `./data/mysql`) và file tài liệu nằm ngoài Git (`data/`, `storage/`). File H2 cũ `./data/unishare.mv.db` chỉ còn là bản backup, backend không dùng nữa.

## 9. Cấu trúc dự án

```text
unishare-java/
├── pom.xml
├── Dockerfile                 # Build/deploy Render (Docker runtime)
├── README.md
├── .env.example               # Mẫu cấu hình OpenRouter + MySQL
├── scripts/start-backend.ps1  # Khởi động backend, tránh chạy trùng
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
```

## 10. Deploy web lên Render

Project đã có `Dockerfile` (Maven build + JRE 17) và đọc cổng `PORT` do Render cấp.

1. Push code lên GitHub, tạo **Web Service** trên Render → chọn repo → Runtime **Docker** → Dockerfile `./Dockerfile`.
2. Tạo MySQL bên ngoài (Render không cung cấp MySQL managed; dùng Aiven, Clever Cloud, Railway...).
3. Cấu hình Environment Variables trên Render:
   - `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`.
   - Nếu nhà cung cấp MySQL yêu cầu SSL, đặt thêm `SPRING_DATASOURCE_URL=jdbc:mysql://<host>:<port>/<db>?useSSL=true&requireSSL=true&serverTimezone=UTC` (biến này ghi đè URL mặc định), `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`.
   - `OPENROUTER_API_KEY`, `OPENROUTER_MODEL=qwen/qwen3-32b`, `OPENROUTER_SITE_URL=https://<ten-app>.onrender.com`.
   - File upload: thêm Persistent Disk mount `/var/data` (gói trả phí) và đặt `UNISHARE_STORAGE_DOCUMENTS=/var/data/documents`; gói free dùng ổ tạm nên file upload sẽ mất khi deploy/restart.
4. Health Check Path: `/login`.
5. Lần chạy đầu, Hibernate tự tạo bảng và `DataInitializer` tạo dữ liệu mẫu + tài khoản demo nếu database trống.

Lưu ý gói Render Free sẽ ngủ sau thời gian không truy cập (lần mở đầu tiên chậm hơn), và không phù hợp để lưu file upload lâu dài nếu không có Persistent Disk.
