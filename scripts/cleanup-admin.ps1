# ============================================================
#  C: drive cleanup - REQUIRES ADMINISTRATOR
#  Generated: 2026-12-03
#
#  HOW TO RUN:
#    Right-click this file -> "Run with PowerShell".
#    If UAC blocks it, open an elevated PowerShell and run:
#      powershell -ExecutionPolicy Bypass -File "D:\own\scripts\cleanup-admin.ps1"
#
#  Every step prints before/after free space. Steps are independent;
#  comment out any block you do not want.
# ============================================================

function Show-Free {
    param([string]$Tag)
    $f = (Get-PSDrive C).Free / 1GB
    Write-Host ("[{0}] C: free = {1:N2} GB" -f $Tag, $f) -ForegroundColor Yellow
}

# --- Guard: must be elevated ---
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
           ).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "ERROR: this script must run as Administrator." -ForegroundColor Red
    Write-Host "Right-click PowerShell -> Run as administrator, then re-run."
    exit 1
}

Show-Free "start"
Write-Host ""

# ============================================================
# STEP 1 - Windows Update download cache  (~0.3 GB)
# Safe. Windows re-downloads anything it still needs.
# ============================================================
Write-Host "=== STEP 1: Windows Update download cache ===" -ForegroundColor Cyan
Stop-Service wuauserv -Force -ErrorAction SilentlyContinue
Stop-Service bits     -Force -ErrorAction SilentlyContinue
Remove-Item 'C:\Windows\SoftwareDistribution\Download\*' -Recurse -Force -ErrorAction SilentlyContinue
Start-Service bits    -ErrorAction SilentlyContinue
Start-Service wuauserv -ErrorAction SilentlyContinue
Show-Free "after step 1"
Write-Host ""

# ============================================================
# STEP 2 - WinSxS component store  (expect 3-8 GB)
#
# /AnalyzeComponentStore  is READ-ONLY. Run it first to see how much
# is actually reclaimable before you decide on /ResetBase.
#
# /StartComponentCleanup /ResetBase removes superseded components AND
# makes installed updates non-uninstallable. Irreversible. Takes 10-40 min.
# ============================================================
Write-Host "=== STEP 2: WinSxS component store ===" -ForegroundColor Cyan
Write-Host "--- Analyze (read-only) ---"
Dism.exe /Online /Cleanup-Image /AnalyzeComponentStore

Write-Host ""
Write-Host "Review the numbers above. Press ENTER to run the actual cleanup, or Ctrl+C to skip." -ForegroundColor Yellow
Read-Host "Continue with /ResetBase?" | Out-Null

Dism.exe /Online /Cleanup-Image /StartComponentCleanup /ResetBase
Show-Free "after step 2"
Write-Host ""

# ============================================================
# STEP 3 - Move pagefile.sys from C: to D:  (~28 GB freed on C:)
#
# Risk: if D: ever becomes unavailable at boot, Windows may fail to
# create a page file. D: is a local fixed disk (515 GB, 402 GB free),
# so this is low risk. REBOOT REQUIRED to reclaim the space.
# ============================================================
Write-Host "=== STEP 3: move pagefile C: -> D: ===" -ForegroundColor Cyan

if (-not (Test-Path 'D:\')) {
    Write-Host "ERROR: D: not found, skipping pagefile move." -ForegroundColor Red
} else {
    try {
        $cs = Get-CimInstance Win32_ComputerSystem
        if ($cs.AutomaticManagedPagefile) {
            Set-CimInstance -InputObject $cs -Property @{ AutomaticManagedPagefile = $false }
            Write-Host "Disabled automatic pagefile management."
        }

        Get-CimInstance Win32_PageFileSetting |
            Where-Object { $_.Name -like 'C:*' } |
            ForEach-Object {
                Write-Host "Removing $($_.Name)"
                Remove-CimInstance -InputObject $_
            }

        if (-not (Get-CimInstance Win32_PageFileSetting | Where-Object { $_.Name -like 'D:*' })) {
            # 31.8 GB RAM -> 8 GB initial / 32 GB max is a sane range
            Set-WmiInstance -Class Win32_PageFileSetting -Arguments @{
                Name        = 'D:\pagefile.sys'
                InitialSize = 8192
                MaximumSize = 32768
            } | Out-Null
            Write-Host "Created D:\pagefile.sys (initial 8 GB, max 32 GB)."
        }

        Write-Host "Current pagefile settings:"
        Get-CimInstance Win32_PageFileSetting | Select-Object Name, InitialSize, MaximumSize | Format-Table -AutoSize
    } catch {
        Write-Host "pagefile move failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}
Write-Host "NOTE: C:\pagefile.sys only disappears after a reboot."
Write-Host ""

# ============================================================
# STEP 4 - hibernate file  C:\hiberfil.sys  (12.7 GB)
#
# Two options. Pick ONE and uncomment it.
#
#   A) powercfg /h off            -> deletes hiberfil.sys entirely (12.7 GB)
#                                    loses hibernate AND Fast Startup
#   B) powercfg /h /type reduced  -> shrinks to ~20% of RAM (~6 GB saved)
#                                    keeps Fast Startup, loses hibernate
# ============================================================
Write-Host "=== STEP 4: hibernate file (currently disabled in this script) ===" -ForegroundColor Cyan
Write-Host "Uncomment one of the two lines below to apply:"
Write-Host "  powercfg /h off"
Write-Host "  powercfg /h /type reduced"
Write-Host ""

# powercfg /h off
# powercfg /h /type reduced

# Show-Free "after step 4"
Write-Host ""

# ============================================================
# SUMMARY
# ============================================================
Write-Host "=== DONE ===" -ForegroundColor Green
Show-Free "final"
Write-Host "Reminder: reboot to release C:\pagefile.sys and to clear"
Write-Host "the ~1.7 GB of locked files still sitting in the Recycle Bin."
