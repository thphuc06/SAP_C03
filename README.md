# SAP‑C03 Studio

Trang web tĩnh để ôn **AWS Certified Solutions Architect – Professional (SAP‑C03)**.

## Cấu trúc

- 44 bài học tiếng Anh trong 18 chương, từ Getting started đến Exam review. Mỗi bài có số theo dạng chương.bài, ví dụ **3.2**.
- Nhãn **C03** đánh dấu những bài đi sâu vào chủ đề riêng của SAP‑C03. Màu trên thẻ bài học thể hiện domain dùng để tính tiến độ ôn thi.
- Bài học có sơ đồ tương tác, bảng so sánh, ví dụ tình huống, bẫy hay gặp và câu hỏi cuối bài.
- Flashcard lặp lại ngắt quãng (Quên / Khó / Nhớ / Dễ, phím Space và 1–4).
- Đề luyện 40 câu mỗi domain, hai đề full mock 75 câu có đồng hồ 180 phút, đề trộn ngẫu nhiên và ôn lại câu sai. Có chế độ thi và chế độ luyện.
- Bảng ghi chú kéo thả, ghi chú theo bài, bôi đen chữ trong bài để dán nhanh thành giấy note.
- Tìm kiếm toàn trang (Ctrl+K hoặc `/`), giao diện sáng/tối.

Tiến độ, lịch ôn thẻ và ghi chú lưu trong `localStorage` của trình duyệt. Trang tự chuyển dữ liệu học tập từ mã bài hai chữ số sang mã bài mới. Bảng ghi chú hỗ trợ sao chép và nhập JSON để chuyển máy.

## Chạy local

Không cần build. Chỉ cần một static server (vì trang dùng `fetch` để tải dữ liệu):

```bash
python -m http.server 5173
# mở http://localhost:5173
```

## Sửa nội dung

- Danh sách chương nằm trong `data/chapters.json`. Bài học nằm trong `data/modules/CCLL.json`, ví dụ `0302.json` cho bài 3.2. Đề luyện nằm trong `data/exams/*.json`.
- `data/migrate.json` ánh xạ mã bài, thẻ và câu hỏi từ cấu trúc cũ. Khi đổi thứ tự thẻ hay câu hỏi, cập nhật cả ánh xạ tương ứng.
- Sau khi sửa, chạy `python tools/build_data.py` để tạo lại `data/index.json` (tìm kiếm, flashcard, câu hỏi trộn).

## Deploy lên Vercel

Đây là site tĩnh, không cần cấu hình build:

1. Push thư mục này lên một repo GitHub.
2. Trên vercel.com: **Add New → Project**, chọn repo. Framework Preset: **Other**, Build Command: để trống, Output Directory: `.` (gốc repo).
3. Deploy.

Hoặc dùng CLI: `npx vercel` rồi `npx vercel --prod` trong thư mục này.

## Deploy lên S3 + CloudFront

Bucket `sapc03-studio` (ap-southeast-1) để private; CloudFront đọc bucket qua Origin Access Control (OAC), Default root object là `index.html`, viewer protocol "Redirect HTTP to HTTPS".

Mỗi lần cập nhật:

```powershell
cd C:\SAP-C03\site; git pull; ./tools/deploy-s3.ps1 -Bucket sapc03-studio -DistributionId <DIST_ID>
```

Script [tools/deploy-s3.ps1](tools/deploy-s3.ps1) sẽ:
- sync site lên S3 và xoá các file đã bỏ ở local. Không upload `.git`, `tools`, `README.md`, `vercel.json`;
- đặt cache 1 ngày cho asset, `no-cache` cho `index.html` và `data/*.json`;
- gửi invalidation `/*` nếu có `-DistributionId` (1.000 path invalidation miễn phí mỗi tháng).

Tham số `-Profile <tên>` dùng khi cần chọn AWS CLI profile khác.

Lấy Distribution ID:

```powershell
aws cloudfront list-distributions --query "DistributionList.Items[].[Id,DomainName,Origins.Items[0].DomainName]" --output table
```

Gõ tắt: thêm hàm vào profile PowerShell, rồi mở cửa sổ mới và chạy `Deploy-SapC03`:

```powershell
Add-Content $PROFILE "`nfunction Deploy-SapC03 { Set-Location C:\SAP-C03\site; git pull; ./tools/deploy-s3.ps1 -Bucket sapc03-studio -DistributionId <DIST_ID> }"
```

## Nguồn

- Icon: AWS Architecture Icons (gói chính thức phát hành 31/07/2026), dùng theo hướng dẫn sử dụng của AWS.
