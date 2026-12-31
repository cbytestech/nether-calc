' nether-calc/Minecraft Toolkit.vbs
' Windows launcher: opens the Minecraft Toolkit as a small app window (no tabs, no address bar).
' Uses Microsoft Edge (built into Windows 10/11), or Google Chrome if Edge is missing.
Option Explicit
Dim sh, fso, dir, url, profile, exe, cmd, p, pf, pf86, local
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

dir = fso.GetParentFolderName(WScript.ScriptFullName)
url = "file:///" & Replace(Replace(dir, "\", "/"), " ", "%20") & "/index.html"
profile = sh.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\MinecraftToolkit"   ' saved data lives here

pf = sh.ExpandEnvironmentStrings("%ProgramFiles%")
pf86 = sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%")
local = sh.ExpandEnvironmentStrings("%LOCALAPPDATA%")

exe = ""
For Each p In Array( _
    pf86 & "\Microsoft\Edge\Application\msedge.exe", _
    pf & "\Microsoft\Edge\Application\msedge.exe", _
    pf & "\Google\Chrome\Application\chrome.exe", _
    pf86 & "\Google\Chrome\Application\chrome.exe", _
    local & "\Google\Chrome\Application\chrome.exe")
    If fso.FileExists(p) Then exe = p : Exit For
Next

If exe = "" Then
    MsgBox "Minecraft Toolkit needs Microsoft Edge or Google Chrome, and neither was found.", vbExclamation, "Minecraft Toolkit"
    WScript.Quit 1
End If

cmd = """" & exe & """ --app=""" & url & """ --window-size=380,700 --user-data-dir=""" & profile & """"
sh.Run cmd, 1, False
