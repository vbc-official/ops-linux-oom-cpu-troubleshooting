#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="437"
SKILL_SLUG="ops-linux-oom-cpu-troubleshooting"
REPO_URL="https://github.com/vbc-official/ops-linux-oom-cpu-troubleshooting.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Triệu chứng & Thời điểm xảy ra" "Dịch vụ nào bị chết, thời điểm bắt đầu chậm, có trùng với đợt deploy hoặc cron job nào không."
  printf '  - %s: %s\n' "Quyền truy cập khẩn cấp" "SSH hoặc VNC/Serial Console từ nhà cung cấp Cloud nếu SSH bị treo."
  printf '  - %s: %s\n' "Thông số cấu hình VPS" "Số vCPU, dung lượng RAM vật lý và tình trạng Swap hiện tại."
  printf '  - %s: %s\n' "Nhật ký hệ thống" "Quyền đọc dmesg, journalctl, /var/log/syslog và log ứng dụng."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Bảng ghi nhận dấu vết sự cố (uptime, free -h, dmesg OOM, top/ps)."
  printf '%s\n' "2. [ ] Xác định rõ tiến trình thủ phạm và nguyên nhân (OOM, I/O Wait, vòng lặp CPU, hay tiến trình độc hại)."
  printf '%s\n' "3. [ ] Biện pháp ổn định tức thì (giới hạn RAM container/Node, cấu hình Swap hợp lý)."
  printf '%s\n' "4. [ ] Kế hoạch xử lý triệt để (RCA) và ngưỡng cảnh báo sớm."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
