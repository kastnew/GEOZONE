# BÁO CÁO TỔNG HỢP TIẾN ĐỘ & CÔNG NGHỆ DỰ ÁN GEOZONE AI
*(Tài liệu chi tiết phục vụ tổng hợp Slide Báo cáo Tiến độ Đồ án)*

---

## SLIDE 1: TỔNG QUAN DỰ ÁN & BÀI TOÁN GIẢI QUYẾT

* **Tên dự án:** **GeoZone AI** — Nền tảng Tự động Gợi ý & Lập Lịch trình Du lịch Cá nhân hóa dựa trên Tọa độ Địa lý, Thời tiết và AI.
* **Vấn đề thực tế giải quyết:**
  1. Du khách mất nhiều thời gian tự sắp xếp thứ tự tham quan, dễ bị đi đường vòng zíc-zắc tốn thời gian di chuyển.
  2. Khó cân đối ngân sách đều giữa các ngày và dễ gặp tình trạng đến nơi thì địa điểm đã đóng cửa hoặc trời mưa làm hỏng kế hoạch.
  3. Các AI Chatbot thông thường (ChatGPT/Gemini thuần) hay tự bịa giá vé, giờ mở cửa hoặc xếp sai khoảng cách địa lý.
* **Giải pháp của GeoZone AI:**
  * Tách biệt rõ: **Thuật toán Planner** lo 100% phần tính toán chính xác (lọc ngân sách, thích ứng thời tiết, đo khoảng cách GPS, tối ưu thứ tự & khung giờ) + **Bản đồ trực quan Leaflet/OpenStreetMap** vẽ lộ trình di chuyển + **AI (Gemini/RAG)** hỗ trợ tổng hợp lời dẫn tự nhiên.

---

## SLIDE 2: CÔNG NGHỆ CỐT LÕI (TECH STACK)

| Tầng hệ thống | Công nghệ áp dụng | Vai trò & File cấu hình liên quan |
| :--- | :--- | :--- |
| **Frontend (UI/UX)** | **React 18**, **Vite 5**, **Tailwind CSS** | Giao diện SPA phản hồi nhanh (`frontend/package.json`, `frontend/src/App.jsx`, `frontend/src/pages/ExplorePage.jsx`) |
| **Bản đồ số & Lộ trình** | **Leaflet.js (`^1.9.4`)** + **OpenStreetMap** | Hiển thị bản đồ nền, ghim địa điểm tùy chỉnh, vẽ đường nối lộ trình Polyline (`ExploreMap.jsx`, `PlannerResults.jsx`) |
| **Backend API** | **Node.js (ES Modules)**, **Express 4** | RESTful API chuẩn, phân lớp Route - Middleware - Controller - Service (`backend/src/app.js`, `backend/src/routes/index.js`) |
| **Cơ sở dữ liệu** | **PostgreSQL (Neon Cloud)** + **Prisma ORM** | Quản lý dữ liệu quan hệ: User, Place, Zone, SavedPlan, Favorite, KnowledgeChunk (`backend/prisma/schema.prisma`) |
| **Bảo mật & Xác thực** | **Dual-Token JWT** (`Access` 15m + `Refresh` 7d Cookie), **bcryptjs**, **Zod**, **Rate Limit** | Bảo vệ API, mã hóa mật khẩu, chống XSS/brute-force (`auth.controller.js`, `auth.middleware.js`, `token.js`) |
| **API Thời tiết** | **Open-Meteo Forecast API** | Lấy dự báo thời tiết 7 ngày miễn phí không cần API key (`backend/src/services/planner/weatherService.js`) |
| **Trí tuệ Nhân tạo** | **DeepSeek API (`deepseek-chat`)**, **HuggingFace (`Xenova/multilingual-e5-small`)** & **RAG** | Sinh lời dẫn lịch trình JSON, tạo embedding local đa ngữ & truy xuất cẩm nang bản địa theo thành phố (`backend/src/services/ai/`) |

---

## SLIDE 3: NHỮNG CHỨC NĂNG DỰ ÁN ĐÃ HOÀN THIỆN

1. **Hệ thống Xác thực & Quản lý Tài khoản (Hoàn thiện 100%):**
   * Đăng ký, Đăng nhập, Đăng xuất, Đổi mật khẩu, Tự động gia hạn phiên bằng **Refresh Token Rotation** (`HttpOnly Cookie`).
   * Phân quyền `USER` / `ADMIN`, bảo vệ tài nguyên theo chủ sở hữu (`checkOwner.js`).
   * *File liên quan:* `auth.controller.js`, `user.controller.js`, `auth.middleware.js`, `token.js`, `AuthModal.jsx`, `AccountPage.jsx`.
2. **Khám phá Địa điểm & Tương tác Bản đồ (Hoàn thiện 100%):**
   * Hỗ trợ 5 thành phố du lịch (**Huế, Đà Nẵng, Hà Nội, Hạ Long, Ninh Bình**).
   * Tìm kiếm, lọc theo từ khóa, thẻ sở thích (`tags`), khu vực, giá vé, trạng thái đang mở cửa; lưu danh sách Yêu thích và Giỏ chuyến đi.
   * *File liên quan:* `place.controller.js`, `place.service.js`, `ExplorePage.jsx`, `ExploreMap.jsx`, `FavoritesPage.jsx`.
3. **Bộ máy Lập Lịch trình Thông minh Planner + Thời tiết (Hoàn thiện 100%):**
   * Chạy được cả chế độ **Thuần thuật toán (`skipAi: true`)** trả kết quả tức thì để kiểm tra lộ trình và chế độ **Kết hợp AI**.
   * Tự động lấy dự báo thời tiết, chia ngày theo cụm tọa độ GPS, cân bằng tiền từng ngày, tối ưu thứ tự đi ngắn nhất theo giờ mở cửa Sáng – Trưa – Chiều – Tối, và vẽ lộ trình lên bản đồ.
   * *File liên quan:* Toàn bộ thư mục `backend/src/services/planner/`, `plan.controller.js`, `PlannerSidebar.jsx`, `PlannerResults.jsx`.
4. **Hoán đổi Địa điểm Động (Dynamic Swap) & Lưu Chuyến đi (Hoàn thiện 100%):**
   * Đổi một địa điểm bất kỳ sang điểm thay thế gần đó trong bán kính GPS `<= 5 km` và **không trùng lặp** với các điểm đã có trong các ngày khác.
   * Lưu lịch trình vào tài khoản, xem lại chi tiết, xóa hoặc chia sẻ qua `share_token`.
   * *File liên quan:* `dynamicSwapEngine.js`, `swap.controller.js`, `SwapModal.jsx`, `TripsPage.jsx`, `SavedPlans`.
5. **Mở rộng Dữ liệu Địa điểm Các Thành phố & Cẩm nang Bản địa (Hoàn thiện 100%):**
   * Chuẩn hóa và đồng bộ **388 địa điểm** cho 5 thành phố trọng điểm (**Hà Nội: 105, Đà Nẵng: 94, Huế: 67, Ninh Bình: 62, Hạ Long: 60**) tại `frontend/src/data/` & `data/raw/`, đồng thời bổ sung dữ liệu thô mở rộng cho 4 thành phố mới (**TP.HCM: 58, Phú Quốc: 60, Đà Lạt: 52, Hội An: 41**).
   * Hoàn thiện bộ cẩm nang du lịch bản địa (`data/knowledge_base/*_travel_guide.txt`, `danang_culture_rules.md`, `danang_food_guide.md`, `travel_tips_zones.md`) và sinh sẵn **876 vector chunks** tách riêng theo từng thành phố (`da-nang`: 163, `ha-long`: 197, `ha-noi`: 193, `hue`: 176, `ninh-binh`: 147).
   * *File liên quan:* `data/raw/*.json`, `frontend/src/data/*.json`, `data/seed/seed.js`, `data/knowledge_base/`, `data/knowledge_base/vectors/*.vectors.json`.
6. **Kết nối AI (DeepSeek) & Hệ thống RAG Truy xuất Cẩm nang (Hoàn thiện 100%):**
   * Kết nối **DeepSeek (`deepseek-chat`)** qua REST API chuẩn OpenAI-compatible (`response_format: { type: 'json_object' }`) cho cả 2 chiến lược `directJsonStrategy.js` và `ragStrategy.js`.
   * Triển khai **Embedding local** bằng `@huggingface/transformers` (`Xenova/multilingual-e5-small`, tự động gắn tiền tố `query:`/`passage:`), quản lý Vector Store tách theo thành phố (`storesByCity`) nạp tự động khi khởi động server (`server.js`), lọc nhiễu bằng Semantic Search với `RAG_TOP_K = 2` và `RAG_MIN_SCORE = 0.87`.
   * *File liên quan:* `llmClient.js`, `embedder.js`, `vectorStore.js`, `knowledgeRetriever.js`, `ingestKnowledge.js`, `ragStrategy.js`, `directJsonStrategy.js`, `server.js`.
7. **Đồng bộ Giao diện Frontend phù hợp với Backend AI & RAG (Hoàn thiện 100%):**
   * Gỡ bỏ hardcode `skipAi: true` trong `api.js`, truyền động `skipAi` và `enableRag` từ giao diện xuống endpoint `/api/v1/ai/generate-plan`.
   * Bổ sung bộ chọn **3 chế độ diễn đạt AI** trên `PlannerSidebar.jsx` (**AI + Cẩm nang RAG**, **AI cơ bản (No-RAG)**, **Thuật toán thuần**) qua state `aiMode` tại `ExplorePage.jsx`.
   * Nâng cấp `PlannerResults.jsx` và `Planner.css` để hiển thị badge chiến lược (`RAG_AUGMENTED`, `DIRECT_JSON`, `PLANNER_ONLY`), tóm tắt tổng quan `overallSummary`, mô tả `aiDescription`, khung **"Cẩm nang bản địa"** (`aiTravelTip`) cho từng địa điểm và các bước skeleton loading tương ứng.
   * *File liên quan:* `frontend/src/services/api.js`, `frontend/src/pages/ExplorePage.jsx`, `frontend/src/components/planner/PlannerSidebar.jsx`, `frontend/src/components/planner/PlannerResults.jsx`, `frontend/src/styles/Planner.css`.

---

## SLIDE 4 & 5: PHÂN TÍCH CHUYÊN SÂU — CÁC THUẬT TOÁN TRONG PLANNER ENGINE

Phân hệ Planner (`backend/src/services/planner/`) được thiết kế theo mô hình **Pipeline 6 bước kết hợp Vòng lặp Phản hồi Tự sửa lỗi (Closed-loop Feedback)**:

### Bước 0: Tích hợp Dự báo Thời tiết Thực tế (`weatherService.js`)
* Gọi **Open-Meteo API** theo tọa độ thành phố và múi giờ `Asia/Ho_Chi_Minh` (dự báo từ hôm nay tới tối đa 7 ngày).
* Chuyển mã thời tiết WMO sang 3 trạng thái: `SUNNY` (Nắng), `CLOUDY` (Mát mẻ), `RAINY` (Mưa/Giông) kèm nhiệt độ và lời khuyên.
* Có timeout `2000ms` và cơ chế **Fallback an toàn** về `CLOUDY` nếu mất mạng, đảm bảo hệ thống không bao giờ gián đoạn.

### Bước 1: Lọc Ứng viên Đa ràng buộc (`candidateFilter.js`)
* **Kiểm soát trần ngân sách đơn lẻ (`maxSinglePlaceCost`):** Loại bỏ địa điểm có vé đơn lẻ vượt quá **65% tổng ngân sách cả chuyến đi**.
* **Bảo vệ địa điểm miễn phí (`0đ`) & Điểm `Must-Visit`:** Các điểm miễn phí và điểm khách đã tự thêm vào **Giỏ Chuyến đi (`mustVisitIds`)** luôn được giữ lại, vượt qua mọi bộ lọc tags hay trần chi phí.
* **Ngưỡng chất lượng & thời lượng:** Loại bỏ điểm có `rating < 3.0` hoặc thời gian chơi quá dài (`> 360 phút`).
* **Fallback 2 tầng & Đa nguồn:** Tự động lấy dữ liệu từ **PostgreSQL**; nếu thành phố chưa được seed vào DB thì tự đọc dự phòng từ `frontend/src/data/*.json`, đồng thời ưu tiên nạp bổ sung cho các khu vực còn thiếu để đảm bảo tối thiểu `days * 6` ứng viên.

### Bước 2: Mô hình Chấm điểm Đa tiêu chí 2 Pha (`placeScorer.js`)
* **Pha 1 — Chấm điểm cơ sở có trọng số (`scorePlaces`):**
  $$\text{BaseScore}(i) = 0.5 \times \text{PreferenceScore}(i) + 0.3 \times \text{RatingScore}(i) + 0.2 \times \text{CostScore}(i)$$
  * `PreferenceScore`: Tỷ lệ tags trùng với sở thích người dùng.
  * `RatingScore`: Chuẩn hóa điểm đánh giá thực tế (`rating / 5.0`).
  * `CostScore` **theo Ngưỡng Trung bình (`Threshold Cost Scoring`)**: Tính mức chi tiêu trung bình 1 điểm (`avgPlaceBudget = dailyBudget / 4`); nếu `estimatedCost <= avgPlaceBudget` thì cộng chung **`costScore = 1.0`** (không thiên vị `0đ`), ngược lại `0.0`.
  * **Ưu tiên `Must-Visit`:** Điểm khách chọn vào Chuyến đi được gắn cờ `isMustVisit = true` và đạt **`totalScore = 2.0`** (mức tối đa).
* **Pha 2 — Thuật toán Phạt Trùng lặp Loại hình (`Diversity Penalty`):**
  * Chống tình trạng cả ngày chỉ toàn quán ăn hoặc toàn chùa chiền.
  * Đếm số lần xuất hiện của cùng loại hình chính (`tags[0]`) trong khu vực: lần 1 phạt `0`, lần 2 phạt `0.08`, từ lần 3 trở đi phạt lũy tiến `0.15 * số lần`.
* **Hàm thích ứng thời tiết theo ngày (`applyWeatherAdjustment`):**
  * Chỉ gọi **1 lần cho mỗi ngày** ở Bước 4 (không bị tính đúp): Ngày **Mưa** trừ `0.25 – 0.35` điểm các điểm ngoài trời (`beach`, `nature`, `adventure`) và cộng `+0.15` cho điểm trong nhà/ẩm thực (`food`, `culture`); ngày **Nắng** cộng `+0.05` cho điểm ngoài trời.

### Bước 3: Chuẩn hóa Tọa độ & Công thức Khoảng cách GPS (`zoneGrouper.js`)
* Triển khai **công thức Haversine (`calculateDistanceKm`)** tính khoảng cách đường chim bay (km) chính xác giữa 2 tọa độ `(lat, lng)` trên bề mặt Trái Đất.
* Tự động tính tọa độ tâm từng Zone và bù tọa độ cho những điểm bị thiếu GPS, đồng thời đánh giá sức mạnh Zone theo trung bình **Top-4** địa điểm cao nhất.

### Bước 4: Phân bổ Ngày theo Cụm GPS (Bán kính 8 km), Ngân sách Cân bằng & Vòng lặp Phản hồi (`dayAllocator.js`)
* **Bỏ khóa cứng `zoneId` & Siết bán kính cụm cứng (`Hard Radius <= 8 km`):** Chỉ nhặt các điểm phụ trong bán kính `<= 8 km` quanh điểm Mỏ Neo (chỉ nới tối đa `15 km` khi thiếu điểm), loại bỏ hiện tượng đi lòng vòng sang ngoại ô xa.
* **Quỹ Ngân sách Cân bằng Động (Rolling Budget):**
  * Hạn mức ngày: $\text{dailyTarget} = \frac{\text{Ngân sách còn lại}}{\text{Số ngày còn lại}}$, cho phép trần tối đa $+20\%$. Phần tiền dư/thiếu của ngày hôm trước tự động điều chỉnh hạn mức cho ngày hôm sau.
* **Chọn theo Cụm Mỏ Neo (Anchor) & Bắt buộc có `Must-Visit`:**
  * Ưu tiên chọn các điểm `isMustVisit` làm **Tâm Mỏ Neo** trước, sau đó nhặt tiếp (tối đa **6 điểm/ngày**, dừng sớm khi đủ ~8 tiếng hoặc hết ngân sách ngày) theo hàm suy giảm mũ:
    $$\text{PickScore} = (\text{Điểm địa điểm} \times 0.6) + (e^{-0.25 \times \text{distKm}} \times 0.4) + \text{Bonus nhẹ (+0.05) nếu cùng Zone}$$
  * Quản lý tập `usedPlaceIds` xuyên suốt chuyến đi để **tuyệt đối không trùng địa điểm giữa các ngày**.
* **Vòng lặp Phản hồi Tự sửa lỗi 2 cấp (Feedback Loop với Bước 5):**
  * Sau khi nhặt xong bộ điểm của 1 ngày, gọi `validateDaySchedule()` của Bước 5 kiểm tra:
    * *Cấp 1:* Nếu bị kẹt giờ mở/đóng cửa, cộng Penalty `-0.6` cho đúng điểm gây xung đột (bảo vệ `isMustVisit`) rồi chọn lại điểm khác thay thế.
    * *Cấp 2:* Nếu sau khi đổi vẫn chật giờ, tự động **rút bớt 1 điểm** (ví dụ từ 6 xuống 5) để giải phóng quỹ thời gian, đảm bảo 100% ngày nào cũng xếp được lịch trình hợp lệ.

### Bước 5: Tối ưu Lộ trình & Khung giờ (`timeSlotScheduler.js`)
* **Thuật toán Sinh Hoán Vị có Cắt tỉa nhánh (Backtracking with Pruning):**
  * Vì số điểm mỗi ngày nhỏ ($N \le 7$, tức tối đa $24$–$720$ hoán vị với 4–6 điểm), thuật toán duyệt toàn bộ không gian hoán vị để tìm **nghiệm tối ưu toàn cục** (fallback sang **Nearest Neighbor** nếu $N > 7$).
  * **Cắt tỉa nhánh sớm:** Loại bỏ ngay các nhánh đến sau giờ đóng cửa (`closingTime`), quá giờ kết thúc ngày (`endTime`), hoặc chờ quá lâu vào ban ngày. (Riêng điểm buổi tối mở từ `16:00` trở đi được phép đợi đến đúng giờ mở cửa vào cuối ngày).
  * **Tối ưu đa mục tiêu:** Tổng quãng đường (km) ngắn nhất + Thưởng điểm nếu quán ăn (`food`) rơi đúng khung Trưa (`11:00–13:30`) / Tối (`17:30–20:30`), điểm `nightlife` nằm từ `17:30` trở đi + Phạt nhẹ nếu nhảy qua lại giữa các Zone.
* **Tính thời gian di chuyển động & Nghỉ trưa/ăn tối 1 tiếng 30 phút (90p):** $\text{TravelMins} = \max\left(10,\ \text{round}\left(\frac{\text{DistanceKm}}{25} \times 60\right) + 5\right)$ phút; đồng thời **luôn chèn +90 phút (1h30p) nghỉ trưa** ngay sau khi điểm cuối buổi sáng kết thúc ($\le 12:30$) và **+90 phút nghỉ/ăn tối** ở khung `17:00–19:00`.

### Hoán đổi Địa điểm Động (`dynamicSwapEngine.js` & `SwapModal.jsx`)
* Không bị khóa cứng theo `zoneId`. Khi bấm `⇄ Đổi`, Frontend gọi thẳng sang `dynamicSwapEngine.js` (`returnMultiple: true`) để lấy **Top 8 gợi ý đã chấm điểm**.
* Kiểm tra đủ **4 điều kiện**: không trùng với điểm đã có trong mọi ngày + vừa ngân sách còn lại (`remainingBudget`) + mở cửa khớp `slotStartTime` + thời lượng vừa quỹ thời gian ngày, ưu tiên bán kính GPS `<= 5 km`.

---

## SLIDE 6 & 7: CƠ CHẾ LẤY BẢN ĐỒ & HIỂN THỊ LỘ TRÌNH TRÊN BẢN ĐỒ

Đây là phần trực quan hóa trọng tâm của hệ thống, kết nối trực tiếp kết quả thuật toán Backend với giao diện người dùng:

### 1. Làm sao để lấy được Bản đồ nền? (Map Tile Fetching)
* **Thư viện:** Sử dụng **Leaflet.js (`leaflet ^1.9.4`)** — thư viện bản đồ web nhẹ, mã nguồn mở và phổ biến nhất cho React.
* **Nguồn dữ liệu bản đồ (Tile Server):** Kết nối trực tiếp tới **OpenStreetMap Tile Layer**:
  ```javascript
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  ```
* **Ưu điểm:** Hoàn toàn **miễn phí**, không cần thẻ tín dụng hay API Key như Google Maps/Mapbox, tải từng ô ảnh bản đồ (tiles) theo mức thu phóng (`z`) và tọa độ (`x, y`) mượt mà. Ngoài ra còn gắn sẵn 2 marker chủ quyền biển đảo Việt Nam (*Quần đảo Hoàng Sa* và *Quần đảo Trường Sa*).
* *File code:* `frontend/src/components/explore/ExploreMap.jsx` (dòng 29–50) và `frontend/src/components/planner/PlannerResults.jsx` (dòng 28–31).

### 2. Làm sao để hiển thị các Điểm & Lộ trình lên Bản đồ?
Quy trình vẽ bản đồ được chia thành **2 chế độ** rõ rệt:

#### A. Ở chế độ Khám phá (`ExploreMap.jsx`):
1. Khi chọn thành phố (`cityConfig`), bản đồ gọi `map.flyTo(cityConfig.center, 12)` để bay mượt tới thành phố đó.
2. Duyệt toàn bộ danh sách địa điểm (`places`), lấy cặp tọa độ `[place.latitude, place.longitude]`.
3. Tạo ghim hình giọt nước bằng CSS/HTML tùy chỉnh thông qua `L.divIcon`: đổi màu tự động theo trạng thái (Đỏ hồng nếu đang chọn, Xanh dương nếu đã thêm vào chuyến đi, Màu chủ đạo thành phố nếu mặc định).
4. Gắn Popup thông tin (tên, giờ mở cửa, giá vé, nút thêm vào chuyến đi) lên từng `L.marker`.

#### B. Ở chế độ Lập Lịch trình — Vẽ Lộ trình Đa ngày (`PlannerResults.jsx`):
1. **Nhận dữ liệu đã chuẩn hóa từ `api.js`:** Sau khi Backend chạy xong Bước 5, mảng `plan.days` đã chứa danh sách địa điểm **theo đúng thứ tự thời gian tối ưu** (`08:00 ➔ 09:12 ➔ 10:57...`), kèm tọa độ `[latitude, longitude]` và `travelTimeFromPrev`, `distanceFromPrevKm`.
2. **Phân màu theo từng ngày:** Định nghĩa bảng màu `DAY_COLORS = ['#2563eb' (Xanh dương - Ngày 1), '#16a34a' (Xanh lá - Ngày 2), '#d97706' (Cam - Ngày 3), '#c026d3' (Tím - Ngày 4)]`.
3. **Vẽ Ghim đánh số thứ tự (`1, 2, 3...`):**
   * Với mỗi điểm thứ `pIdx` trong ngày `dIdx`, tạo `L.divIcon` hình tròn nền màu `dayColor`, chữ số trắng (`1`, `2`, `3`...) đặt tại `[place.latitude, place.longitude]`.
   * Gắn Popup chi tiết: Ngày, Thứ tự điểm, Tên địa điểm, Khung giờ (`🕒 08:00 - 09:00`), Khoảng cách & thời gian di chuyển từ điểm trước (`🛵 ~12 phút · 3.02 km`), và Giá vé.
4. **Vẽ Đường nối Lộ trình (Route Polyline):**
   * Gom các tọa độ trong cùng một ngày theo đúng thứ tự vào mảng `latlngs`.
   * Gọi `L.polyline(latlngs, { color: dayColor, weight: 4, opacity: 0.85, dashArray: '6, 8' })` để vẽ đường nối nét đứt nối liền từ Điểm 1 ➔ Điểm 2 ➔ Điểm 3... của ngày đó.
5. **Tự động căn khung nhìn (`Auto FitBounds`):**
   * Dùng `L.latLngBounds` mở rộng bao trùm mọi điểm của tất cả các ngày.
   * Gọi `map.invalidateSize()` (tránh lỗi trắng khung khi render sau loading) và `map.fitBounds(bounds, { padding: [40, 40] })` để bản đồ tự động zoom vừa khít toàn bộ lộ trình.

---

## SLIDE 8: KIỂM THỬ & TRẠNG THÁI HIỆN TẠI

* **Kiểm thử tự động Backend (`backend/test/`):**
  * `backend/test/auth.test.js`: Kiểm thử luồng đăng ký, đăng nhập, refresh token, đổi mật khẩu.
  * `backend/test/business_apis.test.js`: Kiểm thử API Saved Plans, Favorites, Admin CRUD.
  * `backend/test/planner.test.js`: **PASS 100% (8/8 test + Fallback thời tiết)** — kiểm chứng Haversine GPS, Chấm điểm `rating` + Phạt lặp loại, Threshold `costScore`, Thích ứng thời tiết, Hard Radius 8 km, Must-Visit Guarantee, Sinh hoán vị mở/đóng cửa, Nghỉ trưa/tối 1h30p và Vòng lặp Phản hồi 2 cấp.
* **Kiểm thử giao diện Web thực tế (`http://localhost:3000`):**
  * Build Frontend (`vite build`) thành công 0 lỗi.
  * Đã kiểm tra chạy thực tế với nhiều thành phố (Huế, Đà Nẵng) và nhiều ngày (2 ngày, 4 ngày): hiển thị đầy đủ lịch trình Sáng–Trưa–Chiều–Tối, thời tiết từng ngày, nút đổi địa điểm không trùng lặp và vẽ lộ trình 4 màu rõ nét trên bản đồ.
* **Hoàn thiện AI & RAG trên toàn bộ 5 thành phố:**
  * Đã chạy `npm --prefix backend run rag:ingest` tạo đầy đủ **876 vector chunks** cho cả 5 thành phố (`da-nang`, `ha-long`, `ha-noi`, `hue`, `ninh-binh`) và tự động nạp vào `storesByCity` khi Backend khởi động.
  * Đã kết nối hoàn chỉnh luồng **Frontend (`aiMode`: `rag` | `direct` | `fast`) ➔ Backend (`/api/v1/ai/generate-plan`) ➔ Planner + RAG + DeepSeek**, hiển thị trực quan lời dẫn AI và mẹo cẩm nang bản địa trên từng điểm đến.
