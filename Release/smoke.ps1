param([switch]$Live, [switch]$Upgrade, [switch]$PreviousGame, [switch]$PreviousLauncher)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$out=Join-Path $env:TEMP "AonicaSmoke-$([guid]::NewGuid())"
New-Item -ItemType Directory -Path $out | Out-Null
if($PreviousLauncher){
    if($Upgrade -or $PreviousGame){throw 'Choose one upgrade baseline'}
    git -C $root archive --format=zip "--output=$out/previous.zip" 9b2093a -- Downloads/AonicaLauncher-win-x64.zip Downloads/stable.json
    if($LASTEXITCODE){throw 'Cannot read the last pre-fix launcher.'}
    Expand-Archive "$out/previous.zip" "$out/baseline"
}
if($PreviousGame){
    if($Upgrade){throw 'Choose one upgrade baseline'}
    git -C $root archive --format=zip "--output=$out/previous.zip" 164a23a -- Downloads/Aonica-win-x64.zip Downloads/stable.json
    if($LASTEXITCODE){throw 'Cannot read the previous game (0.4.6).'}
    Expand-Archive "$out/previous.zip" "$out/baseline"
}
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
# Exercise the compiled updater that actually ships with the installer.
Expand-Archive "$root/Downloads/AonicaLauncher-win-x64.zip" $out -Force
dotnet $csc /nologo /target:exe /nostdlib @refs "/r:$out/AonicaLauncher.exe" "/out:$out/Smoke.exe" "$PSScriptRoot/Smoke.cs"
if($LASTEXITCODE){throw 'Compile failed'}
$mode=if($Live){'live'}else{'local'}
& "$out/Smoke.exe" $out "$root/Downloads" $mode
if($LASTEXITCODE){throw "Smoke test failed ($mode)"}
