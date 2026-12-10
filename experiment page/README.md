# AI-DBAQMS-MBN Digital Twin

Trình mô phỏng kỹ thuật tĩnh cho hệ vi tảo phân tán. Cấu hình nghiên cứu gồm hai bình Chlorella vulgaris, một bình đối chứng không tảo và một Measurement Hub dùng chung. Công cụ dùng để tham quan cấu trúc, quan sát cách lấy mẫu, thử kịch bản vận hành và xem giới hạn định lượng.

## Chạy tại máy

Dùng Node.js 24 LTS. Từ thư mục experiment page:

~~~sh
npm ci
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
~~~

Bản build nằm tại dist/. E2E dùng Chrome cài sẵn. Trên CI, chạy npx playwright install chromium sau khi cài dependency. Bộ kiểm thử browser mở build dưới đường dẫn /demo/ để kiểm tra tài nguyên tương đối.

## Sử dụng

- Bấm bộ phận trong mô hình, chọn trong cây hệ thống hoặc dùng danh sách ở bảng phải. Bộ phận được tách khỏi vị trí lắp để quan sát và bảng phải hiển thị vai trò, cấu hình cùng số đo mô phỏng liên quan. Bấm **Lắp lại bộ phận** hoặc dùng **Esc** khi các bảng nổi đã đóng để trả bộ phận về chỗ cũ.
- Dùng **Đến bộ phận** nếu muốn đổi góc máy để xem gần hơn. Trên điện thoại, bấm tên bộ phận dưới mô hình để mở bảng chi tiết.
- Khi chọn linh kiện có tuyến kết nối, mô hình đánh dấu đường khí hoặc dây nguồn và tín hiệu tại vị trí lắp. Màu tuyến cho biết nó nối với gì. Chuyển động của hạt và bảng trạng thái cho biết tình trạng mô phỏng của dòng khí.
- Điều chỉnh điều kiện hoặc nạp kịch bản để quan sát sinh khối và cảnh báo. Các thao tác cập nhật theo một đồng hồ. Lượt đo thủ công được xếp hàng cho từng Hub.
- Các ngăn phía dưới chứa biểu đồ, đo khí, sự kiện, cảnh báo, BOM và API. Tải cấu hình hoặc dữ liệu mô phỏng thành JSON hoặc CSV.
- Chọn quy mô 1–100 nút để quan sát theo cụm. Nhánh HEPA là nhánh xử lý hạt khô tùy chọn. O₂ cần thiết bị tham chiếu và thẩm định.
- Phím 0 đặt vừa hệ thống và 1–3 đổi góc nhìn khi vùng mô hình nhận tiêu điểm. Kéo chuột trái để xoay, chuột phải để dịch chuyển, cuộn để thu phóng. Trên điện thoại có thể kéo và chụm hai ngón.

## Tài liệu

- [Kiến trúc](docs/ARCHITECTURE.md) · [Truy vết hồ sơ](docs/SOURCE_TRACEABILITY.md)
- [Mô hình và công thức](docs/SIMULATION_MODEL.md) · [Giả định sinh học](docs/BIOLOGICAL_ASSUMPTIONS.md)
- [Danh mục phần cứng](docs/HARDWARE_CATALOG.md) · [API mô phỏng](docs/API_CONTRACT.md)
- [Nghiệm thu và ảnh chụp](docs/ACCEPTANCE_REPORT.md) · [Triển khai GitHub Pages](docs/DEPLOYMENT.md)

Tất cả giá trị mang nhãn SIMULATED. Khoảng dao động, ngưỡng và dự báo bảo trì là giả định mô phỏng. NQ thể hiện mẫu ngoài điều kiện định lượng. Thông số chế tạo, sơ đồ điện và quy trình phòng thí nghiệm cần được thẩm định riêng.
