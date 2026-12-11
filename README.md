# SAP‑C03 Studio

Trang web tĩnh để ôn **AWS Certified Solutions Architect – Professional (SAP‑C03)**:

- 52 bài học (tiếng Anh) theo 5 domain của exam guide (cộng 4 bài chiến lược thi), có sơ đồ scroll‑telling, bảng so sánh, "on the exam", ví dụ tình huống, bẫy hay gặp.
- 26 bài "Service deep dive" (53–78) cho các dịch vụ nền tảng: IAM/Organizations, security, EC2/containers/Lambda, ELB/API Gateway/Route 53, storage/S3, CloudFront, databases, messaging, data/analytics, monitoring, IaC, cost, migration/DR, VPC/hybrid, AI services. Mỗi mục có thể kèm sơ đồ icon (`sections[].diagram`).
- Flashcard lặp lại ngắt quãng (Quên / Khó / Nhớ / Dễ, phím Space và 1–4).
- Đề luyện 15 câu mỗi domain, full mock 75 câu có đồng hồ 180 phút, đề trộn ngẫu nhiên, ôn lại câu sai. Có chế độ thi và chế độ luyện.
- Bảng ghi chú kéo thả, ghi chú theo bài, bôi đen chữ trong bài để dán nhanh thành giấy note.
- Tìm kiếm toàn trang (Ctrl+K hoặc `/`), giao diện sáng/tối.

Tiến độ, thẻ, ghi chú lưu trong `localStorage` của trình duyệt (có nút sao chép/nhập JSON để chuyển máy).

## Chạy local

Không cần build. Chỉ cần một static server (vì trang dùng `fetch` để tải dữ liệu):

```bash
python -m http.server 5173
# mở http://localhost:5173
```

## Sửa nội dung

- Bài học: `data/modules/NN.json`; đề: `data/exams/*.json`.
- Sau khi sửa, chạy `python tools/build_data.py` để tạo lại `data/index.json` (tìm kiếm, flashcard, câu hỏi trộn).

## Deploy lên Vercel

Đây là site tĩnh, không cần cấu hình build:

1. Push thư mục này lên một repo GitHub.
2. Trên vercel.com: **Add New → Project**, chọn repo. Framework Preset: **Other**, Build Command: để trống, Output Directory: `.` (gốc repo).
3. Deploy.

Hoặc dùng CLI: `npx vercel` rồi `npx vercel --prod` trong thư mục này.

## Nguồn

- Nội dung tóm tắt từ slide khoá học SAP‑C03 của sthithapragna (github.com/sthithapragna/sthithapragna-new) và exam guide SAP‑C03 chính thức của AWS.
- Icon: AWS Architecture Icons (gói chính thức phát hành 31/07/2026), dùng theo hướng dẫn sử dụng của AWS.
