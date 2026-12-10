@echo off
REM ============================================================
REM  Multigym Staff - Play Store bundle (.aab) on this PC
REM  Double-click. The file to upload lands in .\builds\
REM
REM  Each run uses the next version code (Play refuses a number it
REM  has seen before). The last one used is kept in
REM  android-version-code.txt - if you upload a build made somewhere
REM  else (e.g. EAS), put its version code in that file.
REM
REM  Needs your Play upload key (signing with the debug key is
REM  rejected by Play): keystore.properties next to this file:
REM      storeFile=multigym-upload.keystore
REM      storePassword=...
REM      keyAlias=...
REM      keyPassword=...
REM  Keep the key file and passwords backed up - never commit them.
REM ============================================================
setlocal EnableExtensions
cd /d "%~dp0"

REM If the app was built with EAS, its upload key lives in your Expo account.
REM Download it once with
REM   npx eas-cli@latest credentials -p android
REM   -> production -> credentials.json -> Download credentials from EAS to credentials.json
REM and this script makes keystore.properties from it.
if not exist "keystore.properties" if exist "credentials.json" (
    node "%~dp0scripts\eas-credentials-to-keystore.js" || goto :fail
)

if not exist "keystore.properties" (
    echo.
    echo [ERROR] No upload key - Play Console rejects bundles signed with the debug key.
    echo         If the app was built with EAS, download its key once, in this folder:
    echo           npx eas-cli@latest credentials -p android
    echo           -^> production -^> credentials.json -^> Download credentials from EAS to credentials.json
    echo         then run build-aab.bat again.
    goto :fail
)
set "KS_FILE="
for /f "usebackq eol=# tokens=1,* delims==" %%A in ("keystore.properties") do (
    if /i "%%A"=="storeFile" set "KS_FILE=%%B"
)
if "%KS_FILE%"=="" (echo [ERROR] storeFile is missing in keystore.properties & goto :fail)
set "KS_FILE=%KS_FILE:/=\%"
if not exist "%KS_FILE%" (echo [ERROR] Key file "%KS_FILE%" from keystore.properties not found in %CD% & goto :fail)

set "LAST_VC=0"
if exist "android-version-code.txt" set /p LAST_VC=<"android-version-code.txt"
set /a RF_VERSION_CODE=LAST_VC+1
if %RF_VERSION_CODE% LEQ 1 (echo [ERROR] android-version-code.txt does not hold a number. & goto :fail)
echo.
echo  Building the Play bundle with version code %RF_VERSION_CODE%  ^(last: %LAST_VC%^)

set "RF_NO_PAUSE=1"
call "%~dp0build-android.bat" aab || goto :fail

> "android-version-code.txt" echo %RF_VERSION_CODE%
copy /y "builds\Multigym-Staff.aab" "builds\Multigym-Staff-%RF_VERSION_CODE%.aab" >nul
echo.
echo ============================================================
echo  UPLOAD THIS TO PLAY CONSOLE:
echo  %CD%\builds\Multigym-Staff-%RF_VERSION_CODE%.aab
echo  version code %RF_VERSION_CODE% - saved in android-version-code.txt
echo ============================================================
pause
exit /b 0

:fail
echo.
echo ************ AAB NOT BUILT - see above ************
pause
exit /b 1
