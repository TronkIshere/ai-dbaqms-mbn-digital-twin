# Mô hình mô phỏng

| Đại lượng | Liên hệ trong mã | Đơn vị |
| --- | --- | --- |
| Thời gian | Bước cơ sở 5 s, động lực sinh học mỗi 300 s, lưu lịch sử mỗi 900 s | s |
| CO₂ rời dòng khí | Q × Δppm × 10⁻⁶ × P/(R T) × 44,01 × 60. Dấu dương biểu thị CO₂ rời dòng khí | g/h |
| Hiệu suất một lượt | 100 × (Cᵢₙ − Cₒᵤₜ)/Cᵢₙ cùng cơ sở khí khô và lưu lượng tương đương | % |
| Sinh khối | m += dt × (μm(1 − m/K) − λm). K = 1,5 g/L × thể tích; μ theo ánh sáng, nhiệt, pH, trộn, dinh dưỡng và CO₂ | g |
| Mật độ và OD | m/V. OD bằng hệ số minh họa nhân mật độ. Đối chứng có m = 0 | g/L và OD |
| Bay hơi | Tốc độ cơ sở điều chỉnh theo độ ẩm, nhiệt độ, lưu lượng | L/day |
| CO₂ mô phỏng lý tưởng | Tín hiệu nền tại blank và phần phụ thuộc sinh khối, ánh sáng, lưu lượng. Hô hấp tối có thể tạo dấu âm | ppm |
| Khí cũ | Phần còn lại exp(−Q×t/V) với buồng trộn lý tưởng 0,1 L | tỷ phần |
| Quan sát cảm biến | Nhiễu Gaussian có seed, độ lệch theo kênh, độ phân giải và trôi | ppm |
| Độ không đảm bảo | U = 2 × RSS(nhiễu Δ, lượng tử hóa Δ, 0,25 × dung sai / √3, phần khí cũ). 0,25 là giả định hiệu chỉnh tương đối minh họa | ppm |
| Nhánh PM | Q theo quạt, sức cản và giới hạn linh kiện; η theo tải và rò bypass; CADR = Q × η | m³/h |
| Phòng | Mô hình trộn đều bậc một với thông gió, nguồn phát, dòng khí và CADR | ppm / µg/m³ |
| Bảo trì | Tuổi mẻ, thể tích, bay hơi, sinh khối, điều kiện nuôi, tải lọc và hiệu chuẩn. Thiếu căn cứ thì thời gian để trống | h |

SCD41 dùng dung sai theo ba dải công bố. Chuỗi đo thực tế cần thử cùng khí, lưu lượng, ngưng tụ, tự hiệu chuẩn, thời gian đáp ứng và khí cũ. R_CO₂ chỉ hiện số khi qua cờ định lượng. Kết quả NQ là null trong chuỗi báo cáo. O₂ chỉ minh họa khả năng phân giải. Phần mất CO₂ khỏi dòng khí chưa đủ để suy ra cố định carbon lâu dài.

Nguồn [Sensirion SCD4x v1.7](https://sensirion.com/media/documents/48C4B7FB/67FE0194/CD_DS_SCD4x_Datasheet_D1.pdf), [JCGM 100:2008](https://doi.org/10.59161/JCGM100-2008E) và hồ sơ 0.2 mục 04.01–04.12.
