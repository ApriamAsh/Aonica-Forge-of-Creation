[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidateSet('game','launcher')][string]$Component,
    [ValidateSet('Patch','Minor','Major')][string]$Bump='Patch',
    [Parameter(Mandatory)][ValidateNotNullOrEmpty()][string]$Notes
)
. "$PSScriptRoot/common.ps1"
$Component=$Component.ToLowerInvariant()
$feed=Get-Content $Channel -Raw | ConvertFrom-Json
$previous=$feed.$Component.version
$next=Get-NextVersion $previous $Bump
$tag="$Component-v$next"
$buildId=$tag+'+'+[guid]::NewGuid().ToString('N')
$temp=Join-Path $env:TEMP "Aonica-$buildId"
$project=if($Component -eq 'game'){'Game'}else{'Launcher'}
$asset=if($Component -eq 'game'){'Aonica-win-x64.zip'}else{'AonicaLauncher-win-x64.zip'}
$zip=Join-Path $temp $asset
$dest=Join-Path $Root "Downloads/$asset"
$oldHash=(Get-FileHash $Channel).Hash
$oldZip=(Get-FileHash $dest).Hash
if($Component -eq 'game'){
    foreach($test in 'Planet/test.js','Game/test.js','Game/knowledge.test.js','Game/zones.test.js','Game/liquids.test.js','Game/polity.test.js','Game/divinity.test.js','Game/war.test.js','Game/work.test.js','Game/stores.test.js'){
        node "$Root/$test"
        if ($LASTEXITCODE) {throw "Test failed: $test"}
    }
}
Push-Location
try {
    & "$Root/$project/build.ps1" -Test -OutDir $temp -ReleaseVersion $next -BuildId $buildId
} finally { Pop-Location }
$entry=[ordered]@{
    version=$next;buildId=$buildId;notes=$Notes
    size=(Get-Item $zip).Length;digest='sha256:'+(Get-FileHash $zip).Hash.ToLowerInvariant()
}
Test-ReleasePackage $Component $entry $zip
if($Component -eq 'launcher'){
    & "$Root/Launcher/installer.ps1" -OutDir $temp
    $msi=Join-Path $temp 'AonicaLauncherSetup.msi'
    $entry.installerDigest='sha256:'+(Get-FileHash $msi).Hash.ToLowerInvariant()
}
if((Get-FileHash $Channel).Hash -ne $oldHash -or (Get-FileHash $dest).Hash -ne $oldZip){throw 'Channel changed during tests. Retry.'}
$feed.$Component=$entry
$feed | ConvertTo-Json -Depth 4 | Set-Content "$temp/stable.json" -Encoding utf8NoBOM
Copy-Item $zip $dest -Force
if($Component -eq 'launcher'){Copy-Item $msi "$Root/Downloads/AonicaLauncherSetup.msi" -Force}
Copy-Item "$temp/stable.json" $Channel -Force
Write-Output "Prepared $previous -> $tag. Commit the changed files in Downloads together."
