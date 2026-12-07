# Báo cáo nghiệm thu simulator

Ứng dụng tĩnh đã được kiểm tra trên Chrome và có workflow GitHub Pages. Đích public là [kho demo](https://github.com/TronkIshere/ai-dbaqms-mbn-digital-twin), giao diện tại [GitHub Pages](https://tronkishere.github.io/ai-dbaqms-mbn-digital-twin/).

| Kiểm tra tại máy | Kết quả |
| --- | --- |
| TypeScript strict và ESLint | Đạt |
| Vitest và React Testing Library | 12 kiểm thử đạt |
| Playwright với Chromium | 2 kịch bản đạt. Kiểm tra WebGL thật trên máy tính, giao diện điện thoại/fallback, đổi thiết bị, các view, Hub, API và tài nguyên tại /demo/. |
| Vite production | Thành công. Vite báo chú thích tree-shaking từ Zod và loại chú thích đó khỏi bundle. |
| Phân tách khi triển khai | Workflow chỉ công bố dist. Commit chứa thư mục demo, tài liệu và workflow. Tệp hồ sơ Word ở thư mục gốc được giữ riêng. |

## Hình ảnh

![Cấu hình lắp ráp](screenshots/01-assembled.png)

| Chế độ xem | Tính năng |
| --- | --- |
| [Tách cụm](screenshots/02-exploded.png) · [X-quang](screenshots/03-xray.png) | [Chi tiết Bio-Node](screenshots/04-bio-node-detail.png) · [Chu kỳ Hub](screenshots/05-hub-sampling.png) |
| [Đổi linh kiện](screenshots/06-hardware-replacement.png) · [Bảo trì](screenshots/07-culture-maintenance.png) | [API Inspector](screenshots/08-api-inspector.png) · [Điện thoại và sơ đồ 2D](screenshots/09-mobile.png) |

## Phạm vi đã xác minh

Cấu hình ba bình có đối chứng, đường xả luôn thông, Hub hoạt động tuần tự theo cửa sổ, thời gian tăng tốc, 28 kịch bản, bộ lọc khô, thay phần cứng, điều kiện và cảnh báo. AI dùng bộ luật và ý định có sẵn. API nhận và phản hồi cục bộ. Rule Inspector hiển thị các quy tắc có quan sát được trong mô phỏng.

Hình học là mô hình lắp ráp minh họa. Một số trạng thái, đặc tính cảm biến và chi phí là ước lượng. Rules cho lưu trữ thực, nhiều mẻ, đối chiếu sự cố triển khai và quyền người dùng phía máy chủ cần dữ liệu và backend. Ngưỡng nghiên cứu xác nhận phải dựa trên hiệu chuẩn và pilot. Dữ liệu của ứng dụng ghi SIMULATED.
