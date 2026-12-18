# Creates the offline Google Play App Bundle. No Play authentication or publishing.
[CmdletBinding()]
param(
    [string]$JdkHome=$env:JAVA_HOME,
    [string]$Gradle=$env:GARDEN_GRADLE,
    [string]$Bundletool=$env:GARDEN_BUNDLETOOL,
    [switch]$Offline,
    [switch]$CreateUploadKey
)
$ErrorActionPreference='Stop'
Set-StrictMode -Version Latest
$root=(Resolve-Path "$PSScriptRoot/../..").Path
$out="$root/output/play"
$checks="$out/verification"
$identity=Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Pioter/PlayUpload/tw.pioter.succulentgarden'
$pkcs="$identity/upload.p12"
$pw="$identity/upload.dpapi"
$publishedCert="$identity/upload.der"
if (!$Gradle) { $Gradle=(Get-Command gradle.bat -ErrorAction Stop).Source }
foreach ($file in @("$JdkHome/bin/java.exe","$JdkHome/bin/keytool.exe","$JdkHome/bin/jarsigner.exe",$Gradle,$Bundletool)) {
    if(!$file -or !(Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing Android build input $file" }
}
if((Get-FileHash -Algorithm SHA256 -LiteralPath $Bundletool).Hash -ne 'A099CFA1543F55593BC2ED16A70A7C67FE54B1747BB7301F37FDFD6D91028E29'){
    throw 'Expected the reviewed bundletool-all-1.18.3.jar'
}
function Invoke-GardenReleaseTool {
    param([string]$Exe,[string[]]$Arguments)
    & $Exe @Arguments
    if($LASTEXITCODE){throw "Failed $Exe ($LASTEXITCODE)"}
}
function Get-GardenStoreSecret {
    $secure=ConvertTo-SecureString -String ([IO.File]::ReadAllText($pw))
    $bstr=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr);$secure.Dispose() }
}
$oldJava=$env:JAVA_HOME
$oldOptions=$env:JAVA_TOOL_OPTIONS
if($env:GARDEN_UPLOAD_PASSWORD -or $env:GARDEN_UPLOAD_STORE -or $env:GARDEN_PLAY_BUNDLE) {
    throw 'Please use a fresh build shell'
}
Push-Location $root
try {
    [void][IO.Directory]::CreateDirectory($checks)
    $env:JAVA_HOME=$JdkHome
    $env:JAVA_TOOL_OPTIONS=$null
    Invoke-GardenReleaseTool 'node' @('build.cjs')
    Invoke-GardenReleaseTool 'node' @('build.cjs','--play')
    $found=@(@($pkcs,$pw,$publishedCert)|Where-Object {Test-Path -LiteralPath $_})
    if ($found.Count -eq 0 -and $CreateUploadKey) {
        [void][IO.Directory]::CreateDirectory($identity)
        $random=[byte[]]::new(32)
        $rng=[System.Security.Cryptography.RandomNumberGenerator]::Create()
        try{$rng.GetBytes($random)}finally{$rng.Dispose()}
        $secure=ConvertTo-SecureString -String ([Convert]::ToBase64String($random)) -AsPlainText -Force
        [Array]::Clear($random,0,$random.Length)
        [IO.File]::WriteAllText($pw,(ConvertFrom-SecureString -SecureString $secure))
        $secure.Dispose()
        $env:GARDEN_UPLOAD_PASSWORD=Get-GardenStoreSecret
        Invoke-GardenReleaseTool "$JdkHome/bin/keytool.exe" @('-genkeypair','-alias','garden-upload','-storetype','PKCS12',
            '-keystore',$pkcs,'-storepass:env','GARDEN_UPLOAD_PASSWORD','-keypass:env','GARDEN_UPLOAD_PASSWORD',
            '-keyalg','RSA','-keysize','4096','-sigalg','SHA256withRSA','-dname','CN=Pioter, O=Pioter, C=TW','-validity','10000','-noprompt')
        Invoke-GardenReleaseTool "$JdkHome/bin/keytool.exe" @('-exportcert','-alias','garden-upload','-storetype','PKCS12',
            '-keystore',$pkcs,'-storepass:env','GARDEN_UPLOAD_PASSWORD','-file',$publishedCert)
    } elseif ($found.Count -ne 3) {
        throw 'Upload identity unavailable or incomplete. Restore it. Use -CreateUploadKey for first-time creation only.'
    }
    $env:GARDEN_UPLOAD_PASSWORD=Get-GardenStoreSecret
    $env:GARDEN_UPLOAD_STORE=$pkcs
    $env:GARDEN_PLAY_BUNDLE='1'
    $opts=@('--no-daemon','--no-configuration-cache','--console=plain','--project-dir','android',
        '--project-cache-dir','output/play/gradle-project',':bundleRelease',':lintRelease')
    if ($Offline){$opts+='--offline'}
    Invoke-GardenReleaseTool $Gradle $opts
    $env:GARDEN_UPLOAD_PASSWORD=$null
    $env:GARDEN_UPLOAD_STORE=$null
    $env:GARDEN_PLAY_BUNDLE=$null
    $bundles=@(Get-ChildItem 'output/android-gradle/build/outputs/bundle/release' -File -Filter '*.aab')
    if($bundles.Count -ne 1){throw 'Expected exactly one App Bundle'}
    $aab=$bundles[0].FullName
    $verify=& "$JdkHome/bin/jarsigner.exe" '-J-Duser.language=en' -verify $aab
    if($LASTEXITCODE -or !($verify -match 'jar verified\.') -or ($verify -match 'unsigned entries')) { throw 'Incomplete App Bundle signature' }
    $details=& "$JdkHome/bin/keytool.exe" '-J-Duser.language=en' -printcert -jarfile $aab
    $certId=(Get-FileHash -LiteralPath $publishedCert -Algorithm SHA256).Hash
    if($LASTEXITCODE -or !(($details -join '').Replace(':','').Contains($certId))) {throw 'Unexpected signing identity'}
    Copy-Item -LiteralPath $publishedCert -Destination "$checks/upload.der" -Force
    Invoke-GardenReleaseTool "$JdkHome/bin/java.exe" @('-jar',$Bundletool,'validate',"--bundle=$aab")
    $xml=& "$JdkHome/bin/java.exe" '-Dfile.encoding=UTF-8' -jar $Bundletool dump manifest "--bundle=$aab"
    if($LASTEXITCODE){throw 'Failed to inspect bundle manifest'}
    $manifest=$xml -join [Environment]::NewLine
    [IO.File]::WriteAllText("$checks/AndroidManifest.xml",$manifest)
    foreach($required in @('package="tw.pioter.succulentgarden"','android:versionCode="4"','android:versionName="1.1.1"',
            'android:minSdkVersion="26"','android:targetSdkVersion="36"','android:allowBackup="false"','android:usesCleartextTraffic="false"')){
        if(!$manifest.Contains($required)){throw "Missing release requirement $required"}
    }
    if($manifest -match 'permission\.(INTERNET|ACCESS_NETWORK_STATE|.*LOCATION|BILLING|AD_ID|CAMERA|READ_|WRITE_|RECORD_AUDIO)|billingclient|android:debuggable="true"'){
        throw 'Unexpected permission, component or debug flags'
    }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip=[IO.Compression.ZipFile]::OpenRead($aab)
    $inputs=Get-Content -LiteralPath "$root/android/assets.txt" -Encoding UTF8
    try {
        if(@($zip.Entries | Where-Object { $_.FullName -match '\.so$|\.(p12|jks|pem|key|dpapi)$' }).Count){throw 'Unexpected native library or signing file'}
        $entries=@($zip.Entries | Where-Object { $_.FullName -clike 'base/assets/*' -and $_.Name })
        if($inputs.Count -ne 19 -or $entries.Count -ne $inputs.Count){throw 'Unexpected number of files in the bundle'}
        foreach($path in $inputs){
            $s=$zip.GetEntry("base/assets/$path").Open()
            try{$hash=(Get-FileHash -Algorithm SHA256 -InputStream $s).Hash}finally{$s.Dispose()}
            if($hash -ne (Get-FileHash -Algorithm SHA256 -LiteralPath "$out/assets/$path").Hash){throw "Wrong asset $path"}
        }
    } finally { $zip.Dispose() }
    $fileName='MyHappySucculentGarden-1.1.1-play.aab'
    $publish="$out/$fileName"
    Copy-Item -LiteralPath $aab -Destination $publish -Force
    $id=(Get-FileHash -LiteralPath $publish -Algorithm SHA256).Hash
    [IO.File]::WriteAllText("$checks/bundle.sha256","$id  $fileName")
    Write-Output "Verified Google Play bundle $publish, SHA256 $id"
} finally {
    $env:GARDEN_UPLOAD_PASSWORD=$null
    $env:GARDEN_UPLOAD_STORE=$null
    $env:GARDEN_PLAY_BUNDLE=$null
    $env:JAVA_HOME=$oldJava
    $env:JAVA_TOOL_OPTIONS=$oldOptions
    Pop-Location
}
