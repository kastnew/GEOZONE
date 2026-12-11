# Báo cáo Triển khai RAG (HuggingFace Local + DeepSeek) & Đồng bộ Frontend

Tài liệu này tổng hợp toàn bộ các thay đổi đã thực hiện cho phần **RAG (Retrieval-Augmented Generation)** ở Backend và **giao diện người dùng** ở Frontend trong dự án **GeoZone AI**.

---

## 1. Tổng quan kiến trúc đã triển khai

- **LLM Generator**: Chuyển từ Google Gemini sang **DeepSeek** (`deepseek-chat`) qua REST API chuẩn OpenAI-compatible, ép đầu ra JSON (`response_format: { type: 'json_object' }`).
- **Embedding Model**: Chuyển sang **HuggingFace chạy local** qua `@huggingface/transformers` với model **`Xenova/multilingual-e5-small`** (hỗ trợ tiếng Việt đa ngôn ngữ, tự động gắn tiền tố `query:` / `passage:`). Sau lần tải đầu tiên về cache local, việc tạo vector cho truy vấn chạy hoàn toàn offline.
- **Vector Store tách theo thành phố**: Không dùng chung một mảng lẫn lộn; dữ liệu vector được tách thành từng file theo thành phố (`data/knowledge_base/vectors/*.vectors.json`) và nạp vào `Map` theo thành phố (`storesByCity`) khi server khởi động.
- **Chunking & Lọc nhiễu**:
  - Đọc các file `.md` trong `data/knowledge_base/`, tách theo heading `##`/`###`, nếu mục dài hơn `RAG_CHUNK_SIZE` (`800` ký tự) thì cắt tiếp với độ gối đầu `RAG_CHUNK_OVERLAP` (`120` ký tự).
  - Bỏ lọc cứng theo `placeId`, dùng Semantic Search theo thành phố kết hợp `RAG_TOP_K=2` và ngưỡng tương đồng tối thiểu `RAG_MIN_SCORE=0.87` để tránh kéo nhầm mẹo của địa điểm khác.
- **Đồng bộ Frontend**: Cho phép chọn trực tiếp 3 chế độ trên giao diện Planner (`AI + Cẩm nang RAG`, `AI cơ bản (No-RAG)`, `Thuật toán thuần`) và hiển thị `overallSummary`, `aiDescription`, `aiTravelTip` trên từng địa điểm.

---

## 2. Chi tiết các file đã THÊM và SỬA ở Backend

### 2.1. Cấu hình & Package
- **`backend/package.json`** *(Đã sửa)*:
  - Cài thêm dependency `@huggingface/transformers`.
  - Thêm script `"rag:ingest": "node src/services/ai/rag/ingestKnowledge.js"` để chạy nạp dữ liệu cẩm nang.
- **`backend/src/config/env.config.js`**, **`backend/.env.example`**, **`backend/.env`** *(Đã sửa)*:
  - Thay cấu hình Gemini bằng DeepSeek: `DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL` (`https://api.deepseek.com`), `LLM_MODEL` (`deepseek-chat`).
  - Thêm tham số RAG: `EMBEDDING_MODEL` (`Xenova/multilingual-e5-small`), `RAG_CHUNK_SIZE` (`800`), `RAG_CHUNK_OVERLAP` (`120`), `RAG_TOP_K` (`2`), `RAG_MIN_SCORE` (`0.87`).

### 2.2. Tầng LLM Client & Strategies
- **`backend/src/services/ai/llmClient.js`** *(Đã sửa)*:
  - Thay `GoogleGenAI` bằng hàm `generateJsonCompletion({ systemPrompt, userPrompt, model, temperature })` sử dụng `fetch` gọi trực tiếp tới `${ENV.DEEPSEEK_BASE_URL}/chat/completions`.
  - Kiểm tra `DEEPSEEK_API_KEY` hợp lệ và bật `response_format: { type: 'json_object' }`.
- **`backend/src/services/ai/strategies/directJsonStrategy.js`** *(Đã sửa)*:
  - Đổi sang gọi `generateJsonCompletion` với `STRICT_PLANNER_SYSTEM_PROMPT`.
  - Lấy `overallSummary` từ JSON do DeepSeek trả về (có fallback nếu parse lỗi).
- **`backend/src/services/ai/strategies/ragStrategy.js`** *(Đã sửa)*:
  - Đổi sang gọi `generateJsonCompletion` với `RAG_ENRICHED_SYSTEM_PROMPT`.
  - Truyền đầy đủ `zoneName`, `timeSlot`, `tags` vào `placesInPlan` trước khi gọi `knowledgeRetriever.retrieveContextForPlaces(placesInPlan, request.city)`.
  - Lấy `overallSummary` từ JSON do DeepSeek trả về.

### 2.3. Tầng RAG (Embedding, VectorStore, Retriever, Ingestion)
- **`backend/src/services/ai/rag/embedder.js`** *(Đã sửa)*:
  - Dùng `pipeline('feature-extraction', ENV.EMBEDDING_MODEL)` từ `@huggingface/transformers` (singleton lazy-load) với `pooling: 'mean', normalize: true`.
  - Thêm hàm `formatInputForModel(text, role)` tự gắn `query: ` hoặc `passage: ` khi dùng dòng model `e5`.
  - Bỏ fallback sinh vector ngẫu nhiên 768 chiều; nếu lỗi trả về `null` để retriever bỏ qua sạch sẽ.
- **`backend/src/services/ai/rag/vectorStore.js`** *(Đã sửa)*:
  - Đổi từ mảng phẳng sang `storesByCity` (`Map<string, any[]>`) kèm hàm chuẩn hóa tên thành phố `normalizeCityKey(city)` (ví dụ `"Đà Nẵng"` / `"Da Nang"` / `"danang"` → `"da nang"`).
  - Thêm `loadFromDirectory(dirPath)` để đọc các file `*.vectors.json` khi server khởi động.
  - Cập nhật `similaritySearch(queryEmbedding, { city, topK, minScore })` để tìm đúng trong kho của thành phố đó và lọc bỏ các chunk có `score < minScore`.
- **`backend/src/services/ai/rag/knowledgeRetriever.js`** *(Đã sửa)*:
  - Bỏ bước bắt buộc tìm theo `placeId`, khử trùng lặp địa điểm trong lịch trình.
  - Tạo câu query kết hợp tên địa điểm, `tags`, `zoneName`, `city`, gọi `generateEmbedding(query, 'query')` và truy xuất qua `globalVectorStore.similaritySearch(...)` với `RAG_TOP_K` và `RAG_MIN_SCORE`.
- **`backend/src/services/ai/rag/ingestKnowledge.js`** *(Thêm mới)*:
  - Đọc đệ quy các file `.md` trong `data/knowledge_base/` (trừ thư mục `vectors/`).
  - Suy luận thành phố từ tên thư mục/tên file/tiêu đề đầu file (`resolveCityFromFile`).
  - Tách nội dung theo heading `##` / `###` (`chunkMarkdownContent`), và chia nhỏ các mục dài theo `RAG_CHUNK_SIZE` + `RAG_CHUNK_OVERLAP` (`splitTextWithOverlap`), ưu tiên ngắt tại dấu xuống dòng hoặc dấu chấm câu.
  - Sinh vector với `role = 'passage'` và xuất ra file riêng cho từng thành phố trong `data/knowledge_base/vectors/`.
- **`data/knowledge_base/vectors/da-nang.vectors.json`** *(Thêm mới khi chạy ingest)*:
  - File vector đã được tạo sẵn cho 5 chunks cẩm nang của Đà Nẵng.
- **`backend/src/server.js`** *(Đã sửa)*:
  - Gọi `globalVectorStore.loadFromDirectory(DEFAULT_VECTORS_DIR)` ngay khi server khởi động và log số chunks đã nạp.

---

## 3. Chi tiết các file đã SỬA ở Frontend

- **`frontend/src/services/api.js`** *(Đã sửa)*:
  - Trong `generateItineraryApi(payload)`: bỏ hardcode `skipAi: true`, thay bằng `skipAi: Boolean(payload.skipAi)` và `enableRag: Boolean(payload.enableRag)` để gửi đúng lựa chọn của người dùng xuống `/api/v1/ai/generate-plan`.
- **`frontend/src/pages/ExplorePage.jsx`** *(Đã sửa)*:
  - Thêm state `aiMode` (mặc định `'rag'`, gồm 3 giá trị: `'rag' | 'direct' | 'fast'`).
  - Truyền `skipAi: aiMode === 'fast'` và `enableRag: aiMode === 'rag'` vào `generateItineraryApi`.
  - Truyền `aiMode` và `onAiModeChange` xuống `PlannerSidebar`, truyền `aiMode` xuống `PlannerResults`.
- **`frontend/src/components/planner/PlannerSidebar.jsx`** *(Đã sửa)*:
  - Thêm nhóm chọn **"Chế độ diễn đạt AI"** (`AI_MODES`) với 3 nút radio:
    - **AI + Cẩm nang RAG** (`BookOpen`)
    - **AI cơ bản (No-RAG)** (`Sparkles`)
    - **Thuật toán thuần** (`Zap`)
  - Thay emoji ghim bằng icon `Pin` từ `lucide-react` và cập nhật chữ trạng thái nút khi đang tra cẩm nang RAG.
- **`frontend/src/components/planner/PlannerResults.jsx`** *(Đã sửa)*:
  - Thêm badge hiển thị chiến lược sử dụng (`RAG_AUGMENTED`, `DIRECT_JSON`, `PLANNER_ONLY`) và đoạn `plan.overallSummary` trong banner kết quả.
  - Hiển thị `place.aiDescription` và khung **"Cẩm nang bản địa"** (`place.aiTravelTip` kèm icon `Lightbulb`) dưới mỗi địa điểm trong lịch trình.
  - Bổ sung bước *"Tra cứu cẩm nang RAG"* và *"Biên tập lời dẫn AI"* trong skeleton loading.
- **`frontend/src/styles/Planner.css`** *(Đã sửa)*:
  - Thêm CSS cho `.gz-ai-mode-group`, `.gz-ai-mode-btn`, `.gz-strategy-badge`, `.gz-overall-summary`, `.gz-act-ai-desc`, `.gz-act-rag-tip` theo bảng màu và token của `DESIGN.md`.

---

## 4. Kết quả kiểm thử & Cách chạy thử

1. **Nạp dữ liệu RAG (`npm --prefix backend run rag:ingest`)**:
   - Đã tải thành công model `Xenova/multilingual-e5-small` về cache local và tạo **5 chunks** cho Đà Nẵng tại `data/knowledge_base/vectors/da-nang.vectors.json`.
2. **Kiểm thử truy xuất offline (`RAG_MIN_SCORE = 0.87`)**:
   - `Chùa Linh Ứng` → khớp `Chùa Linh Ứng - Bán đảo Sơn Trà` (`score = 0.9121`).
   - `Chợ Cồn` → khớp `Chợ Cồn` (`score = 0.8935`).
   - `Công viên Châu Á` (chưa có trong cẩm nang) → bị lọc bỏ vì dưới ngưỡng `0.87`, không kéo nhầm dữ liệu.
3. **Kiểm thử build Frontend (`npm --prefix frontend run build`)**:
   - Vite build thành công (`✓ built in 18.47s`, exit code `0`).

### Cách chạy test trên trình duyệt
1. Điền `DEEPSEEK_API_KEY` thật vào `backend/.env`.
2. Mở 2 terminal chạy:
   - `npm --prefix backend run dev`
   - `npm --prefix frontend run dev`
3. Vào mục **Lập lịch trình**, chọn thành phố Đà Nẵng và thử chuyển đổi giữa 3 chế độ để so sánh kết quả trực tiếp.
