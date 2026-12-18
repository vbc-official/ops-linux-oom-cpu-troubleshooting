<#
.SYNOPSIS
PowerShell runner for standalone skill repository ops-linux-oom-cpu-troubleshooting.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/ops-linux-oom-cpu-troubleshooting'
)

$ErrorActionPreference = 'Stop'
$SkillId = '437'
$SkillSlug = 'ops-linux-oom-cpu-troubleshooting'
$RepoUrl = 'https://github.com/vbc-official/ops-linux-oom-cpu-troubleshooting.git'

$RequiredInputs = @(
    @{ Field = 'Triệu chứng & Thời điểm xảy ra'; Detail = 'Dịch vụ nào bị chết, thời điểm bắt đầu chậm, có trùng với đợt deploy hoặc cron job nào không.' },
    @{ Field = 'Quyền truy cập khẩn cấp'; Detail = 'SSH hoặc VNC/Serial Console từ nhà cung cấp Cloud nếu SSH bị treo.' },
    @{ Field = 'Thông số cấu hình VPS'; Detail = 'Số vCPU, dung lượng RAM vật lý và tình trạng Swap hiện tại.' },
    @{ Field = 'Nhật ký hệ thống'; Detail = 'Quyền đọc dmesg, journalctl, /var/log/syslog và log ứng dụng.' }
)
$Checklist = @(
    'Bảng ghi nhận dấu vết sự cố (uptime, free -h, dmesg OOM, top/ps).',
    'Xác định rõ tiến trình thủ phạm và nguyên nhân (OOM, I/O Wait, vòng lặp CPU, hay tiến trình độc hại).',
    'Biện pháp ổn định tức thì (giới hạn RAM container/Node, cấu hình Swap hợp lý).',
    'Kế hoạch xử lý triệt để (RCA) và ngưỡng cảnh báo sớm.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Chẩn đoán và xử lý nhanh sự cố máy chủ Linux hết RAM (OOM) hoặc treo CPU'
            Category = 'Hạ tầng Cloud, VPS, DevOps & SecOps'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
