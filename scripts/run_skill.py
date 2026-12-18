#!/usr/bin/env python3
"""Python runner and input validator for ops-linux-oom-cpu-troubleshooting."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "437",
  "slug": "ops-linux-oom-cpu-troubleshooting",
  "title": "Chẩn đoán và xử lý nhanh sự cố máy chủ Linux hết RAM (OOM) hoặc treo CPU",
  "description": "Quy trình xử lý sự cố (Incident Triage) từng bước khi VPS Linux bị chậm bất thường, treo SSH, CPU tăng 100% hoặc tiến trình bị hệ điều hành tiêu diệt do hết bộ nhớ (OOM Killer): thu thập dấu vết nhanh, xác định thủ phạm và áp dụng biện pháp ổn định tức thì.",
  "category": "Hạ tầng Cloud, VPS, DevOps & SecOps",
  "language": "vi",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Triệu chứng & Thời điểm xảy ra",
      "detail": "Dịch vụ nào bị chết, thời điểm bắt đầu chậm, có trùng với đợt deploy hoặc cron job nào không."
    },
    {
      "field": "Quyền truy cập khẩn cấp",
      "detail": "SSH hoặc VNC/Serial Console từ nhà cung cấp Cloud nếu SSH bị treo."
    },
    {
      "field": "Thông số cấu hình VPS",
      "detail": "Số vCPU, dung lượng RAM vật lý và tình trạng Swap hiện tại."
    },
    {
      "field": "Nhật ký hệ thống",
      "detail": "Quyền đọc dmesg, journalctl, /var/log/syslog và log ứng dụng."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Đánh giá nhanh tổng quan trong 60 giây (Triage)",
      "actions": [
        "Chạy uptime (xem Load Average so với số nhân CPU bằng nproc), free -h (xem RAM available và Swap), df -h và df -i (kiểm tra hết dung lượng đĩa hoặc hết inode).",
        "Chạy vmstat 1 5 hoặc mpstat -P ALL 1 để phân biệt nghẽn do User CPU (%us), System/Kernel (%sy) hay chờ đọc ghi đĩa (%wa - I/O Wait)."
      ]
    },
    {
      "stepTitle": "Kiểm tra dấu vết OOM Killer khi tiến trình bị giết ngầm",
      "actions": [
        "Chạy dmesg -T | grep -iE 'killed process|out of memory|oom-killer' hoặc journalctl -k | grep -i oom để tìm chính xác tiến trình nào bị kernel giết và tiến trình nào đang ăn nhiều RAM nhất.",
        "Kiểm tra top / htop (sắp xếp theo %MEM và %CPU) hoặc ps aux --sort=-%mem | head -n 15."
      ]
    },
    {
      "stepTitle": "Phân loại nguyên nhân CPU 100% hoặc I/O Wait cao",
      "actions": [
        "Nếu %us cao: xác định PID ăn CPU (ví dụ Node.js kẹt vòng lặp, PostgreSQL chạy truy vấn thiếu index, hoặc tiến trình lạ nghi vấn đào coin).",
        "Nếu %wa (I/O Wait) cao: dùng iotop hoặc iostat -xz 1 để xem tiến trình nào đang đọc/ghi đĩa liên tục hoặc hệ thống đang bị Swap thrashing."
      ]
    },
    {
      "stepTitle": "Ổn định khẩn cấp và kiểm tra dấu hiệu xâm nhập",
      "actions": [
        "Nếu phát hiện tiến trình lạ (tên ngẫu nhiên chạy từ /tmp hoặc /dev/shm) ăn 100% CPU: thu thập thông tin PID/kết nối mạng (ss -tupn) trước khi cô lập xử lý sự cố bảo mật.",
        "Với lỗi Memory Leak hợp lệ: thiết lập Swap dự phòng (fallocate 2G-4G với swappiness=10), đặt giới hạn bộ nhớ (--max-old-space-size cho Node.js, mem_limit cho Docker) và khởi động lại dịch vụ."
      ]
    },
    {
      "stepTitle": "Phân tích gốc rễ và phòng ngừa tái diễn",
      "actions": [
        "Rà soát lại thay đổi code/config gần nhất, tối ưu truy vấn chậm hoặc sửa rò rỉ bộ nhớ (Memory Leak).",
        "Cấu hình cảnh báo sớm ở ngưỡng 85% RAM / 80% CPU để xử lý trước khi hệ thống chạm ngưỡng sập."
      ]
    }
  ],
  "rules": [
    "Quy tắc Load Average: Load Average 1 phút vượt quá số nhân CPU (nproc) liên tục báo hiệu hàng đợi CPU hoặc Disk I/O đang bị tắc nghẽn.",
    "Công thức Node.js Heap Limit: Đặt --max-old-space-size khoảng 70-75% tổng RAM cấp cho container/VPS để chừa chỗ cho OS và các tiến trình khác.",
    "Không lạm dụng Swap để thay thế RAM thật trên Production; Swap chỉ đóng vai trò vùng đệm an toàn tránh OOM Killer đánh sập tức thì."
  ],
  "pitfalls": [
    "Bấm Reboot VPS ngay lập tức khi thấy chậm mà không chụp lại dmesg/log, khiến mất sạch dấu vết chẩn đoán và lỗi tái diễn sau vài giờ.",
    "Quên kiểm tra df -i (Inode usage): ổ đĩa còn 50% GB trống nhưng hết 100% inode do hàng triệu file session/cache nhỏ vẫn làm hệ thống không ghi được log và treo.",
    "Không đặt giới hạn bộ nhớ cho Docker container hoặc PM2 khiến một tiến trình lỗi ăn sạch RAM làm chết lây sang PostgreSQL."
  ],
  "checklist": [
    "Bảng ghi nhận dấu vết sự cố (uptime, free -h, dmesg OOM, top/ps).",
    "Xác định rõ tiến trình thủ phạm và nguyên nhân (OOM, I/O Wait, vòng lặp CPU, hay tiến trình độc hại).",
    "Biện pháp ổn định tức thì (giới hạn RAM container/Node, cấu hình Swap hợp lý).",
    "Kế hoạch xử lý triệt để (RCA) và ngưỡng cảnh báo sớm."
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
