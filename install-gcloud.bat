@echo off
echo ================================================
echo GOOGLE CLOUD SDK - INSTALLATION GUIDE
echo ================================================
echo.

REM Check if gcloud is installed
where gcloud >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo [OK] Google Cloud SDK is already installed!
    echo.
    gcloud --version
    echo.
    echo Next step: Run 'gcloud auth login' to authenticate
    pause
    exit /b 0
)

echo [!] Google Cloud SDK is NOT installed
echo.
echo ================================================
echo INSTALLATION STEPS:
echo ================================================
echo.
echo 1. Download the installer from:
echo    https://dl.google.com/dl/cloudsdk/channels/rapid/GoogleCloudSDKInstaller.exe
echo.
echo 2. Run the downloaded file (GoogleCloudSDKInstaller.exe)
echo.
echo 3. Follow the installation wizard:
echo    - Click "Next" on welcome screen
echo    - Choose installation location (default is fine)
echo    - Check "Install bundled Python" (recommended)
echo    - Check "Run 'gcloud init'" after installation
echo    - Click "Install"
echo.
echo 4. After installation:
echo    - RESTART this terminal/command prompt
echo    - Run: gcloud auth login
echo    - Run: gcloud config set project kamal-test-322704
echo.
echo ================================================
echo AUTOMATIC DOWNLOAD
echo ================================================
echo.
echo Opening download page in your browser...
echo.

REM Open the download page in default browser
start https://dl.google.com/dl/cloudsdk/channels/rapid/GoogleCloudSDKInstaller.exe

echo.
echo After installation completes:
echo 1. Close and reopen this terminal
echo 2. Run: gcloud --version (to verify)
echo 3. Run: deploy-windows.bat (to deploy)
echo.
pause
