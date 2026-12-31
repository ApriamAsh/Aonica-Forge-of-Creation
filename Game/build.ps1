param([switch]$Test, [string]$OutDir = (Join-Path $env:TEMP "AonicaGame-$([guid]::NewGuid())"), [string]$ReleaseVersion, [string]$BuildId)
. "$PSScriptRoot/../Release/common.ps1"
$out=[IO.Path]::GetFullPath($OutDir)
$stamp=New-BuildStamp 'game' $out $ReleaseVersion $BuildId
Set-Location $PSScriptRoot
$version='1.0.2903.40'
$pkg=Join-Path $HOME ".nuget/packages/microsoft.web.webview2/$version"
if(Test-Path "$out/package"){throw 'Use a fresh output directory for each game build.'}
$stage=Join-Path $out 'package'
New-Item -ItemType Directory -Path "$stage/Web" -Force | Out-Null
if(!(Test-Path "$pkg/lib/net462/Microsoft.Web.WebView2.Core.dll")){
  dotnet new console -o "$out/restore" --no-restore
  dotnet add "$out/restore" package Microsoft.Web.WebView2 --version $version
  if($LASTEXITCODE){throw 'Restore failed'}
}
Copy-Item ../Planet/planet.js,../Planet/tables.js,ui.js,work.js,rules.js,discoveries.js,knowledge.js,equipment.js,stores.js,ledger.js,zones.js,blood.js,liquids.js,territory.js,academy.js,polity.js,realm.js,battle.js,war.js,campaign.js,gifts.js,divinity.js,sound.js,style.css "$stage/Web"
Copy-Item -Recurse Sounds "$stage/Web/Sounds"
Copy-Item "$out/build.json" $stage
(Get-Content index.html -Raw).Replace('DEV_VERSION',"v$($stamp.version)").Replace('DEV_BUILD',$stamp.buildId) | Set-Content "$stage/Web/index.html" -Encoding utf8NoBOM
Copy-Item "$pkg/lib/net462/Microsoft.Web.WebView2.Core.dll","$pkg/lib/net462/Microsoft.Web.WebView2.WinForms.dll","$pkg/runtimes/win-x64/native/WebView2Loader.dll","$pkg/LICENSE.txt","$pkg/NOTICE.txt" $stage
$fw="$env:windir/Microsoft.NET/Framework64/v4.0.30319"
$sdk=dotnet --list-sdks | Select-Object -Last 1
if($sdk -notmatch '^(\S+) \[(.+)\]'){throw 'Install .NET SDK'}
$csc=Join-Path $Matches[2] "$($Matches[1])/Roslyn/bincore/csc.dll"
$refs=@('mscorlib','System','System.Core','System.Windows.Forms','System.Drawing') | ForEach-Object {"/r:$fw/$_.dll"}
dotnet $csc /nologo /target:winexe /nostdlib /platform:x64 /optimize+ /deterministic @refs "/r:$stage/Microsoft.Web.WebView2.Core.dll" "/r:$stage/Microsoft.Web.WebView2.WinForms.dll" "/out:$stage/Aonica.exe" App.cs "$out/BuildStamp.cs"
if($LASTEXITCODE){throw 'Compilation failed'}
if($Test){
  $previousSaves=$env:AONICA_SAVES
  try {
    $env:AONICA_SAVES=Join-Path $out 'test-saves'
    $process=Start-Process -FilePath "$stage/Aonica.exe" -ArgumentList '--probe' -WindowStyle Hidden -PassThru -Wait
  } finally { $env:AONICA_SAVES=$previousSaves }
  if($process.ExitCode -ne 0){throw 'Desktop runtime probe failed'}
  Write-Output 'Desktop turn and save passed'
}
$zip=Join-Path $out 'Aonica-win-x64.zip'
Compress-Archive -Path "$stage/*" -DestinationPath $zip -Force
Write-Output $stage
if($Test){
  $extra=@('System.Net.Http','System.IO.Compression','System.IO.Compression.FileSystem','System.Web.Extensions') | ForEach-Object {"/r:$fw/$_.dll"}
  dotnet $csc /nologo /target:exe /nostdlib @refs @extra "/out:$out/PackageTest.exe" PackageTest.cs ../Launcher/Store.cs
  if($LASTEXITCODE){throw 'Package test compilation failed'}
  & "$out/PackageTest.exe" $zip "$out/disposable" $stamp.version
  if($LASTEXITCODE){throw 'Launcher staging test failed'}
}
