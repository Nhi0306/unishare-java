# UniShare - Spring Boot Edition

Bản chuyển đổi từ ứng dụng Laravel `unishare_website` sang **Java 11 + Spring Boot 2.7.18**, giữ nguyên luồng nghiệp vụ, giao diện web và hợp đồng API mà app di động đang dùng.

## 1. Tính năng

- Đăng ký / đăng nhập cho sinh viên và admin (web session + Bearer token cho API).
- Sinh viên: xem thư viện tài liệu đã duyệt, tải tài liệu, đăng tài liệu mới, gửi yêu cầu tìm tài liệu, theo dõi trạng thái.
- Admin: dashboard thống kê, duyệt / từ chối tài liệu và yêu cầu, xem lịch sử người xử lý.
- REST API tương thích app Expo/React Native cũ (`data`, `links`, `meta`, snake_case, Bearer token).
- Duyệt song song an toàn: **đúng một admin thắng**, các admin đến sau nhận `409 Conflict` kèm tên và thời điểm người đã xử lý.

## 2. Công nghệ

| Thành phần | Công nghệ |
|---|---|
| Ngôn ngữ | Java 11 |
| Framework | Spring Boot 2.7.18 (Web, Security, Data JPA, Validation) |
| Template | Thymeleaf |
| Database | H2 file (`./data/unishare`) |
| Build | Maven 3.9 |
| Test | JUnit 5, Spring Boot Test, MockMvc |

> Không cần Node.js để chạy backend. Node.js chỉ cần cho app di động Expo/React Native.

## 3. Chạy ứng dụng

```powershell
cd D:\hust\web\unishare-java
D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd spring-boot:run
```

Mở <http://localhost:8080>.

Build file JAR:

```powershell
D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd -B package
java -jar target\unishare-0.0.1-SNAPSHOT.jar
```

### Tài khoản mẫu (mật khẩu: `password`)

| Email | Vai trò |
|---|---|
| `admin@unishare.test` | Admin |
| `admin2@unishare.test` | Admin (test duyệt song song) |
| `admin3@unishare.test` | Admin (test duyệt song song) |
| `student@unishare.test` | Sinh viên |
| `test@example.com` | Sinh viên |

## 4. Chống duyệt trùng khi nhiều admin bấm cùng lúc

`ApprovalService` kết hợp 3 lớp bảo vệ:

1. **Khóa bi quan** `SELECT ... FOR UPDATE` trên dòng tài liệu / yêu cầu (`findByIdForUpdate`).
2. **Cập nhật có điều kiện** `UPDATE ... WHERE status = 'PENDING'`; chỉ request đầu tiên nhận `rows = 1`.
3. **Khóa lạc quan** `@Version` trên entity để chặn ghi đè do transaction cũ.

Kết quả:

- Admin thắng: `200 OK`, `success = true`, dữ liệu đã cập nhật.
- Admin đến sau: `409 Conflict`, `success = false`, kèm:
  - `message`: "Tài liệu đã được duyệt bởi <tên> lúc <thời gian>..."
  - `reviewed_by`, `reviewed_at`, `status`.
- Không tìm thấy bản ghi: `404 Not Found`.

Chạy demo:

```powershell
pwsh -File scripts\concurrent-approve.ps1
```

Hoặc chạy test tự động:

```powershell
D:\hust\web\tools\apache-maven-3.9.9\bin\mvn.cmd -B test
```

Các test chính:

- `ApprovalConcurrencyTest`: 3 admin duyệt song song → đúng 1 thắng.
- `ApiApprovalFlowTest`: kiểm tra API 200 / 409 / 404 và nội dung thông báo.
- `WebPagesSmokeTest`: render toàn bộ trang web (bắt lỗi template / lazy loading).

## 5. API dành cho app di động

Base URL: `http://localhost:8080/api`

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
| GET | `/my-requests` | Yêu cầu của tôi |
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

## 6. Đối chiếu Laravel → Spring Boot

| Laravel | Spring Boot |
|---|---|
| `routes/api.php` | `api/Api*Controller.java` |
| `app/Http/Controllers/*` | `web/*Controller.java` |
| `app/Models/User.php`, `Document.php`... | `domain/*.java` |
| Eloquent + migrations | JPA entity + `ddl-auto=update` + seed |
| `app/Http/Middleware/RoleMiddleware.php` | `config/SecurityConfig.java` + `@PreAuthorize` |
| `resources/views/*.blade.php` | `resources/templates/**/*.html` (Thymeleaf) |
| `app/Http/Resources/*` | `api/dto/*Resource.java` |
| `database/seeders/*` | `config/DataSeeder.java` |
| `storage/app/public` | `./storage/documents` |
| `php artisan serve` | `mvn spring-boot:run` |

## 7. Cấu hình

`src/main/resources/application.properties`:

```properties
server.port=8080
spring.datasource.url=jdbc:h2:file:./data/unishare;DB_CLOSE_ON_EXIT=FALSE
unishare.storage.documents=./storage/documents
```

Dữ liệu H2 và file tài liệu nằm ngoài Git (`data/`, `storage/`).

## 8. Cấu trúc thư mục

```
unishare-java/
├── pom.xml
├── scripts/concurrent-approve.ps1
├── src/main/java/vn/hust/unishare/
│   ├── api/          # REST API + DTO
│   ├── config/       # Security, seed data
│   ├── domain/       # JPA entities
│   ├── repo/         # Spring Data repositories
│   ├── security/     # Principal, token filter
│   ├── service/      # Business logic, approval locking
│   └── web/          # MVC controllers
├── src/main/resources/
│   ├── application.properties
│   ├── static/css/
│   └── templates/
└── src/test/java/vn/hust/unishare/
```

## 9. Ghi chú chuyển đổi

- Giữ nguyên tên field JSON snake_case và cấu trúc phân trang `data / links / meta` để app cũ không phải sửa nhiều.
- App di động đổi API base URL từ `:8000` (Laravel) sang `:8080` (Spring Boot).
- App bổ sung màn hình admin: tổng quan, duyệt tài liệu, duyệt yêu cầu; hiển thị banner khi bản ghi đã được admin khác xử lý.
