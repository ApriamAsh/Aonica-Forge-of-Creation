param([switch]$Test, [string]$OutDir = (Join-Path $env:TEMP "AonicaBuild"))
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$fw="$env:windir\Microsoft.NET\Framework64\v4.0.30319"
$sdk=(dotnet --list-sdks | Select-Object -Last 1)
if($sdk -notmatch '^(\S+) \[(.+)\]'){throw 'Install a .NET SDK to build.'}
$compiler=Join-Path $Matches[2] "$($Matches[1])\Roslyn\bincore\csc.dll"
$refs=@('mscorlib','System','System.Core','System.Xml','System.Xaml','System.Web.Extensions','System.Net.Http','System.IO.Compression','System.IO.Compression.FileSystem','WPF\PresentationFramework','WPF\PresentationCore','WPF\WindowsBase') | ForEach-Object { "/r:$fw\$_.dll" }
$OutDir=[IO.Directory]::CreateDirectory($OutDir).FullName
$exe=Join-Path $OutDir 'AonicaLauncher.exe'
$zip=Join-Path $OutDir 'AonicaLauncher-win-x64.zip'
$tests=Join-Path $OutDir 'Tests.exe'
$options=@('/nologo','/nostdlib','/platform:x64','/optimize+','/deterministic','/resource:Shell.xaml,Shell.xaml','Store.cs','App.cs','Sky.cs')
dotnet $compiler @refs @options /target:winexe "/out:$exe"
if($LASTEXITCODE){throw 'Build failed'}
Compress-Archive -LiteralPath $exe -DestinationPath $zip -Force
Write-Output $zip
if($Test){
    dotnet $compiler @refs @options Tests.cs /main:Aonica.Tests /target:exe "/out:$tests"
    if($LASTEXITCODE){throw 'Test build failed'}
    & $tests
    if($LASTEXITCODE){throw 'Tests failed'}
}
