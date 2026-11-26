# Hướng Dẫn Kiến Trúc & Chiến Lược Triển Khai (Deployment Guide)
## Phương Án Tách Biệt Frontend và Backend cho EnglishMate

Tài liệu này phân tích chi tiết hiện trạng kiến trúc của dự án **EnglishMate** và cung cấp các chiến lược triển khai khi muốn tách riêng Frontend (Giao diện) và Backend (Xử lý logic, dữ liệu).

---

## 1. Hiện Trạng Kiến Trúc EnglishMate

Hiện tại, EnglishMate đang được tổ chức theo mô hình **Monolithic Server-Side Rendering (SSR)** bằng Python Flask:
- **Giao diện (Frontend):** Sử dụng Jinja2 Templates trong thư mục `app/frontend/templates/` (`base.html`, `learning/`, `exams/`, `admin/`, v.v.). Máy chủ Flask biên dịch dữ liệu trực tiếp vào HTML trước khi phản hồi về trình duyệt.
- **Tài nguyên tĩnh (Static Assets):** Toàn bộ CSS, Vanilla JS, hình ảnh, file âm thanh phát âm nằm trong `app/frontend/static/`.
- **Xác thực (Authentication):** Sử dụng `Flask-Login` với session cookie được mã hóa phía máy chủ.
- **API:** Đã có sẵn một lớp REST API ban đầu tại `app/backend/api/v1/` (`/api/v1/lessons`, `/api/v1/vocab`, `/api/v1/quizzes`, v.v.), có cấu hình sẵn CORS và miễn trừ CSRF.

Vì mã HTML phụ thuộc vào công cụ Jinja2 của Flask, bạn **không thể** đơn thuần upload thư mục `templates/` lên các dịch vụ static hosting (như Vercel/Netlify) mà không có backend chạy kèm.

Dưới đây là **3 kịch bản triển khai riêng** phù hợp với từng mục tiêu thực tế.

---

## 2. Kịch Bản 1: Tách Hoàn Toàn 2 Ứng Dụng Độc Lập (Frontend SPA + Backend Pure REST API)

> **Mục tiêu:** Viết lại giao diện người dùng bằng framework hiện đại (React, Vue, Vite, Next.js, hoặc ứng dụng di động Flutter/React Native) và chuyển đổi Flask thành Headless REST API.

```mermaid
graph LR
    User[Trình duyệt / Mobile App] -->|Truy cập giao diện| FE[Frontend: React/Vue trên Vercel/Netlify]
    FE -->|Gọi REST API / JSON| BE[Backend: Flask API trên VPS/Render]
    BE -->|Query/Save| DB[(PostgreSQL / SQLite)]
```

### 2.1. Nơi lưu trữ & Triển khai
- **Frontend:**
  - Build thành các tệp tĩnh (HTML/CSS/JS) hoặc server Node.js.
  - Deploy lên: **Vercel**, **Netlify**, hoặc **Cloudflare Pages** (miễn phí, có mạng lưới CDN toàn cầu).
- **Backend:**
  - Chạy ứng dụng Python Flask qua Gunicorn.
  - Deploy lên: **VPS riêng (Ubuntu + Docker + Nginx)**, **Render**, **Railway**, hoặc **Fly.io**.

### 2.2. Những thay đổi bắt buộc trong Codebase
1. **Chuyển đổi các routes sang JSON API:**
   - Thay vì trả về `render_template(...)`, các route cần trả về dữ liệu chuẩn JSON: `return jsonify({"status": "success", "data": ...})`.
   - Mở rộng thêm API cho các phần còn thiếu: Xác thực tài khoản (`/api/v1/auth/*`), Thi thử TOEIC/Exams (`/api/v1/exams/*`), Gamification (`/api/v1/gamification/*`), Quản trị (`/api/v1/admin/*`).
2. **Cơ chế Xác thực (Authentication):**
   - Không thể dùng session cookie thông thường nếu Frontend và Backend ở hai domain hoàn toàn khác nhau (bị chặn bởi chính sách Third-Party Cookie của trình duyệt).
   - **Giải pháp khuyên dùng:** Sử dụng **JWT (JSON Web Token)**:
     - Gửi Access Token qua header `Authorization: Bearer <token>`.
     - Refresh Token được lưu trong `HttpOnly; SameSite=None; Secure` Cookie.
3. **Cấu hình CORS (Cross-Origin Resource Sharing):**
   - Đặt biến môi trường trong file `.env` ở Backend để cho phép domain Frontend gọi API:
     ```env
     CORS_ALLOWED_ORIGINS=https://app.englishmate.vn,http://localhost:5173
     ```
   - Trong `app/__init__.py`, CORS đã được thiết lập hỗ trợ cấu hình này qua `flask_cors`.
4. **Bảo mật CSRF:**
   - Bỏ kiểm tra CSRF token dạng form HTML đối với các route API (đã được cấu hình tự động cho `api_v1_bp`).

---

## 3. Kịch Bản 2: Giữ Nguyên Jinja2 Templates + Tách Riêng Hạ Tầng Static Assets & CDN

> **Mục tiêu:** Không cần viết lại code giao diện nhưng muốn giảm tải 70-80% cho máy chủ Flask, tăng tốc độ tải trang tối đa nhờ CDN phân phối tài nguyên tĩnh và file phát âm audio.

```mermaid
graph TD
    Client[Người dùng] --> Proxy[Cloudflare / Nginx Reverse Proxy]
    Proxy -->|Yêu cầu /static/*, ảnh, audio| CDN[Cloudflare R2 / AWS S3 + CloudFront]
    Proxy -->|Yêu cầu render trang HTML & API| App[Cụm Flask Gunicorn Server]
    App --> DB[(Database)]
```

### 3.1. Phân chia trách nhiệm
- **Tầng Static & Media:**
  - Chuyển toàn bộ nội dung trong `app/frontend/static/` (CSS, JS, Fonts) và các file Audio/Uploads lên **Object Storage** (như Cloudflare R2, AWS S3, BunnyCDN) kết hợp CDN.
  - Phục vụ qua subdomain riêng, ví dụ: `https://cdn.englishmate.vn/static/...`.
- **Tầng Application Server (Flask):**
  - Chuyên tâm xử lý nghiệp vụ render HTML và truy vấn cơ sở dữ liệu, không bị nghẽn I/O khi người dùng tải các file âm thanh hoặc hình ảnh nặng.

### 3.2. Cấu hình Nginx Reverse Proxy
Bạn có thể tận dụng file cấu hình sẵn có tại `deployment/nginx_load_balancer.conf`:
```nginx
# Phân luồng static assets sang CDN hoặc storage riêng
location /static/ {
    alias /var/www/englishmate/app/frontend/static/;
    # Hoặc proxy_pass https://cdn.englishmate.vn/static/;
    expires 30d;
    add_header Cache-Control "public, max-age=2592000, immutable";
    access_log off;
}

# Các request logic gửi về cụm máy chủ Flask Gunicorn
location / {
    proxy_pass http://englishmate_cluster;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

---

## 4. Kịch Bản 3: Tách Theo Domain Gom Qua Nginx Reverse Proxy (BFF Pattern / Same-Origin)

> **Mục tiêu:** Phát triển Frontend (React/Vue/Next.js) và Backend (Flask) riêng rẽ, nhưng muốn tránh triệt để các rắc rối về CORS và Third-Party Cookies.

```mermaid
graph TD
    Client[Trình duyệt người dùng] -->|https://englishmate.vn| Nginx[Nginx Reverse Proxy]
    Nginx -->|Đường dẫn /api/*| Backend[Flask API: Port 5000]
    Nginx -->|Mọi đường dẫn khác /*| Frontend[Frontend React/Vue: Port 3000 hoặc Static Dist]
    Backend --> DB[(Database)]
```

### 4.1. Cơ chế hoạt động
Cả hai ứng dụng đều chạy trên cùng một máy chủ VPS (hoặc chung mạng nội bộ Docker):
- Frontend lắng nghe cổng nội bộ `3000` (hoặc build sẵn vào thư mục `/var/www/frontend/dist`).
- Backend Flask lắng nghe cổng nội bộ `5000` (Gunicorn).
- Cổng 80/443 do **Nginx** quản lý.

### 4.2. Cấu hình Nginx mẫu
```nginx
server {
    listen 443 ssl http2;
    server_name englishmate.vn;

    # SSL TLS Configuration...
    ssl_certificate /etc/letsencrypt/live/englishmate.vn/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/englishmate.vn/privkey.pem;

    # 1. Toàn bộ route /api/ được chuyển tiếp sang Flask Backend
    location /api/ {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # 2. Toàn bộ các route giao diện người dùng chuyển sang Frontend
    location / {
        # Nếu Frontend là SPA build tĩnh:
        root /var/www/frontend/dist;
        try_files $uri $uri/ /index.html;

        # Hoặc nếu Frontend là Next.js / Nuxt SSR:
        # proxy_pass http://127.0.0.1:3000;
    }
}
```

### 4.3. Lợi thế vượt trội:
- **Không lỗi CORS:** Cả giao diện và API đều cùng domain `https://englishmate.vn` (`Same-Origin`).
- **Bảo mật Cookie tự nhiên:** Cookie đăng nhập được trình duyệt tự động gửi kèm an toàn mà không cần cấu hình Cross-Domain phức tạp.

---

## 5. Bảng So Sánh Chi Tiết

| Tiêu chí | Kịch bản 1: Tách SPA + API hoàn toàn | Kịch bản 2: Giữ Jinja2 + Tách Static CDN | Kịch bản 3: Gom chung qua Nginx Reverse Proxy |
| :--- | :--- | :--- | :--- |
| **Khối lượng công việc** | **Rất lớn** (Phải viết lại UI và toàn bộ API) | **Gần như bằng 0** (Chỉ cấu hình hạ tầng) | **Lớn** (Vẫn phải viết lại UI, nhưng backend dễ hơn) |
| **Vấn đề CORS & Cookie** | Cần xử lý kỹ JWT hoặc Cross-site cookies | Không gặp vấn đề | Không gặp vấn đề (Chung domain) |
| **Tối ưu tốc độ tải** | Tải trang sau ban đầu rất nhanh (SPA) | Tối ưu 70-80% băng thông tĩnh qua CDN | Rất nhanh, hỗ trợ cả SPA & Micro-services |
| **Khả năng mở rộng (Scale)**| Rất cao, scale độc lập FE và BE | Tốt, scale cụm Gunicorn qua Load Balancer | Rất cao, linh hoạt bổ sung container |
| **Tương thích test hiện có** | Cần viết lại bộ test frontend | 100% tương thích 243+ pytest hiện tại | Backend API tương thích hoàn toàn |

---

## 6. Lời Khuyên và Lộ Trình Triển Khai Cho EnglishMate

1. **Giai đoạn Hiện Tại (Khuyên dùng Kịch bản 2):**
   - Nếu mục tiêu là đưa sản phẩm lên môi trường thực tế nhanh chóng, tiết kiệm chi phí và ổn định:
   - Sử dụng **Kịch bản 2**: Giữ nguyên kiến trúc Flask Monolith hiện tại, kích hoạt file cấu hình [`deployment/nginx_load_balancer.conf`](deployment/nginx_load_balancer.conf), đưa static assets qua Cloudflare CDN. Toàn bộ 243+ automated test cases hiện có sẽ tiếp tục hoạt động chính xác 100%.

2. **Giai đoạn Mở Rộng / Mobile App (Chuyển tiếp Kịch bản 3 hoặc Kịch bản 1):**
   - Khi cần phát triển App di động hoặc giao diện SPA chuyên sâu:
   - Tiếp tục hoàn thiện các endpoint trong `app/backend/api/v1/`.
   - Triển khai theo **Kịch bản 3** trước để tránh lỗi CORS trong giai đoạn phát triển web, sau đó mở rộng API hoàn chỉnh cho Mobile App.
