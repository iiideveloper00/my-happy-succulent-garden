# Windows test-signed APK, fully isolated from any upload or Play signing key.
[CmdletBinding()]
param(
    [string]$JdkHome = $env:JAVA_HOME,
    [string]$Tools = $env:GARDEN_BUILD_TOOLS,
    [string]$Gradle = $env:GARDEN_GRADLE,
    [switch]$Qa,
    [switch]$Offline
)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$root=(Resolve-Path "$PSScriptRoot/..").Path
if (!$Tools -and $env:ANDROID_HOME) {
    $Tools=(Get-ChildItem "$env:ANDROID_HOME/build-tools" -Directory | Sort-Object Name -Descending | Select-Object -First 1).FullName
}
if (!$Gradle) { $Gradle=(Get-Command gradle.bat -ErrorAction Stop).Source }
foreach($dep in @("$JdkHome/bin/java.exe","$JdkHome/bin/keytool.exe","$Tools/zipalign.exe","$Tools/lib/apksigner.jar",$Gradle)){
    if(!$dep -or !(Test-Path -LiteralPath $dep -PathType Leaf)){throw "Missing Android build input $dep"}
}
function Invoke-GardenTool {
    param([string]$Exe, [string[]]$Params)
    & $Exe @Params
    if($LASTEXITCODE){throw "Failed $Exe ($LASTEXITCODE)"}
}
$cert="$root/output/android-signing"
$publish="$root/output/MyHappySucculentGarden-1.1.0-solo.apk"
$variant='pilot'
if($Qa) {
    $publish="$root/output/android-test/QA-DO-NOT-SHARE.apk"
    $variant='debug'
}
$goal='assemble'+$variant.Substring(0,1).ToUpperInvariant()+$variant.Substring(1)
[void][IO.Directory]::CreateDirectory($cert)
[void][IO.Directory]::CreateDirectory((Split-Path $publish))
Push-Location $root
$previousJava=$env:JAVA_HOME
try {
    $env:JAVA_HOME=$JdkHome
    Invoke-GardenTool 'node' @('build.cjs')
    $inputs=Get-Content -LiteralPath "$PSScriptRoot/assets.txt" -Encoding UTF8
    # This testing identity is unique to this checkout. The password is protected by Windows DPAPI.
    $store="$cert/garden-local-test.p12"
    $pw="$cert/garden-local-test.dpapi"
    if(!(Test-Path -LiteralPath $pw) -and !(Test-Path -LiteralPath $store)){
        $random=[byte[]]::new(32)
        $rng=[System.Security.Cryptography.RandomNumberGenerator]::Create()
        try{$rng.GetBytes($random)}finally{$rng.Dispose()}
        $secure=ConvertTo-SecureString -String ([Convert]::ToBase64String($random)) -AsPlainText -Force
        [IO.File]::WriteAllText($pw,(ConvertFrom-SecureString -SecureString $secure))
    }
    $secure=ConvertTo-SecureString -String ([IO.File]::ReadAllText($pw))
    $env:GARDEN_TEST_STORE=[Management.Automation.PSCredential]::new('test',$secure).GetNetworkCredential().Password
    if(!(Test-Path -LiteralPath $store)){
        Invoke-GardenTool "$JdkHome/bin/keytool.exe" @('-genkeypair','-alias','garden-test','-storetype','PKCS12',
            '-keystore',$store,'-storepass:env','GARDEN_TEST_STORE','-keypass:env','GARDEN_TEST_STORE','-keyalg','RSA',
            '-keysize','3072','-validity','10000','-dname','CN=Garden local testing, O=Garden test, C=TW')
    }

    $opts=@('--no-daemon','--console=plain','--project-dir','android','--project-cache-dir','output/project-gradle',$goal)
    if ($Offline) { $opts+='--offline' }
    Invoke-GardenTool $Gradle $opts
    $env:GARDEN_TEST_STORE=$null
    $apks=@(Get-ChildItem "output/android-gradle/build/outputs/apk/$variant" -File -Filter '*.apk')
    if($apks.Count -ne 1){ throw "Expected one signed APK for $variant" }
    $signed=$apks[0].FullName
    Invoke-GardenTool "$JdkHome/bin/java.exe" @('-jar',"$Tools/lib/apksigner.jar",'verify','--verbose',$signed)
    Invoke-GardenTool "$Tools/zipalign.exe" @('-c','4',(Resolve-Path -LiteralPath $signed -Relative))
    if (Test-Path -LiteralPath "$Tools/aapt.exe") {
        # The Windows aapt executable requires an ASCII path on some SDK revisions.
        $relative = Resolve-Path -LiteralPath $signed -Relative
        $permissions = & "$Tools/aapt.exe" dump permissions $relative
        if ($LASTEXITCODE -or $permissions -cmatch 'android\.permission\.(INTERNET|ACCESS_NETWORK_STATE)|com\.android\.vending\.BILLING') {
            throw 'Unexpected network or billing permission in offline APK'
        }
        $pkg = if ($Qa) {'tw.pioter.succulentgarden.qa'} else {'tw.pioter.succulentgarden'}
        if ($permissions -cnotcontains "package: $pkg") {throw 'Unexpected application ID'}
        $badging = & "$Tools/aapt.exe" dump badging $relative
        if ($LASTEXITCODE -or (!$Qa -and ($badging -cmatch 'application-debuggable'))) {throw 'Unexpected APK build type'}
        Write-Output 'Verified package identity and offline permissions'
    }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip=[IO.Compression.ZipFile]::OpenRead($signed)
    try {
        $entries=@($zip.Entries | Where-Object { $_.FullName -clike 'assets/*' -and $_.Name })
        foreach($entry in $entries) {
            $path=$entry.FullName.Substring(7)
            if($path -notin $inputs -and $path -notmatch '^dexopt/baseline\.profm?$'){throw "Unexpected APK file $path"}
        }
        foreach($path in $inputs){
            $s=$zip.GetEntry("assets/$path").Open()
            try{$hash=(Get-FileHash -Algorithm SHA256 -InputStream $s).Hash}finally{$s.Dispose()}
            if($hash -ne (Get-FileHash -Algorithm SHA256 -LiteralPath "$root/$path").Hash){throw "Wrong asset $path"}
        }
    } finally { $zip.Dispose() }
    Copy-Item -LiteralPath $signed -Destination $publish -Force
    Write-Output "$($inputs.Count) verified assets"
    Write-Output $publish
    Write-Output (Get-FileHash -Algorithm SHA256 -LiteralPath $publish).Hash
} finally {
    $env:GARDEN_TEST_STORE=$null
    $env:JAVA_HOME=$previousJava
    Pop-Location
}
