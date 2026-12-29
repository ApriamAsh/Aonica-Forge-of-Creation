param([switch]$Test)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$version='1.0.2903.40'
$pkg=Join-Path $HOME ".nuget/packages/microsoft.web.webview2/$version"
$out=Join-Path $PSScriptRoot "../../../Outputs/Aonica/game-$([guid]::NewGuid())"
$stage=Join-Path $out 'package'
New-Item -ItemType Directory -Path "$stage/Web" -Force | Out-Null
if(!(Test-Path "$pkg/lib/net462/Microsoft.Web.WebView2.Core.dll")){
  dotnet new console -o "$out/restore" --no-restore
  dotnet add "$out/restore" package Microsoft.Web.WebView2 --version $version
  if($LASTEXITCODE){throw 'Restore failed'}
}
Copy-Item ../Planet/planet.js,../Planet/tables.js,index.html,ui.js,rules.js,style.css "$stage/Web"
Copy-Item "$pkg/lib/net462/Microsoft.Web.WebView2.Core.dll","$pkg/lib/net462/Microsoft.Web.WebView2.WinForms.dll","$pkg/runtimes/win-x64/native/WebView2Loader.dll","$pkg/LICENSE.txt","$pkg/NOTICE.txt" $stage
$fw="$env:windir/Microsoft.NET/Framework64/v4.0.30319"
$sdk=dotnet --list-sdks | Select-Object -Last 1
if($sdk -notmatch '^(\S+) \[(.+)\]'){throw 'Install .NET SDK'}
$csc=Join-Path $Matches[2] "$($Matches[1])/Roslyn/bincore/csc.dll"
$refs=@('mscorlib','System','System.Core','System.Windows.Forms','System.Drawing') | ForEach-Object {"/r:$fw/$_.dll"}
dotnet $csc /nologo /target:winexe /nostdlib /platform:x64 /optimize+ /deterministic @refs "/r:$stage/Microsoft.Web.WebView2.Core.dll" "/r:$stage/Microsoft.Web.WebView2.WinForms.dll" "/out:$stage/Aonica.exe" App.cs
if($LASTEXITCODE){throw 'Compilation failed'}
if($Test){
  $env:AONICA_SAVES=Join-Path $out 'test-saves'
  $process=Start-Process -FilePath "$stage/Aonica.exe" -ArgumentList '--probe' -WindowStyle Hidden -PassThru -Wait
  if($process.ExitCode -ne 0){throw 'Desktop runtime probe failed'}
  Write-Output 'Desktop turn and save passed'
}
Compress-Archive -Path "$stage/*" -DestinationPath ../Downloads/Aonica-win-x64.zip -Force
Write-Output $stage
if($Test){
  $extra=@('System.Net.Http','System.IO.Compression','System.IO.Compression.FileSystem','System.Web.Extensions') | ForEach-Object {"/r:$fw/$_.dll"}
  dotnet $csc /nologo /target:exe /nostdlib @refs @extra "/out:$out/PackageTest.exe" PackageTest.cs ../Launcher/Store.cs
  if($LASTEXITCODE){throw 'Package test compilation failed'}
  & "$out/PackageTest.exe" (Resolve-Path ../Downloads/Aonica-win-x64.zip).Path "$out/disposable"
  if($LASTEXITCODE){throw 'Launcher staging test failed'}
}
