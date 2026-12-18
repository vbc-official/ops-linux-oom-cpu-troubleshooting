# Chẩn đoán và xử lý nhanh sự cố máy chủ Linux hết RAM (OOM) hoặc treo CPU

> **Nhóm chuyên môn:** Hạ tầng Cloud, VPS, DevOps & SecOps | **Kho độc lập:** `vbc-official/ops-linux-oom-cpu-troubleshooting` | **Giấy phép:** MIT

Quy trình xử lý sự cố (Incident Triage) từng bước khi VPS Linux bị chậm bất thường, treo SSH, CPU tăng 100% hoặc tiến trình bị hệ điều hành tiêu diệt do hết bộ nhớ (OOM Killer): thu thập dấu vết nhanh, xác định thủ phạm và áp dụng biện pháp ổn định tức thì.

---

## 1. Chức năng cốt lõi của Skill

Skill này giúp AI Agent và người dùng thực hiện trọn vẹn nghiệp vụ **Chẩn đoán và xử lý nhanh sự cố máy chủ Linux hết RAM (OOM) hoặc treo CPU** theo quy trình chuẩn hóa:
1. **Kiểm tra & thu thập đủ đầu vào bắt buộc:** Tự động rà soát 4 trường dữ liệu đầu vào trước khi xử lý.
2. **Thực thi theo quy trình 5 bước chuẩn:** Dẫn dắt từng bước từ phân tích điều kiện, áp dụng căn cứ pháp lý đến hoàn thiện hồ sơ/kết quả đầu ra.
3. **Kiểm soát rủi ro & nghiệm thu:** Áp dụng các quy tắc kiểm soát bắt buộc, cảnh báo lỗi thường gặp và xuất checklist nghiệm thu 4 điểm.

## 2. Khi nào kích hoạt & Câu lệnh gọi mẫu

- Hệ thống bỗng nhiên phản hồi cực chậm, không SSH vào được hoặc dịch vụ Node.js/Database tự động bị tắt đột ngột.
- Biểu đồ giám sát báo Load Average, CPU Usage hoặc Memory/Swap tăng vọt lên 100%.
- Cần tìm nguyên nhân gốc rễ (Root Cause) sau khi máy chủ vừa tự khởi động lại hoặc bị OOM Killer can thiệp.

**Ví dụ câu lệnh gọi AI Agent (Prompt mẫu):**
- *"Áp dụng skill `ops-linux-oom-cpu-troubleshooting` để thực hiện: Chẩn đoán và xử lý nhanh sự cố máy chủ Linux hết RAM (OOM) hoặc treo CPU."*
- *"Kiểm tra dữ liệu đầu vào và lập checklist nghiệm thu cho nghiệp vụ Chẩn đoán và xử lý nhanh sự cố máy chủ Linux hết RAM (OOM) hoặc treo CPU."*
- *"Hướng dẫn chi tiết từng bước và cảnh báo lỗi thường gặp khi làm Chẩn đoán và xử lý nhanh sự cố máy chủ Linux hết RAM (OOM) hoặc treo CPU."*

## 3. Căn cứ pháp lý & Chuẩn nghiệp vụ

- Linux Kernel OOM Killer & Cgroups v2 Memory Management Documentation.
- USE Method (Utilization, Saturation, Errors) của Brendan Gregg trong chẩn đoán hiệu năng hệ thống Linux.
- Quy trình Incident Response: Ưu tiên khôi phục dịch vụ (Mitigation) trước khi phân tích sâu (RCA), nhưng phải lưu lại bằng chứng log trước khi reboot.

## 4. Dữ liệu đầu vào cần chuẩn bị

| Trường dữ liệu | Mô tả & Yêu cầu cụ thể |
| :--- | :--- |
| **Triệu chứng & Thời điểm xảy ra** | Dịch vụ nào bị chết, thời điểm bắt đầu chậm, có trùng với đợt deploy hoặc cron job nào không. |
| **Quyền truy cập khẩn cấp** | SSH hoặc VNC/Serial Console từ nhà cung cấp Cloud nếu SSH bị treo. |
| **Thông số cấu hình VPS** | Số vCPU, dung lượng RAM vật lý và tình trạng Swap hiện tại. |
| **Nhật ký hệ thống** | Quyền đọc dmesg, journalctl, /var/log/syslog và log ứng dụng. |

**Mẫu JSON đầu vào (`input.json`):**
```json
{
  "Triệu chứng & Thời điểm xảy ra": "<Dịch vụ nào bị chết, thời điểm bắt đầu chậm, có >",
  "Quyền truy cập khẩn cấp": "<SSH hoặc VNC/Serial Console từ nhà cung cấp Clou>",
  "Thông số cấu hình VPS": "<Số vCPU, dung lượng RAM vật lý và tình trạng Swa>",
  "Nhật ký hệ thống": "<Quyền đọc dmesg, journalctl, /var/log/syslog và >"
}
```

## 5. Quy trình thực hiện chi tiết từng bước

### Bước 1: Đánh giá nhanh tổng quan trong 60 giây (Triage)
  - Chạy uptime (xem Load Average so với số nhân CPU bằng nproc), free -h (xem RAM available và Swap), df -h và df -i (kiểm tra hết dung lượng đĩa hoặc hết inode).
  - Chạy vmstat 1 5 hoặc mpstat -P ALL 1 để phân biệt nghẽn do User CPU (%us), System/Kernel (%sy) hay chờ đọc ghi đĩa (%wa - I/O Wait).

### Bước 2: Kiểm tra dấu vết OOM Killer khi tiến trình bị giết ngầm
  - Chạy dmesg -T | grep -iE 'killed process|out of memory|oom-killer' hoặc journalctl -k | grep -i oom để tìm chính xác tiến trình nào bị kernel giết và tiến trình nào đang ăn nhiều RAM nhất.
  - Kiểm tra top / htop (sắp xếp theo %MEM và %CPU) hoặc ps aux --sort=-%mem | head -n 15.

### Bước 3: Phân loại nguyên nhân CPU 100% hoặc I/O Wait cao
  - Nếu %us cao: xác định PID ăn CPU (ví dụ Node.js kẹt vòng lặp, PostgreSQL chạy truy vấn thiếu index, hoặc tiến trình lạ nghi vấn đào coin).
  - Nếu %wa (I/O Wait) cao: dùng iotop hoặc iostat -xz 1 để xem tiến trình nào đang đọc/ghi đĩa liên tục hoặc hệ thống đang bị Swap thrashing.

### Bước 4: Ổn định khẩn cấp và kiểm tra dấu hiệu xâm nhập
  - Nếu phát hiện tiến trình lạ (tên ngẫu nhiên chạy từ /tmp hoặc /dev/shm) ăn 100% CPU: thu thập thông tin PID/kết nối mạng (ss -tupn) trước khi cô lập xử lý sự cố bảo mật.
  - Với lỗi Memory Leak hợp lệ: thiết lập Swap dự phòng (fallocate 2G-4G với swappiness=10), đặt giới hạn bộ nhớ (--max-old-space-size cho Node.js, mem_limit cho Docker) và khởi động lại dịch vụ.

### Bước 5: Phân tích gốc rễ và phòng ngừa tái diễn
  - Rà soát lại thay đổi code/config gần nhất, tối ưu truy vấn chậm hoặc sửa rò rỉ bộ nhớ (Memory Leak).
  - Cấu hình cảnh báo sớm ở ngưỡng 85% RAM / 80% CPU để xử lý trước khi hệ thống chạm ngưỡng sập.

## 6. Công thức, Định mức & Quy tắc kiểm soát

- Quy tắc Load Average: Load Average 1 phút vượt quá số nhân CPU (nproc) liên tục báo hiệu hàng đợi CPU hoặc Disk I/O đang bị tắc nghẽn.
- Công thức Node.js Heap Limit: Đặt --max-old-space-size khoảng 70-75% tổng RAM cấp cho container/VPS để chừa chỗ cho OS và các tiến trình khác.
- Không lạm dụng Swap để thay thế RAM thật trên Production; Swap chỉ đóng vai trò vùng đệm an toàn tránh OOM Killer đánh sập tức thì.

## 7. Lỗi thường gặp & Checklist nghiệm thu

### Lỗi thực tế cần tránh
- [!] Bấm Reboot VPS ngay lập tức khi thấy chậm mà không chụp lại dmesg/log, khiến mất sạch dấu vết chẩn đoán và lỗi tái diễn sau vài giờ.
- [!] Quên kiểm tra df -i (Inode usage): ổ đĩa còn 50% GB trống nhưng hết 100% inode do hàng triệu file session/cache nhỏ vẫn làm hệ thống không ghi được log và treo.
- [!] Không đặt giới hạn bộ nhớ cho Docker container hoặc PM2 khiến một tiến trình lỗi ăn sạch RAM làm chết lây sang PostgreSQL.

### Checklist đầu ra bắt buộc
- [ ] Bảng ghi nhận dấu vết sự cố (uptime, free -h, dmesg OOM, top/ps).
- [ ] Xác định rõ tiến trình thủ phạm và nguyên nhân (OOM, I/O Wait, vòng lặp CPU, hay tiến trình độc hại).
- [ ] Biện pháp ổn định tức thì (giới hạn RAM container/Node, cấu hình Swap hợp lý).
- [ ] Kế hoạch xử lý triệt để (RCA) và ngưỡng cảnh báo sớm.

## 8. Hướng dẫn Cài đặt & Cấu trúc Kho

### Cài đặt trực tiếp vào dự án / công cụ AI
```bash
git clone https://github.com/vbc-official/ops-linux-oom-cpu-troubleshooting.git
```

- **Antigravity Plugin:** chép thư mục này vào `%USERPROFILE%\.gemini\config\plugins\ops-linux-oom-cpu-troubleshooting` (Windows) hoặc `~/.gemini/config/plugins/ops-linux-oom-cpu-troubleshooting` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** chép `skills/ops-linux-oom-cpu-troubleshooting/` vào `.agents/skills/ops-linux-oom-cpu-troubleshooting` hoặc `.claude/skills/ops-linux-oom-cpu-troubleshooting`.

### Cấu trúc tệp trong Repository
```text
ops-linux-oom-cpu-troubleshooting/
├── SKILL.md                              # Hướng dẫn chuẩn cho AI Agent (YAML + 6 mục)
├── skills/ops-linux-oom-cpu-troubleshooting/SKILL.md         # Bản tương thích Plugin/Agents
├── plugin.json                           # Metadata Antigravity Plugin
├── README.md                             # Tài liệu hướng dẫn đầy đủ
└── assets/icon.svg
```

## Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
