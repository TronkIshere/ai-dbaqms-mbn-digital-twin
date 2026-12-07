# Hợp đồng API mô phỏng

API Inspector chạy tại máy và gắn SIMULATED cho request. Ví dụ cURL dùng tên miền dành cho hướng dẫn. Dữ liệu phát sinh từ trạng thái và chạy lại qua Zod. 200/202 là mock chấp nhận, 422 là sai schema hoặc thiếu phiên đo.

| Hợp đồng | Truy vết |
| --- | --- |
| POST /api/v1/telemetry | Payload theo 09.05. Đường dẫn đề xuất. Bao gồm node_id, batch_id, observed_at, boot_id, sequence, calibration_version, source, quality_flags và metrics nút. |
| GET /api/v1/metrics/summary | Vỏ tham số và kết quả theo ví dụ 09.05. Tổng hợp minh họa theo lượt đo mới nhất. |
| POST /api/v1/measurement-sessions | Đề xuất. Khí vào/ra, Q, O₂, độ không đảm bảo, ID và hiệu chuẩn trong phiên Hub. |
| GET /api/v1/measurement-sessions/{id}/gas | Đề xuất. Bản ghi khí và giá trị lý tưởng, quan sát, hiệu chỉnh. |
| Đăng ký, heartbeat, môi trường, mẻ, bảo trì, rule, cảnh báo | Đề xuất. Loại dữ liệu gắn nguồn và ID theo hợp đồng. |
| Assessment, tool trace, command, approval, result | Đề xuất. Duyệt thủ công và kiểm tra giới hạn. ID model và adapter ghi rõ mô phỏng. |
| Danh sách nút, report ngày, hardware config | Đề xuất. Ánh xạ cùng cấu hình và đồng hồ. |

Giá trị null dành cho O₂ hoặc tốc độ CO₂ dưới ngưỡng. Số đọc CO₂ vào/ra vẫn có thể hiện để kiểm tra chuỗi đo.
