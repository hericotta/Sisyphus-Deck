# Combat Localization Guide - Chinese → Vietnamese

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin 950551 (`sca-tid-zeroera`)
Audience: VI translators and reviewers of skill, buff, enemy and equipment text.

> There is no official HoYoverse Vietnamese localization to cite. Every VI
> rendering in this project is **[project]** or **[proposed]**, grounded in the
> corpus of `data/crowdin/vi-VN` and the decisions in
> `COMBAT_TERMINOLOGY_GLOSSARY.md`.

## 1. Principles

1. **Câu Việt, không phải câu Hán chữ Việt.** Dịch ý, rồi viết lại thành câu
   tiếng Việt tự nhiên. Không giữ trật tự "đối với…, tiến hành…, tiến hành…".
2. **Cơ chế trước, văn phong sau.** Sai một con số, một tầng cộng dồn hay một
   điều kiện là lỗi nặng hơn một câu kém mượt.
3. **Một khái niệm, một thuật ngữ.** Xem `COMBAT_TERMINOLOGY_GLOSSARY.md`.
4. **Ngắn gọn.** Tooltip chỉ có vài dòng; một hiệu ứng một câu ngắn.
5. **Không thêm cơ chế.** Nguồn không nói "choáng" thì bản dịch không được nói.

## 2. Cấu trúc câu chiến đấu

`[Điều kiện] → [Hành động] → [Mục tiêu] → [Hiệu ứng] → [Hệ số] → [Thời gian] → [Giới hạn]`

Đây là checklist ngữ nghĩa, không phải khuôn câu cứng.

Ví dụ (`DesAndoni_Attack_2`):

- Điều kiện: "theo thứ tự đánh giá tình hình sân đấu"
- Hành động: "rút ra một vật phẩm"
- Ba nhánh: đồng đội dưới 40% HP → băng cứu thương; ≥3 kẻ địch trong 4 m →
  bom khói; còn lại → băng nhọn.
- Hệ số: 150% / 50% / 150%.
- Thời gian: 4 giây.
- Giới hạn: hồi chiêu 9 giây.

## 3. Mẫu câu

| Mẫu Trung | Mẫu Việt | Ghi chú |
|---|---|---|
| 造成攻击力X%的伤害 | gây sát thương bằng X% Tấn Công | "bằng", không bỏ |
| 持续X秒 | duy trì X giây / trong X giây | "trong" cho trạng thái, "duy trì" cho buff |
| 冷却X秒 | Hồi chiêu: X giây | Viết hoa đầu câu khi đứng cuối |
| 每X秒 | Mỗi X giây, | Đứng đầu câu + dấu phẩy |
| 最多X个 | tối đa X | - |
| 有X%概率 | có X% tỷ lệ / X% xác suất | Thống nhất một cách |
| 使目标受到… | khiến mục tiêu chịu … / mục tiêu phải chịu … | Tránh "làm cho mục tiêu nhận lấy" |
| 否则 | Nếu không, | Giữ nhánh else |
| 若…则… | Nếu … thì … | Không lược bỏ điều kiện |

## 4. Số và đơn vị

- Phần trăm: `30%`; nhân: `×2.5`; số thập phân dùng **dấu chấm** (`1.5 giây`,
  không `1,5`) để khớp nguồn và kiểm tra tự động.
- Đơn vị: `m` cho khoảng cách (đơn vị mã), `ô` cho 格, `giây` cho thời gian.
- Giữ nguyên mọi con số của nguồn, kể cả số trong "第 4 路" → "đường 4".
- Không đổi "码" thành "mét"; `m` là quy ước của dự án.

## 5. Đại từ và xưng hô

Không có chuẩn duy nhất. Xác định theo người nói - người nghe - quan hệ - bối cảnh:

| Bối cảnh | Gợi ý |
|---|---|
| Người chơi (Người Dẫn Lối) là người nghe | `bạn` |
| Đồng nghiệp ngang hàng (Zero, Opray, Liufeng…) | `cậu` - `tôi` |
| Cấp trên / quý tộc / trang trọng | `ngài` - `tôi` |
| Người lớn tuổi, người chăm sóc | `con` - `ta` / `tôi` |
| Thân mật, trẻ nhỏ | `em` / `cháu` - `anh` / `chị` |

- Giữ nhất quán trong cùng một chương và cùng một nhân vật.
- Không dịch máy móc mỗi 你 thành "bạn": trong lời thoại có thể là "cậu", "ngươi",
  "con"…
- "Người Dẫn Lối" là danh hiệu khi nói về người chơi ở ngôi thứ ba.

## 6. Viết hoa

- Câu mô tả: viết hoa chữ đầu, còn lại viết thường.
- Tên riêng và tên kỹ năng: viết hoa từng từ (`Hạ Màn`, `Con Rối Bom`,
  `Thành Viên Đoàn Xiếc`, `Tấn Công Thường`, `Kỹ Năng Nhỏ`, `Tuyệt Kỹ`).
- Thuật ngữ hệ thống có thể viết hoa để nhận diện (`Vết Triều`, `Tăng Ích`).
- Không áp Title Case kiểu Anh lên câu tiếng Việt.

## 7. Dấu câu

- Dùng dấu ASCII: `, . ; : ! ? ( )` - không dùng `，。；：！？（）` (trừ khi
  chúng nằm trong trích dẫn tiếng Trung có chủ đích).
- Một dấu cách sau dấu phẩy; không có dấu cách trước `%`, `:`, `;`.
- Ngoặc kép thoại: `「」` khi nguồn dùng `「」`; `" "` khi nguồn dùng `" "`.
- Dấu ba chấm: `……` giữ nguyên nếu nguồn dùng; `...` nếu nguồn dùng ASCII.
- Giữ nguyên `\n` và số dòng của nguồn.

## 8. Lỗi MT thường gặp trong corpus (sửa ngay khi thấy)

| Lỗi | Nguyên nhân | Sửa |
|---|---|---|
| "vật triệu" | thiếu chữ 唤 | "vật triệu hồi" |
| "hồi chiêu tiểu" | 小技能 dịch từng chữ | "hồi chiêu Kỹ Năng Nhỏ" |
| "trên 5 giây" | đảo trật tự | "trong 5 giây" |
| "đông cứng" / "đóng cứng" / "đóng băng" lẫn lộn | nhiều bản dịch | "Đóng Băng" cho trạng thái |
| "Phòng ngự tăng {0}" | nhãn chỉ số | "Phòng Thủ tăng {0}" |
| "Tịch Ngân" | tên nhân vật cũ | "Vết Triều" |
| "Yongzhou" | tên nhân vật cũ | "Oday" |
| "Lưu Phong" | âm Hán Việt | "Liufeng" |
| "thuwei" / "získat" / "unlock" / "flames" | rác ngôn ngữ khác | dịch lại |
| "100%%" | lặp phần trăm | "100%" |
| "1 ô1 1.5 giây" | lặp số | "trong phạm vi 1 ô trong 1.5 giây" |

## 9. Checklist duyệt bản dịch

- [ ] Mọi con số của nguồn có mặt đúng một lần.
- [ ] Placeholder giống hệt.
- [ ] Tag giống hệt, không bị escape.
- [ ] Số dòng giống nguồn.
- [ ] Không còn chữ Hán.
- [ ] Thuật ngữ khớp glossary.
- [ ] Không thêm/bớt cơ chế.
- [ ] Đọc như game Việt, không như bản dịch máy.
