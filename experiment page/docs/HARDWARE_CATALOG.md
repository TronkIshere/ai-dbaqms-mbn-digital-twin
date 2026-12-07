# Danh mục phần cứng

src/domain/hardware.ts là nguồn của catalog trong ứng dụng. Trường trống biểu thị thông số hoặc SKU cần xác minh. Giá VND là phân bổ minh họa. Kiểm tra tương thích cảnh báo trùng địa chỉ I²C, thiếu driver, giới hạn bơm/nguồn, cấu hình UART hoặc analog cần review và O₂ dưới khả năng định lượng.

| Phân hệ | Lựa chọn |
| --- | --- |
| Bình | PBR 5/8 L làm việc, khung, LED 12 V, bơm DC và lọc bảo vệ, van một chiều |
| Điều khiển | ESP32-WROOM/ESP32-S3, ADS1115 theo tùy chọn pH đã điều hòa, MOSFET, buck, nguồn DC |
| Cảm biến địa phương | SHT31, DS18B20, BH1750, rotameter, pH/OD phòng thí nghiệm, điểm đo mức |
| Hub | SCD41/SCD40/MH-Z19C, mux TCA9548A hoặc kiểm tra bus trực tiếp, SEN0322/SEN0465 hoặc mượn máy đối chiếu, van NC, bẫy ngưng tụ và bơm lấy mẫu |
| PM khô | PMS5003/SPS30, lưới sơ cấp, HEPA, quạt và rò bypass |

Thiết bị O₂ mượn và máy pH/OD phòng thí nghiệm đi vào dòng thiết bị với giá mua bằng 0. Chi phí lab và vật tư có dòng riêng. So sánh đo riêng cộng cảm biến chênh lệch dựa trên số nút.
