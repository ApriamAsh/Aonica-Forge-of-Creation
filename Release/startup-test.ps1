# Windows desktop integration test. Isolate only the profile and mutex and keep
# production bootstrap, slot launches, window lifetime and release stamp intact.
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$work=Join-Path $env:TEMP "AonicaBoot-$([guid]::NewGuid().ToString('N'))"
$src=Join-Path $work 'Launcher'
$profilePath=Join-Path $work 'profile'
New-Item -ItemType Directory -Path $src,"$work/Release","$work/Downloads",$profilePath | Out-Null
Copy-Item "$root/Launcher/*" -Destination $src -Recurse
Copy-Item "$PSScriptRoot/common.ps1" "$work/Release/"
Copy-Item "$root/Downloads/stable.json" "$work/Downloads/"
$feed=Get-Content "$work/Downloads/stable.json" -Raw | ConvertFrom-Json
$code=Get-Content "$src/App.cs" -Raw
$old='Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Aonica","ForgeOfCreation")'
if(!$code.Contains($old) -or !$code.Contains('Local\Aonica.Forge.Launcher')){throw 'Startup source changed. Check test isolation.'}
$code.Replace($old,'@"'+$profilePath.Replace('"','""')+'"').Replace('Local\Aonica.Forge.Launcher','Local\Aonica.Test.'+[guid]::NewGuid().ToString('N')) | Set-Content "$src/App.cs" -Encoding utf8NoBOM
Push-Location
try {
    & "$src/build.ps1" -ReleaseVersion $feed.launcher.version -BuildId "launcher-v$($feed.launcher.version)+$([guid]::NewGuid().ToString('N'))" -OutDir "$work/starter"
} finally {Pop-Location}
$starter=Join-Path $work 'starter/AonicaLauncher.exe'
$state=Join-Path $profilePath 'state.json'
function Test-LauncherWindow([bool]$managed) {
    $expected=$starter
    if($managed){
        $id=(Get-Content $state -Raw|ConvertFrom-Json).Launcher.Id
        $expected=Join-Path $profilePath "builds\$id\AonicaLauncher.exe"
    }
    $expected=[IO.Path]::GetFullPath($expected)
    $proc=Start-Process -FilePath $starter -WindowStyle Hidden -PassThru
    if($managed -and (!$proc.WaitForExit(8000) -or $proc.ExitCode -ne 0)){throw 'Starter did not hand off'}
    $timeout=(Get-Date).AddSeconds(12)
    do{
        Start-Sleep -Milliseconds 150
        $window=Get-Process -Name AonicaLauncher -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $expected -and $_.MainWindowHandle -ne 0 }
    }while(!$window -and (Get-Date) -lt $timeout)
    if(!$window -or @($window).Count -ne 1){throw 'Expected one launcher window'}
    Start-Sleep -Milliseconds 1000
    $window.Refresh()
    if($window.HasExited -or !$window.Responding -or !$window.MainWindowTitle){throw 'Window did not stay open'}
    Write-Output "OK Stable responsive window, managed=$managed, title=$($window.MainWindowTitle)"
    # Retain a handle so Windows preserves the exit code after the window disappears.
    $null=$window.Handle
    if(!$window.CloseMainWindow()){throw 'Window refused to close'}
    if(!$window.WaitForExit(8000)){throw 'Window did not exit after closing'}
    if($window.ExitCode -ne 0){throw "Launcher exit code: $($window.ExitCode)"}
}
try {
    foreach($previous in $false,$true){
        $settings=@{AutoLauncher=$false;AutoGame=$false}
        if($previous){$settings.Launcher=@{Tag='launcher-v0.1.1';Id=[guid]::NewGuid().ToString('N')}}
        $settings | ConvertTo-Json | Set-Content $state
        Test-LauncherWindow $false
        $active=Get-Content $state -Raw|ConvertFrom-Json
        if($active.Launcher.Tag -ne "launcher-v$($feed.launcher.version)" -or $active.AutoLauncher){throw 'Starter did not repair correctly'}
        Test-LauncherWindow $true
        Test-LauncherWindow $true
        if((Get-Content $state -Raw|ConvertFrom-Json).Launcher.Id -ne $active.Launcher.Id){throw 'Unnecessary reinstallation'}
    }
} finally {
    # Never close a production launcher or a different test run.
    Get-Process -Name AonicaLauncher -ErrorAction SilentlyContinue | Where-Object { $_.Path -and $_.Path.StartsWith($work+'\',[StringComparison]::OrdinalIgnoreCase) } | Stop-Process -ErrorAction SilentlyContinue
}
