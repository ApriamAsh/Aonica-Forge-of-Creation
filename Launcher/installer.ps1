param([Parameter(Mandatory)][string]$OutDir)
$ErrorActionPreference='Stop'
$tool=Join-Path $env:TEMP 'Aonica-Wix-4.0.6'
$stamp=Get-Content "$OutDir/build.json" -Raw | ConvertFrom-Json
$msi=Join-Path $OutDir 'AonicaLauncherSetup.msi'
$roll=$env:DOTNET_ROLL_FORWARD
try {
    $env:DOTNET_ROLL_FORWARD='Major'
    if(!(Test-Path "$tool/wix.exe")){
        dotnet tool install wix --version 4.0.6 --tool-path $tool
        if($LASTEXITCODE){throw 'WiX restore failed'}
    }
    Push-Location $tool
    try {
        if(!(Test-Path '.wix/extensions/WixToolset.UI.wixext/4.0.6/wixext4/WixToolset.UI.wixext.dll')){
            & "$tool/wix.exe" extension add WixToolset.UI.wixext/4.0.6
            if($LASTEXITCODE){throw 'WiX UI restore failed'}
        }
        & "$tool/wix.exe" build "$PSScriptRoot/Setup.wxs" -arch x64 -ext WixToolset.UI.wixext -d "Version=$($stamp.version)" -d "BuildId=$($stamp.buildId)" -d "PackageDir=$OutDir" -intermediateFolder "$OutDir/obj" -out $msi
        if($LASTEXITCODE){throw 'Installer compilation failed'}
        $inspection=Join-Path $OutDir 'inspect.wxs'
        & "$tool/wix.exe" msi decompile $msi -o $inspection
        if($LASTEXITCODE){throw 'MSI inspection failed'}
        [xml]$xml=Get-Content $inspection -Raw
        $package=$xml.Wix.Package
        if($package.Version -ne $stamp.version -or $package.Scope -ne 'perUser' -or
           !($xml.OuterXml.Contains($stamp.buildId)) -or
           $xml.SelectNodes("//*[local-name()='Icon' and @Id='Aonica.ico']").Count -ne 1 -or
           $xml.SelectNodes("//*[local-name()='Shortcut' and @Icon='Aonica.ico']").Count -ne 2){throw 'Wrong MSI version, scope or shortcuts'}
        $extracted=Join-Path $OutDir "inspect-$([guid]::NewGuid())"
        $result=Start-Process msiexec.exe -ArgumentList ('/a "{0}" /qn TARGETDIR="{1}"' -f $msi,$extracted) -WindowStyle Hidden -Wait -PassThru
        if($result.ExitCode -ne 0){throw "MSI administrative extraction failed: $($result.ExitCode)"}
        foreach($file in 'build.json','AonicaLauncher.exe'){
            $payload=@(Get-ChildItem -LiteralPath $extracted -Recurse -File -Filter $file)
            if($payload.Count -ne 1 -or (Get-FileHash $payload[0].FullName).Hash -ne (Get-FileHash "$OutDir/$file").Hash){
                throw "MSI payload mismatch: $file"
            }
        }
        Write-Output 'MSI metadata, shortcuts and extracted payloads verified.'
    } finally {Pop-Location}
} finally {$env:DOTNET_ROLL_FORWARD=$roll}
Write-Output $msi
