import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
