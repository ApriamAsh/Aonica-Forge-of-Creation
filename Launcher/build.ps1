param([switch]$Test, [string]$OutDir = (Join-Path $env:TEMP "AonicaBuild"), [string]$ReleaseVersion, [string]$BuildId)
. "$PSScriptRoot/../Release/common.ps1"
$OutDir=[IO.Path]::GetFullPath($OutDir)
$stamp=New-BuildStamp 'launcher' $OutDir $ReleaseVersion $BuildId
Set-Location $PSScriptRoot
$fw="$env:windir\Microsoft.NET\Framework64\v4.0.30319"
$sdk=(dotnet --list-sdks | Select-Object -Last 1)
if($sdk -notmatch '^(\S+) \[(.+)\]'){throw 'Install a .NET SDK to build.'}
$compiler=Join-Path $Matches[2] "$($Matches[1])\Roslyn\bincore\csc.dll"
$refs=@('mscorlib','System','System.Core','System.Xml','System.Xaml','System.Web.Extensions','System.Net.Http','System.IO.Compression','System.IO.Compression.FileSystem','WPF\PresentationFramework','WPF\PresentationCore','WPF\WindowsBase') | ForEach-Object { "/r:$fw\$_.dll" }
$exe=Join-Path $OutDir 'AonicaLauncher.exe'
$zip=Join-Path $OutDir 'AonicaLauncher-win-x64.zip'
$tests=Join-Path $OutDir 'Tests.exe'
$options=@('/nologo','/nostdlib','/platform:x64','/optimize+','/deterministic','/resource:Shell.xaml,Shell.xaml','Store.cs','App.cs','Sky.cs',"$OutDir/BuildStamp.cs")
$icon=Join-Path $OutDir 'Aonica.ico'
dotnet $compiler @refs /nologo /nostdlib /target:exe "/out:$OutDir/Emblem.exe" Emblem.cs
if($LASTEXITCODE){throw 'Icon builder compilation failed'}
& "$OutDir/Emblem.exe" $OutDir
if($LASTEXITCODE){throw 'Icon rendering failed'}
dotnet $compiler @refs @options "/win32icon:$icon" /target:winexe "/out:$exe"
if($LASTEXITCODE){throw 'Build failed'}
Compress-Archive -LiteralPath $exe,"$OutDir/build.json" -DestinationPath $zip -Force
Write-Output $zip
if($Test){
    foreach($version in '0.10.0','0.11.0'){
        $fixture=Join-Path $OutDir "fixture-$version"
        $null=New-BuildStamp 'game' $fixture $version "game-v$version+$([guid]::NewGuid().ToString('N'))"
        'class Fixture { static void Main(){} }' | Set-Content "$fixture/Fixture.cs"
        dotnet $compiler @refs /nologo /nostdlib /target:exe "/out:$fixture/Aonica.exe" "$fixture/BuildStamp.cs" "$fixture/Fixture.cs"
        if($LASTEXITCODE){throw 'Fixture compilation failed'}
        Compress-Archive -LiteralPath "$fixture/Aonica.exe","$fixture/build.json" -DestinationPath "$fixture.zip" -Force
    }
    dotnet $compiler @refs @options Tests.cs /main:Aonica.Tests /target:exe "/out:$tests"
    if($LASTEXITCODE){throw 'Test build failed'}
    & $tests
    if($LASTEXITCODE){throw 'Tests failed'}
}
