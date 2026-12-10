# Initialize the runner's official VS 2022 developer shell for x64.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio/Installer/vswhere.exe'
if (!(Test-Path -LiteralPath $vswhere -PathType Leaf)) { throw 'Microsoft vswhere.exe is unavailable' }
$vsArgs = @('-latest','-products','*','-version','[17.0,18.0)','-requires',
            'Microsoft.VisualStudio.Component.VC.Tools.x86.x64','-property','installationPath')
$installation = & $vswhere @vsArgs
if ($LASTEXITCODE -ne 0 -or @($installation).Count -ne 1 -or [string]::IsNullOrWhiteSpace($installation)) {
    throw 'A single Visual Studio 2022 installation with the x64 C++ tools is required'
}
$launch = Join-Path $installation 'Common7/Tools/Launch-VsDevShell.ps1'
if (!(Test-Path -LiteralPath $launch -PathType Leaf)) { throw 'The VS developer shell is missing' }
$initialPaths = @($env:Path.Split(';', [StringSplitOptions]::RemoveEmptyEntries))
& $launch -Arch amd64 -HostArch amd64 -SkipAutomaticLocation
$cl = (Get-Command cl.exe -CommandType Application).Source
if (!$cl.StartsWith($installation.TrimEnd('\','/') + '\', [StringComparison]::OrdinalIgnoreCase)) {
    throw "The selected cl.exe is not from the selected VS 2022 installation: $cl"
}
if (!$env:INCLUDE -or !$env:LIB -or !$env:WindowsSdkDir -or !(Test-Path -LiteralPath $env:WindowsSdkDir -PathType Container)) {
    throw 'VS developer shell did not initialize C++/Windows SDK paths'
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
Write-Output "VS 2022 x64 toolchain: $cl; SDK $env:WindowsSDKVersion"
