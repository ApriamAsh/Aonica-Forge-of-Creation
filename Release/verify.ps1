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
$paths=git -C $Root diff --name-only $Previous -- Game Planet Launcher
if($LASTEXITCODE){throw 'Cannot determine changed runtime files'}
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
        $runtime=if($kind -eq 'game'){
            $paths | Where-Object {$_ -match '^(Game/.+\.(js|cs|html|css)|Planet/(planet|tables)\.js)$' -and $_ -notmatch '([./]test\.js|/PackageTest\.cs)$'}
        }else{
            $paths | Where-Object {$_ -match '^Launcher/.+\.(cs|xaml|wxs)$' -and $_ -ne 'Launcher/Tests.cs'}
        }
        if($runtime){throw "$kind runtime changed without a new version. Run Release/prepare.ps1 for $kind."}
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
# Every verified game build gets a Git tag only. Only a launcher MSI is a public release.
$repo=$env:GITHUB_REPOSITORY
foreach($kind in 'launcher','game'){
    $current=$feed.$kind
    $tag="$kind-v$($current.version)"
    $existing=git -C $Root tag --list $tag
    if($LASTEXITCODE){throw 'Tag lookup failed'}
    if($existing){
        $target=git -C $Root rev-list -n 1 $tag
        if($LASTEXITCODE){throw "Cannot resolve $tag"}
        if($kind -in $changes -and $target -ne $env:GITHUB_SHA){throw "$tag already exists"}
        $record=git -C $Root show "${target}:Downloads/stable.json" | ConvertFrom-Json
        if($LASTEXITCODE -or $record.$kind.digest -cne $current.digest -or $record.$kind.buildId -cne $current.buildId){
            throw "Published build differs from $tag"
        }
    }else{
        gh api "repos/$repo/git/refs" -f ref="refs/tags/$tag" -f sha=$env:GITHUB_SHA --silent
        if($LASTEXITCODE){throw "Failed to tag $tag"}
    }
    if($kind -eq 'game'){continue}
    $name='AonicaLauncherSetup.msi'
    $releases=gh api "repos/$repo/releases?per_page=100" | ConvertFrom-Json
    if($LASTEXITCODE){throw 'Cannot inspect launcher releases'}
    $release=$releases | Where-Object tag_name -CEQ $tag
    if(!$release){
        gh release create $tag "Downloads/$name" --verify-tag --latest --title "Aonica Launcher $($current.version)" --notes $current.notes
        if($LASTEXITCODE){throw "Failed to publish $tag"}
        $release=gh api "repos/$repo/releases/tags/$tag" | ConvertFrom-Json
    }
    $msi=@($release.assets | Where-Object name -CEQ $name)
    if($LASTEXITCODE -or !$release -or $release.draft -or $release.prerelease -or $release.assets.Count -ne 1 -or $msi.Count -ne 1 -or $msi[0].digest -cne $current.installerDigest){
        throw "Cannot verify published installer for $tag"
    }
}

# One-time transition from the dual-channel releases. Keep tags and repository files.
if($before.game.version -eq '0.2.0' -and $feed.game.version -eq '0.3.0'){
    $public=gh api "repos/$repo/releases" | ConvertFrom-Json
    if($LASTEXITCODE){throw 'Could not inspect legacy releases'}
    $oldGame=$public | Where-Object { $_.tag_name -ceq 'game-v0.2.0' -and !$_.draft }
    if($oldGame){
        if($oldGame.assets.Count -ne 1 -or $oldGame.assets[0].name -cne 'Aonica-win-x64.zip' -or
           $oldGame.assets[0].digest -cne $before.game.digest){throw 'Unexpected legacy game assets'}
        # Unlist the game without deleting its package or tag.
        gh api -X PATCH "repos/$repo/releases/$($oldGame.id)" -F draft=true --silent
        if($LASTEXITCODE){throw 'Cannot unlist game-v0.2.0'}
    }
    $oldLauncher=$public | Where-Object { $_.tag_name -ceq 'launcher-v0.1.1' -and !$_.draft }
    $portable=$oldLauncher.assets | Where-Object name -CEQ 'AonicaLauncher-win-x64.zip'
    if($portable){
        if($portable.digest -cne $feed.launcher.digest -or $feed.launcher.version -cne '0.1.1' -or
           $oldLauncher.assets.Count -ne 2){throw 'Unexpected legacy launcher assets'}
        # Only the duplicate portable attachment. The identical verified file stays in Downloads.
        gh release delete-asset launcher-v0.1.1 AonicaLauncher-win-x64.zip --yes
        if($LASTEXITCODE){throw 'Cannot unlist the portable launcher'}
    }
}
