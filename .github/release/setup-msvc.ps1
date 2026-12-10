# Initialize the runner's official VS 2022 or 2026 developer shell for x64.
# Qt's msvc2022 build uses the binary-compatible MSVC v14 ABI.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
if (!(Test-Path -LiteralPath $vswhere -PathType Leaf)) { throw 'Microsoft vswhere.exe is unavailable' }
$vsArgs = @('-latest','-products','*','-version','[17.0,19.0)','-requires',
            'Microsoft.VisualStudio.Component.VC.Tools.x86.x64','-format','json','-utf8')
$vsJson = & $vswhere @vsArgs
if ($LASTEXITCODE -ne 0) { throw "vswhere failed (exit $LASTEXITCODE)" }
$selected = @(($vsJson -join [Environment]::NewLine) | ConvertFrom-Json)
if ($selected.Count -ne 1 -or !$selected[0].installationPath -or !$selected[0].installationVersion) {
    throw 'Visual Studio 2022 or 2026 with the x64 C++ tools is required'
}
$vs = $selected[0]
$installation = (Get-Item -LiteralPath $vs.installationPath).FullName.TrimEnd([char[]]'\/')
$launch = Join-Path $installation 'Common7/Tools/Launch-VsDevShell.ps1'
if (!(Test-Path -LiteralPath $launch -PathType Leaf)) { throw 'The VS developer shell is missing' }
$initialPaths = @($env:Path.Split(';', [StringSplitOptions]::RemoveEmptyEntries))
& $launch -Arch amd64 -HostArch amd64 -SkipAutomaticLocation
$cl = (Get-Command cl.exe -CommandType Application).Source
if (!$env:VCToolsInstallDir -or !$env:VCToolsVersion -or
    !$cl.StartsWith($installation + '\', [StringComparison]::OrdinalIgnoreCase)) {
    throw "The selected cl.exe is not from the selected Visual Studio installation: $cl"
}
$expectedCl = (Get-Item -LiteralPath (Join-Path $env:VCToolsInstallDir 'bin/Hostx64/x64/cl.exe')).FullName
if (![string]::Equals($cl, $expectedCl, [StringComparison]::OrdinalIgnoreCase)) {
    throw "The selected compiler is not the installed x64-hosted x64 compiler: $cl"
}
$compiler = (Get-Item -LiteralPath $cl).VersionInfo
if ($compiler.FileMajorPart -ne 19 -or $compiler.FileMinorPart -lt 30) {
    throw "The selected compiler is not a supported MSVC v14 compiler: $($compiler.FileVersion)"
}
if (!$env:INCLUDE -or !$env:LIB -or !$env:WindowsSdkDir -or !$env:WindowsSDKVersion) {
    throw 'VS developer shell did not initialize C++/Windows SDK paths'
}
$sdkVersion = $env:WindowsSDKVersion.TrimEnd([char[]]'\/')
$sdkHeader = Join-Path $env:WindowsSdkDir "Include/$sdkVersion/um/Windows.h"
$sdkLib = Join-Path $env:WindowsSdkDir "Lib/$sdkVersion/um/x64/kernel32.lib"
if (!(Test-Path -LiteralPath $sdkHeader -PathType Leaf) -or !(Test-Path -LiteralPath $sdkLib -PathType Leaf)) {
    throw "The selected Windows SDK $sdkVersion is missing x64 development files"
}
$envNames = @(
    'INCLUDE','LIB','LIBPATH','DevEnvDir','VCIDEInstallDir','VCINSTALLDIR','VCToolsInstallDir','VCToolsVersion',
    'VSINSTALLDIR','VisualStudioVersion','WindowsLibPath','WindowsSdkBinPath','WindowsSdkDir','WindowsSDKLibVersion',
    'WindowsSDKVersion','WindowsSdkVerBinPath','UniversalCRTSdkDir','UCRTVersion','ExtensionSdkDir',
    'FrameworkDir','FrameworkVersion','FrameworkDir64','FrameworkVersion64','VSCMD_ARG_TGT_ARCH','VSCMD_ARG_HOST_ARCH'
)
foreach ($key in $envNames) {
    $val = [Environment]::GetEnvironmentVariable($key)
    if ($val) {
        if ($val -match '[\r\n]') { throw "Unexpected newline in VS setting $key" }
        Add-Content -LiteralPath $env:GITHUB_ENV -Value "$key=$val" -Encoding utf8
    }
}
$added = @($env:Path.Split(';', [StringSplitOptions]::RemoveEmptyEntries) | Where-Object { $_ -notin $initialPaths })
[array]::Reverse($added)
foreach ($path in $added) {
    Add-Content -LiteralPath $env:GITHUB_PATH -Value $path -Encoding utf8
}
Write-Output "$($vs.displayName) $($vs.installationVersion): MSVC $($compiler.FileVersion), tools $env:VCToolsVersion; x64 host/target; Windows SDK $sdkVersion"
Write-Output "Compiler: $cl"
