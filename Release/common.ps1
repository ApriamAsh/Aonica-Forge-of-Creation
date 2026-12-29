$ErrorActionPreference='Stop'
$Root=Split-Path $PSScriptRoot -Parent
$Channel=Join-Path $Root 'Downloads/stable.json'

function Assert-VersionNumber([string]$Number) {
    if ($Number -cnotmatch '^(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\.(0|[1-9]\d{0,4})\z' -or
        ($Number.Split('.') | Where-Object { [int]$_ -gt 65534 })) {
        throw "Expected three canonical version fields from 0 to 65534, got $Number."
    }
}
function Get-NextVersion([string]$Current,[ValidateSet('Patch','Minor','Major')]$Bump='Patch') {
    Assert-VersionNumber $Current
    $v=[version]$Current
    $next=switch($Bump) {
        'Major' {"$($v.Major+1).0.0"}
        'Minor' {"$($v.Major).$($v.Minor+1).0"}
        'Patch' {"$($v.Major).$($v.Minor).$($v.Build+1)"}
    }
    Assert-VersionNumber $next
    return $next
}
function New-BuildStamp([string]$Component,[string]$Directory,[string]$Number,[string]$Id) {
    if (!$Number -and !$Id) {
        $current=(Get-Content $Channel -Raw | ConvertFrom-Json).$Component
        $Number=$current.version
        # A development rebuild must never impersonate a published artifact.
        $Id="$Component-v$Number+$([guid]::NewGuid().ToString('N'))"
    }
    Assert-VersionNumber $Number
    if ($Id -cnotmatch ('^'+[regex]::Escape("$Component-v$Number")+'\+(dev\.)?[0-9a-f]{32}\z')) {throw "Invalid build ID: $Id"}
    New-Item -ItemType Directory -Force -Path $Directory | Out-Null
    $metadata=[ordered]@{component=$Component;version=$Number;buildId=$Id}
    $metadata | ConvertTo-Json | Set-Content "$Directory/build.json" -Encoding utf8NoBOM
    @"
using System.Reflection;
[assembly: AssemblyVersion("$Number.0")]
[assembly: AssemblyFileVersion("$Number.0")]
[assembly: AssemblyInformationalVersion("$Id")]
internal static class BuildStamp {
    public const string Number="$Number";
    public const string Id="$Id";
}
"@ | Set-Content "$Directory/BuildStamp.cs" -Encoding utf8NoBOM
    return $metadata
}
function Test-ReleasePackage([string]$Component,$Entry,[string]$Zip) {
    Assert-VersionNumber $Entry.version
    $tag="$Component-v$($Entry.version)"
    if ($Entry.buildId -cnotmatch ('^'+[regex]::Escape($tag)+'\+[0-9a-f]{32}\z')) {throw "Invalid release build ID for $tag"}
    if ((Get-Item $Zip).Length -ne $Entry.size -or
        ('sha256:'+(Get-FileHash $Zip -Algorithm SHA256).Hash.ToLowerInvariant()) -cne $Entry.digest) {throw "Wrong archive for $tag"}
    $dir=Join-Path $env:TEMP "AonicaVerify-$([guid]::NewGuid())"
    Expand-Archive -LiteralPath $Zip -DestinationPath $dir
    $meta=Get-Content "$dir/build.json" -Raw | ConvertFrom-Json
    $exe=if($Component -eq 'game'){'Aonica.exe'}else{'AonicaLauncher.exe'}
    $file=(Get-Item "$dir/$exe").VersionInfo
    if ($meta.component -cne $Component -or $meta.version -cne $Entry.version -or $meta.buildId -cne $Entry.buildId -or
        $file.FileVersion -cne "$($Entry.version).0" -or $file.ProductVersion -cne $Entry.buildId -or
        [Reflection.AssemblyName]::GetAssemblyName("$dir/$exe").Version.ToString() -cne "$($Entry.version).0") {
        throw "Executable or metadata mismatch for $tag"
    }
    if ($Component -eq 'game') {
        $page=Get-Content "$dir/Web/index.html" -Raw
        if (!$page.Contains($Entry.buildId) -or !$page.Contains("v$($Entry.version)")) {throw "Game UI mismatch for $tag"}
    }
    Write-Output "Verified $tag ($($Entry.buildId))"
}
