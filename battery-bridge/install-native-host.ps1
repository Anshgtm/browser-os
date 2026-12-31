param(
  [string[]] $ChromiumExtensionId = @('ndbkegkoljihchcgeabkjcggjpcoefga'),
  [switch] $IncludeFirefox
)

$ErrorActionPreference = 'Stop'
$HostName = 'com.strata.battery'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$HostScript = Join-Path $Root 'native\strata-battery-host.py'
$Python = (Get-Command python -ErrorAction Stop).Source
$HostManifest = Join-Path $Root 'native\com.strata.battery.json'
$HostLauncher = Join-Path $Root 'native\strata-battery-host.cmd'

# Chromium launches only the executable in `path`; it does not pass a custom
# manifest `args` array to it. The launcher supplies the Python script path.
$LauncherContents = "@echo off`r`n`"$Python`" -u `"$HostScript`"`r`n"
[System.IO.File]::WriteAllText($HostLauncher, $LauncherContents, [System.Text.Encoding]::Default)

$NativeManifest = @{
  name = $HostName
  description = 'Strata live battery status bridge'
  path = $HostLauncher
  type = 'stdio'
  allowed_origins = @($ChromiumExtensionId | ForEach-Object { "chrome-extension://$_/" })
} | ConvertTo-Json -Depth 4
[System.IO.File]::WriteAllText($HostManifest, $NativeManifest, [System.Text.UTF8Encoding]::new($false))

$ChromiumRegistryPaths = @(
  'HKCU:\Software\Google\Chrome\NativeMessagingHosts',
  'HKCU:\Software\BraveSoftware\Brave-Browser\NativeMessagingHosts',
  'HKCU:\Software\Microsoft\Edge\NativeMessagingHosts'
)
foreach ($Parent in $ChromiumRegistryPaths) {
  $Key = Join-Path $Parent $HostName
  New-Item -Path $Key -Force | Out-Null
  Set-Item -Path $Key -Value $HostManifest
}

if ($IncludeFirefox) {
  $FirefoxManifest = Join-Path $Root 'native\com.strata.battery.firefox.json'
  $FirefoxJson = @{
    name = $HostName
    description = 'Strata live battery status bridge'
    path = $HostLauncher
    type = 'stdio'
    allowed_extensions = @('strata-battery-bridge@strata.local')
  } | ConvertTo-Json -Depth 4
  [System.IO.File]::WriteAllText($FirefoxManifest, $FirefoxJson, [System.Text.UTF8Encoding]::new($false))
  $FirefoxKey = "HKCU:\Software\Mozilla\NativeMessagingHosts\$HostName"
  New-Item -Path $FirefoxKey -Force | Out-Null
  Set-Item -Path $FirefoxKey -Value $FirefoxManifest
}

Write-Host 'Registered the Windows native host for Chrome, Brave, and Edge.'
if ($IncludeFirefox) { Write-Host 'Registered Firefox too.' }
Write-Host 'Restart each browser after loading the extension.'
