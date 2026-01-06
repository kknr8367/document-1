@echo off
REM GARUDA EXAMS - Windows Deployment Script for Cloud Run

echo =============================================
echo GARUDA EXAMS - Cloud Run Deployment
echo =============================================
echo.

set PROJECT_ID=kamal-test-322704
set REGION=us-central1
set SERVICE_NAME=pdf-platform-backend

echo Project: %PROJECT_ID%
echo Region: %REGION%
echo Service: %SERVICE_NAME%
echo.

REM Check if gcloud is installed
where gcloud >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: gcloud CLI is not installed!
    echo.
    echo Please install Google Cloud SDK from:
    echo https://cloud.google.com/sdk/docs/install
    echo.
    pause
    exit /b 1
)

REM Set project
echo Setting project...
gcloud config set project %PROJECT_ID%

REM Enable required APIs
echo Enabling required APIs...
gcloud services enable cloudbuild.googleapis.com run.googleapis.com artifactregistry.googleapis.com --project=%PROJECT_ID%

echo.
echo Starting deployment...
echo.

REM Navigate to backend
cd backend

REM Deploy to Cloud Run
echo Deploying to Cloud Run...
gcloud run deploy %SERVICE_NAME% ^
    --source . ^
    --platform managed ^
    --region %REGION% ^
    --allow-unauthenticated ^
    --memory 2Gi ^
    --cpu 2 ^
    --timeout 300 ^
    --max-instances 10 ^
    --min-instances 1 ^
    --concurrency 80 ^
    --port 8080 ^
    --set-env-vars "NODE_ENV=production,PORT=8080" ^
    --project=%PROJECT_ID%

REM Get service URL
for /f "tokens=*" %%i in ('gcloud run services describe %SERVICE_NAME% --platform managed --region %REGION% --project=%PROJECT_ID% --format="value(status.url)"') do set SERVICE_URL=%%i

echo.
echo =============================================
echo Deployment Successful!
echo =============================================
echo.
echo Backend URL: %SERVICE_URL%
echo API Endpoint: %SERVICE_URL%/api
echo.
echo Next Steps:
echo 1. Update mobile-app\src\services\api.js with: %SERVICE_URL%/api
echo 2. Update admin-ui\index.html with: %SERVICE_URL%/api
echo 3. Test: curl %SERVICE_URL%/api/modules
echo.
echo Important: Set secrets with:
echo gcloud run services update %SERVICE_NAME% --region %REGION% ^
echo   --set-secrets JWT_SECRET=jwt-secret:latest,SMS_API_KEY=sms-api-key:latest
echo.
pause
