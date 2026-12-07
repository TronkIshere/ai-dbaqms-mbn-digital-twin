# Kiến trúc ứng dụng

React và TypeScript cung cấp các ngăn kiểm tra. Vite dựng một trang tĩnh. React Three Fiber và Drei dựng hình thủ tục, lái góc nhìn bằng OrbitControls và gắn nhãn có thể chọn. Recharts hiển thị lịch sử từ ảnh chụp trạng thái.

~~~text
Điều khiển → Zustand → mô phỏng thuần TypeScript
                     → sinh học + khí + Hub + quy tắc
                     → lịch sử + sự kiện + trạng thái thiết bị
                     → React / Three.js / API Zod cục bộ
~~~

src/domain giữ điều kiện, catalog, cảnh báo, Hub, sinh học và hợp đồng. src/scene chứa hình học, các cụm lặp, đường khí, layer và camera. src/app giữ lựa chọn, ngăn thao tác và phân tích. Mô phỏng chạy độc lập tốc độ vẽ.

Các Hub chạy theo cùng đồng hồ và có chu kỳ riêng. Nút chờ giữ mức sục cơ sở. Trên 5 nút, cảnh dùng instancing cho các thân bình và giữ mô hình chi tiết của bình được chọn. URL với ?2d mở chế độ sơ đồ dùng cùng trạng thái. Lưu tùy chọn giao diện và cấu hình kịch bản địa phương. Cảnh 3D được tạo tại máy.
