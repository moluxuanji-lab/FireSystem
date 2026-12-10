param(
    [Parameter(Mandatory)][string] $Installer,
    [Parameter(Mandatory)][string] $Target
)
$ErrorActionPreference = 'Stop'
Remove-Item Env:QT_PLUGIN_PATH -ErrorAction SilentlyContinue
Remove-Item Env:QML2_IMPORT_PATH -ErrorAction SilentlyContinue
Remove-Item Env:QML_IMPORT_PATH -ErrorAction SilentlyContinue
$process = Start-Process -FilePath $Installer -Wait -PassThru -WindowStyle Hidden -ArgumentList @(
    '--root', ('"{0}"' -f $Target), '--accept-licenses', '--default-answer', '--confirm-command', 'install'
)
if ($process.ExitCode -ne 0) {
    throw "Qt Installer Framework installation failed with exit code $($process.ExitCode)"
}
