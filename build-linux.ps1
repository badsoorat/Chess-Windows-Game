# Add Ruby to permanent user PATH if not already there
$userPath = [System.Environment]::GetEnvironmentVariable('PATH', 'User')
if ($userPath -notlike '*Ruby40-x64*') {
    [System.Environment]::SetEnvironmentVariable('PATH', 'C:\Ruby40-x64\bin;' + $userPath, 'User')
    Write-Host "Ruby added to user PATH"
}

# Also set for current process (Ruby + ar/tar from msys64 ucrt64 + Git usr/bin)
$env:PATH = 'C:\Ruby40-x64\bin;C:\Ruby40-x64\msys64\ucrt64\bin;C:\Windows\System32;' + $env:PATH
$env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'

# Verify fpm is visible to Node
Write-Host "fpm location: $(where.exe fpm 2>&1)"

Set-Location 'D:\Sprintfour\Sprintfour\Git\chess'
npm run build:linux
