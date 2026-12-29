param([string]$Previous='HEAD',[switch]$Publish)
. "$PSScriptRoot/common.ps1"
$feed=Get-Content $Channel -Raw | ConvertFrom-Json
if($Previous -notmatch '^(HEAD|[0-9a-f]{7,40})$'){throw 'Invalid baseline commit'}
$files=git -C $Root ls-tree --name-only $Previous -- Downloads/stable.json
if($LASTEXITCODE){throw 'Cannot determine the previous channel'}
if($files){
    $before=git -C $Root show "$Previous^{tree}:Downloads/stable.json" | ConvertFrom-Json
    if($LASTEXITCODE -or !$before){throw 'Cannot read the previous channel'}
}else{
    # First migration from the original pair of 0.1.0 ZIPs.
    $before=@{game=@{version='0.1.0'};launcher=@{version='0.1.0'}}
}
$changes=@()
foreach($kind in 'launcher','game'){
    $current=$feed.$kind
    $old=$before.$kind
    $name=if($kind -eq 'game'){'Aonica-win-x64.zip'}else{'AonicaLauncher-win-x64.zip'}
    $zip=Join-Path $Root "Downloads/$name"
    Test-ReleasePackage $kind $current $zip
    if($kind -eq 'launcher'){
        $installer=Join-Path $Root 'Downloads/AonicaLauncherSetup.msi'
        if(('sha256:'+(Get-FileHash $installer).Hash.ToLowerInvariant()) -cne $current.installerDigest){throw 'Wrong installer digest'}
    }
    Assert-VersionNumber $old.version
    if([version]$current.version -lt [version]$old.version){throw "$kind cannot move backwards"}
    if($current.version -eq $old.version){
        foreach($key in 'buildId','size','digest','installerDigest'){
            if($current.$key -cne $old.$key){throw "$kind package changed without a version bump"}
        }
        # Recover an interrupted publication from the unchanged, verified ZIP.
        if($Publish) {
            $tag="$kind-v$($current.version)"
            $published=git -C $Root tag --list $tag
            if($LASTEXITCODE){throw 'Cannot determine previously published tags'}
            if(!$published){$changes+=$kind}
        }
        continue
    }
    if($current.digest -eq $old.digest -or ($current.buildId -split '\+')[-1] -eq ($old.buildId -split '\+')[-1]){
        throw "Reused $kind build"
    }
    $changes+=$kind
}
if(!$Publish){return}
if($env:GITHUB_REPOSITORY -cne 'ApriamAsh/Aonica-Forge-of-Creation' -or $env:GITHUB_REF -cne 'refs/heads/main' -or
   $env:GITHUB_SHA -ne (git -C $Root rev-parse HEAD)){throw 'Only publish validated builds from the main branch'}
foreach($kind in $changes){
    $current=$feed.$kind
    $tag="$kind-v$($current.version)"
    [string[]]$assets=if($kind -eq 'game'){@('Downloads/Aonica-win-x64.zip')}else{@('Downloads/AonicaLauncher-win-x64.zip','Downloads/AonicaLauncherSetup.msi')}
    $existing=git -C $Root tag --list $tag
    if($LASTEXITCODE){throw 'Tag lookup failed'}
    if($existing){
        if((git -C $Root rev-list -n 1 $tag) -ne $env:GITHUB_SHA){throw "$tag already exists"}
        gh release view $tag --json url
        if($LASTEXITCODE){throw "Existing tag without a release: $tag"}
        continue
    }
    gh release create $tag @assets --target $env:GITHUB_SHA --title "Aonica $tag" --notes $current.notes
    if($LASTEXITCODE){throw "Failed to publish $tag"}
}
