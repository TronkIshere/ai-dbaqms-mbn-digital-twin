# Triển khai

GitHub Pages nhận bản tĩnh từ experiment page/dist. Workflow ở .github/workflows/experiment-pages.yml dùng Node 24, npm ci, lint, unit test và build trước khi xuất artifact. Vite base tương đối để tài nguyên mở được dưới đường dẫn kho dự án. API được thực thi tại máy người dùng.

Dùng kho demo riêng tên ai-dbaqms-mbn-digital-twin. Chỉ stage mã, tài liệu tóm tắt và tài nguyên được duyệt của simulator. Giữ kho nghiên cứu riêng tư và tệp Word ngoài commit. Trên kho demo chọn Settings → Pages → GitHub Actions. Push main hoặc chạy workflow thủ công.

Xem [Vite · Deploying a Static Site](https://vite.dev/guide/static-deploy.html) và [GitHub Pages · custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
