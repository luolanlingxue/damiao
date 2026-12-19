$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
 & "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /win32icon:assets\damiao.ico /platform:x64 /out:DAMIAO.exe /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.Web.Extensions.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll /r:Microsoft.Web.WebView2.Core.dll /r:Microsoft.Web.WebView2.WinForms.dll Program.cs DockGeometry.cs GlovePointer.cs Alarms.cs AlarmPanel.cs Hub.cs HubNavigation.cs GameInput.cs
 if($LASTEXITCODE -ne 0){throw '编译失败'}
}finally{Pop-Location}
