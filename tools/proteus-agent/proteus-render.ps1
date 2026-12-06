param(
  [Parameter(Mandatory=$true)][string]$ProjectPath
)
$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

Add-Type -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class EasyMcuWin32 {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc cb, IntPtr lp);
  [DllImport("user32.dll")] public static extern bool EnumChildWindows(IntPtr parent, EnumWindowsProc cb, IntPtr lp);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int max);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr hWnd, StringBuilder text, int max);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
  [DllImport("user32.dll")] public static extern int GetDlgCtrlID(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);
  [DllImport("user32.dll")] public static extern IntPtr GetMenu(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern IntPtr GetSubMenu(IntPtr hMenu, int position);
  [DllImport("user32.dll")] public static extern int GetMenuItemCount(IntPtr hMenu);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetMenuString(IntPtr hMenu, uint item, StringBuilder text, int max, uint flags);
  [DllImport("user32.dll")] public static extern uint GetMenuItemID(IntPtr hMenu, int position);
  public static string MenuTree(IntPtr hMenu, int depth) {
    if (hMenu == IntPtr.Zero || depth > 8) return "";
    var lines = new StringBuilder();
    int count = GetMenuItemCount(hMenu);
    for (int i=0; i<count; i++) {
      var label = new StringBuilder(512);
      GetMenuString(hMenu, (uint)i, label, label.Capacity, 0x0400);
      IntPtr sub = GetSubMenu(hMenu, i);
      uint id = GetMenuItemID(hMenu, i);
      lines.Append(new string(' ', depth * 2)).Append("Menu position=").Append(i)
        .Append(" id=").Append(id == 0xFFFFFFFF ? -1 : (long)id)
        .Append(" text='").Append(label.ToString()).AppendLine("'");
      if (sub != IntPtr.Zero) lines.Append(MenuTree(sub, depth + 1));
    }
    return lines.ToString();
  }
  public static string Text(IntPtr h) { var b=new StringBuilder(512); GetWindowText(h,b,b.Capacity); return b.ToString(); }
  public static string Class(IntPtr h) { var b=new StringBuilder(256); GetClassName(h,b,b.Capacity); return b.ToString(); }
  public static List<IntPtr> TopWindows(int pid) {
    var a=new List<IntPtr>();
    EnumWindows((h,l)=>{ uint p; GetWindowThreadProcessId(h,out p); if(p==(uint)pid) a.Add(h); return true; },IntPtr.Zero);
    return a;
  }
  public static List<IntPtr> Children(IntPtr parent) {
    var a=new List<IntPtr>();
    EnumChildWindows(parent,(h,l)=>{a.Add(h);return true;},IntPtr.Zero);
    return a;
  }
}
"@

if (-not (Test-Path -LiteralPath $ProjectPath)) { throw "Temporary Proteus project file was not found: $ProjectPath" }

$candidates = @(
  (Join-Path $env:ProgramFiles "Labcenter Electronics\Proteus 8 Professional\BIN\PDS.EXE"),
  (Join-Path $env:ProgramFiles "Labcenter Electronics\Proteus 9 Professional\BIN\PDS.EXE"),
  (Join-Path ${env:ProgramFiles(x86)} "Labcenter Electronics\Proteus 8 Professional\BIN\PDS.EXE"),
  (Join-Path ${env:ProgramFiles(x86)} "Labcenter Electronics\Proteus 9 Professional\BIN\PDS.EXE")
)
$pds = $candidates | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1
if (-not $pds) {
  foreach ($root in @((Join-Path ${env:ProgramFiles(x86)} "Labcenter Electronics"),(Join-Path $env:ProgramFiles "Labcenter Electronics"))) {
    if (Test-Path -LiteralPath $root) {
      $found = Get-ChildItem -LiteralPath $root -Filter PDS.EXE -File -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
      if ($found) { $pds = $found.FullName; break }
    }
  }
}
if (-not $pds) { throw "PDS.EXE was not found. Install Proteus 8 or 9 on this computer." }

function Get-ProteusWindowDiagnostics([int]$ProcessId) {
  $lines = New-Object System.Collections.Generic.List[string]
  foreach ($h in [EasyMcuWin32]::TopWindows($ProcessId)) {
    $title = [EasyMcuWin32]::Text($h)
    $class = [EasyMcuWin32]::Class($h)
    $lines.Add(("Window class='{0}' title='{1}'" -f $class, $title))
    if ($class.StartsWith("LX_APPLN")) {
      $menu = [EasyMcuWin32]::GetMenu($h)
      if ($menu -ne [IntPtr]::Zero) {
        $lines.Add("  Native menu tree:")
        $lines.Add([EasyMcuWin32]::MenuTree($menu, 1))
      } else {
        $lines.Add("  Native menu: not exposed by GetMenu")
      }
    }
    foreach ($child in [EasyMcuWin32]::Children($h)) {
      $text = [EasyMcuWin32]::Text($child)
      if ($text) {
        $lines.Add(("  Control id={0} class='{1}' text='{2}'" -f [EasyMcuWin32]::GetDlgCtrlID($child), [EasyMcuWin32]::Class($child), $text))
      }
    }
  }
  if ($lines.Count -eq 0) { return "Không tìm thấy cửa sổ cấp cao nào thuộc tiến trình Proteus." }
  return ($lines -join "`n")
}

$proc = $null
$main = [IntPtr]::Zero
$oldClipboardText = $null
$oldClipboardImage = $null
try {
  $stem = [IO.Path]::GetFileNameWithoutExtension($ProjectPath)
  $proc = Start-Process -FilePath $pds -WorkingDirectory (Split-Path -Parent $pds) -ArgumentList ('"{0}"' -f $ProjectPath) -PassThru
  for ($i=0; $i -lt 180 -and $main -eq [IntPtr]::Zero; $i++) {
    if ($proc.HasExited) { throw "Proteus closed while opening the project (exit code $($proc.ExitCode))." }
    foreach ($h in [EasyMcuWin32]::TopWindows($proc.Id)) {
      $title = [EasyMcuWin32]::Text($h)
      $class = [EasyMcuWin32]::Class($h)
      if ($class.StartsWith("LX_APPLN") -and $title.Contains($stem) -and $title.Contains("Proteus")) { $main=$h; break }
    }
    if ($main -eq [IntPtr]::Zero) { Start-Sleep -Milliseconds 500 }
  }
  if ($main -eq [IntPtr]::Zero) { throw "Could not find the Proteus schematic window after 90 seconds. Check for a dialog waiting for input." }

  # Proteus 8/9: File > Export Graphics > Export Bitmap (WM_COMMAND ID 22).
  [void][EasyMcuWin32]::PostMessage($main,0x0111,[IntPtr]22,[IntPtr]::Zero)
  $dialog = [IntPtr]::Zero
  for ($i=0; $i -lt 40 -and $dialog -eq [IntPtr]::Zero; $i++) {
    foreach ($h in [EasyMcuWin32]::TopWindows($proc.Id)) {
      if ([EasyMcuWin32]::Class($h) -eq "#32770" -and [EasyMcuWin32]::Text($h) -match "Export Bitmap") { $dialog=$h; break }
    }
    if ($dialog -eq [IntPtr]::Zero) { Start-Sleep -Milliseconds 250 }
  }
  if ($dialog -eq [IntPtr]::Zero) {
    $diagnostics = Get-ProteusWindowDiagnostics -ProcessId $proc.Id
    $version = [Diagnostics.FileVersionInfo]::GetVersionInfo($pds).FileVersion
    throw ("Proteus không mở hộp thoại Export Bitmap. Phiên bản PDS: {0}. Có thể đang bị chặn bởi hộp thoại thư viện/xác nhận hoặc mã menu không tương thích. Cửa sổ thực tế:`n{1}" -f $version, $diagnostics)
  }

  $controls = @{}
  foreach ($h in [EasyMcuWin32]::Children($dialog)) { $controls[[EasyMcuWin32]::GetDlgCtrlID($h)] = $h }
  foreach ($id in @(514,1026,1539)) {
    if (-not $controls.ContainsKey($id)) { throw "The Export Bitmap dialog is missing required control ID $id." }
    if ([EasyMcuWin32]::SendMessage($controls[$id],0x00F0,[IntPtr]::Zero,[IntPtr]::Zero).ToInt64() -eq 0) {
      [void][EasyMcuWin32]::SendMessage($controls[$id],0x00F5,[IntPtr]::Zero,[IntPtr]::Zero)
    }
  }
  if ($controls.ContainsKey(3584) -and [EasyMcuWin32]::SendMessage($controls[3584],0x00F0,[IntPtr]::Zero,[IntPtr]::Zero).ToInt64() -ne 0) {
    [void][EasyMcuWin32]::SendMessage($controls[3584],0x00F5,[IntPtr]::Zero,[IntPtr]::Zero)
  }
  $ok = [EasyMcuWin32]::Children($dialog) | Where-Object { [EasyMcuWin32]::Class($_) -eq "Button" -and (([EasyMcuWin32]::Text($_)).Replace([string][char]38, [string]::Empty).Trim() -eq "OK") } | Select-Object -First 1
  if (-not $ok) { throw "Could not find the OK button in the Export Bitmap dialog." }

  if ([System.Windows.Forms.Clipboard]::ContainsImage()) { $oldClipboardImage=[System.Windows.Forms.Clipboard]::GetImage().Clone() }
  elseif ([System.Windows.Forms.Clipboard]::ContainsText()) { $oldClipboardText=[System.Windows.Forms.Clipboard]::GetText() }
  [System.Windows.Forms.Clipboard]::Clear()
  [void][EasyMcuWin32]::SendMessage($ok,0x00F5,[IntPtr]::Zero,[IntPtr]::Zero)

  $image = $null
  for ($i=0; $i -lt 100 -and -not $image; $i++) {
    Start-Sleep -Milliseconds 300
    try { $image = [System.Windows.Forms.Clipboard]::GetImage() } catch { $image = $null }
  }
  if (-not $image) { throw "Proteus did not copy the exported schematic image to the clipboard." }
  $stream = New-Object IO.MemoryStream
  $image.Save($stream,[System.Drawing.Imaging.ImageFormat]::Png)
  [Convert]::ToBase64String($stream.ToArray())
  $stream.Dispose()
  $image.Dispose()
}
finally {
  try {
    if ($oldClipboardImage) { [System.Windows.Forms.Clipboard]::SetImage($oldClipboardImage); $oldClipboardImage.Dispose() }
    elseif ($oldClipboardText -ne $null) { [System.Windows.Forms.Clipboard]::SetText($oldClipboardText) }
  } catch {}
  if ($proc -and -not $proc.HasExited) {
    if ($main -ne [IntPtr]::Zero) { [void][EasyMcuWin32]::PostMessage($main,0x0010,[IntPtr]::Zero,[IntPtr]::Zero) }
    try { if (-not $proc.WaitForExit(10000)) { $proc.Kill() } } catch {}
  }
}
