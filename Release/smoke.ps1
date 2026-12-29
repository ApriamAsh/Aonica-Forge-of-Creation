param([switch]$Live, [switch]$Upgrade)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$out=Join-Path $env:TEMP "AonicaSmoke-$([guid]::NewGuid())"
New-Item -ItemType Directory -Path $out | Out-Null
if($Upgrade){
    git -C $root archive --format=zip "--output=$out/previous.zip" c83f97b -- Downloads
    if($LASTEXITCODE){throw 'Cannot read the original 0.1.0 packages from Git history.'}
    Expand-Archive "$out/previous.zip" "$out/baseline"
}
$fw="$env:windir/Microsoft.NET/Framework64/v4.0.30319"
$sdk=dotnet --list-sdks | Select-Object -Last 1
if($sdk -notmatch '^(\S+) \[(.+)\]'){throw 'Install .NET SDK'}
$csc=Join-Path $Matches[2] "$($Matches[1])/Roslyn/bincore/csc.dll"
$refs=@('mscorlib','System','System.Core','System.Net.Http','System.IO.Compression','System.IO.Compression.FileSystem','System.Web.Extensions') | ForEach-Object {"/r:$fw/$_.dll"}
dotnet $csc /nologo /target:exe /nostdlib @refs "/out:$out/Smoke.exe" "$PSScriptRoot/Smoke.cs" "$root/Launcher/Store.cs"
if($LASTEXITCODE){throw 'Compile failed'}
$mode=if($Live){'live'}else{'local'}
& "$out/Smoke.exe" $out "$root/Downloads" $mode
if($LASTEXITCODE){throw "Smoke test failed ($mode)"}
