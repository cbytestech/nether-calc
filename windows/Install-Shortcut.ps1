# nether-calc/windows/Install-Shortcut.ps1
# Puts a "Minecraft Toolkit" shortcut (with the icon) on the Desktop and in the Start menu.
# Run: right-click > Run with PowerShell. No admin needed.
$root = Split-Path -Parent $PSScriptRoot
$launcher = Join-Path $root "Minecraft Toolkit.vbs"
$icon = Join-Path $PSScriptRoot "icon.ico"
$sh = New-Object -ComObject WScript.Shell
foreach ($dir in @([Environment]::GetFolderPath("Desktop"), (Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs"))) {
    $lnk = $sh.CreateShortcut((Join-Path $dir "Minecraft Toolkit.lnk"))
    $lnk.TargetPath = "$env:WINDIR\System32\wscript.exe"
    $lnk.Arguments = "`"$launcher`""
    $lnk.WorkingDirectory = $root
    $lnk.IconLocation = $icon
    $lnk.Description = "Minecraft Toolkit"
    $lnk.Save()
}
Write-Host "Done. Look for 'Minecraft Toolkit' on your Desktop and in the Start menu."
