# Kế hoạch triển khai

Nguồn chính là hồ sơ biên tập 0.2. Thư mục dự án là `experiment page`. Hồ sơ gồm ba vị trí, hai bình tảo, một bình đối chứng không tảo và một Hub. Nhánh PM khô và O₂ đánh dấu tùy chọn. Quy mô 1–100 nút là mô phỏng.

1. Dựng ứng dụng tĩnh và xác định hợp đồng mô phỏng độc lập với giao diện.
2. Dựng vật lý, sinh học, Hub theo pha, kịch bản, cảnh báo và bảo trì trên một đồng hồ xác định.
3. Dựng hình kỹ thuật, điều hướng, chi tiết linh kiện, truy cập bàn phím và chế độ 2D.
4. Nối điều khiển, biểu đồ, BOM, tác nhân và API cục bộ với dữ liệu mô phỏng.
5. Chạy kiểm tra kiểu, lint, kiểm thử hàm và trình duyệt, rồi kiểm tra build dưới đường dẫn con.
6. Chuẩn bị workflow Pages, xác nhận quyền GitHub và chỉ đưa mã demo cùng nội dung công khai vào commit.

## Điều kiện nghiệm thu

- Tích hợp mặc định ba vị trí với vai trò đối chứng, cách ly nhánh xả, bảo toàn nguồn gốc `SIMULATED` và dữ liệu NQ.
- Thao tác lấy mẫu, sự cố, thay linh kiện, bảo trì, lọc hạt, biểu đồ và lệnh mô phỏng thay đổi cùng một trạng thái.
- Mọi chế độ xem và điều khiển đều có đường tương tác rõ ràng. Giao diện thu gọn ở điện thoại và giữ hoạt động khi thiếu WebGL.
- Build tĩnh chạy tại URL có đường dẫn con. Nhật ký nghiệm thu ghi rõ phép thử thực tế, giới hạn khoa học và trạng thái triển khai.
