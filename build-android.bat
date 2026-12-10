@echo off
REM ============================================================
REM  Multigym Staff - local Android build on this PC
REM  No Expo account / EAS needed.
REM
REM  Usage (double-click, or from a terminal in this folder):
REM     build-android.bat          -> APK (install on phones)
REM     build-android.bat aab      -> AAB (upload to Play Store)
REM
REM  Server address: read from .env.production (falls back to .env)
REM  and baked into the app. It must be https:// - Android release
REM  builds refuse plain http:// servers, so a build pointing at the
REM  local backend (http://192.168.x.x) could not log in.
REM  The finished file lands in .\builds\
REM
REM  Why it builds in a short folder (default F:\rfb\multigym-staff):
REM  the Android NDK's C++ build (ninja) fails on paths over 260
REM  characters, and this folder's long path (with spaces) makes them
REM  too long. A drive letter (subst) or a folder link does not help -
REM  Node and Gradle resolve them back to the long path. So the app is
REM  mirrored to a real short folder (only changed files are copied
REM  after the first run) and built there.
REM  Change the folder with:  set RF_BUILD_DIR=D:\rf\mgstaff
REM ============================================================
setlocal EnableExtensions
cd /d "%~dp0"
set "HOME_DIR=%CD%"

set "TYPE=apk"
if /i "%~1"=="aab" set "TYPE=aab"
if "%RF_BUILD_DIR%"=="" set "RF_BUILD_DIR=%~d0\rfb\multigym-staff"

if /i "%TYPE%"=="aab" if not exist "keystore.properties" (
    echo [ERROR] An AAB for Play needs your upload key in keystore.properties - Play rejects debug-signed bundles.
    echo         Use build-aab.bat ^(it explains the file^).
    goto :fail
)

echo.
echo === 1/6  Checking tools ===
where node >nul 2>nul || (echo [ERROR] Node.js not found. Install from https://nodejs.org & goto :fail)
where java >nul 2>nul || (echo [ERROR] Java JDK 17 not found. Install JDK 17 and set JAVA_HOME. & goto :fail)
where robocopy >nul 2>nul || (echo [ERROR] robocopy not found - it comes with Windows. & goto :fail)
if "%ANDROID_HOME%"=="" if not "%ANDROID_SDK_ROOT%"=="" set "ANDROID_HOME=%ANDROID_SDK_ROOT%"
if "%ANDROID_HOME%"=="" if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if "%ANDROID_HOME%"=="" (echo [ERROR] Android SDK not found. Install Android Studio, or set ANDROID_HOME. & goto :fail)
echo Android SDK: %ANDROID_HOME%
java -version

echo.
echo === 2/6  Loading server address ===
set "ENV_FILE=.env.production"
if not exist "%ENV_FILE%" set "ENV_FILE=.env"
if not exist "%ENV_FILE%" (echo [ERROR] No .env.production or .env file. Create .env.production with EXPO_PUBLIC_API_URL=https://... & goto :fail)
for /f "usebackq eol=# tokens=1,* delims==" %%A in ("%ENV_FILE%") do (
    if not "%%A"=="" set "%%A=%%B"
)
if "%EXPO_PUBLIC_API_URL%"=="" (echo [ERROR] EXPO_PUBLIC_API_URL is empty in %ENV_FILE% & goto :fail)
if /i not "%EXPO_PUBLIC_API_URL:~0,8%"=="https://" (
    echo [ERROR] EXPO_PUBLIC_API_URL in %ENV_FILE% is "%EXPO_PUBLIC_API_URL%".
    echo         A release build must use the live https:// server - Android blocks http://.
    echo         Put the live address in .env.production, e.g.
    echo           EXPO_PUBLIC_API_URL=https://multigymhr.com/api
    goto :fail
)
echo From    : %ENV_FILE%
echo API URL : %EXPO_PUBLIC_API_URL%
set "NODE_ENV=production"

echo.
echo === 3/6  Installing packages ===
if not exist "node_modules" (
    call npm install || goto :fail
)

echo.
echo === 4/6  Copying the app to the short build folder %RF_BUILD_DIR% ===
echo (first time copies everything, about 1 GB; later runs copy only changes)
if not exist "%RF_BUILD_DIR%" mkdir "%RF_BUILD_DIR%" || goto :fail
REM /MIR keeps the copy identical. Left out: this folder's own android /
REM builds / dist / .expo / .git (full paths - a bare name would also skip
REM every library's android and dist folders in node_modules), and native
REM .cxx caches that still point at the old long path.
robocopy "%HOME_DIR%" "%RF_BUILD_DIR%" /MIR /XD "%HOME_DIR%\android" "%HOME_DIR%\builds" "%HOME_DIR%\.expo" "%HOME_DIR%\.git" "%HOME_DIR%\dist" "%HOME_DIR%\web-build" "%HOME_DIR%\node_modules\.cache" .cxx /R:2 /W:2 /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 (echo [ERROR] Copying to %RF_BUILD_DIR% failed. & goto :fail)
cd /d "%RF_BUILD_DIR%"
echo Building in %CD%

echo.
echo === 5/6  Generating android folder (expo prebuild) ===
call npx expo prebuild --platform android --clean || goto :fail
cd /d "%RF_BUILD_DIR%"
REM tell Gradle where the SDK is
> "android\local.properties" echo sdk.dir=%ANDROID_HOME:\=\\%
REM Use a CMake 3.30+ (its ninja 1.12 handles paths over 260 characters -
REM some libraries' generated native files go past that even from a short
REM folder). Needs Windows long paths on (LongPathsEnabled=1).
set "CMAKE_DIR="
for /d %%C in ("%ANDROID_HOME%\cmake\3.3*" "%ANDROID_HOME%\cmake\4.*") do (
    if exist "%%C\bin\ninja.exe" set "CMAKE_DIR=%%C"
)
if defined CMAKE_DIR (
    >> "android\local.properties" echo cmake.dir=%CMAKE_DIR:\=\\%
    echo CMake: %CMAKE_DIR%
) else (
    echo [WARN] Only an old CMake is installed - long native paths may fail.
    echo        Android Studio ^> SDK Manager ^> SDK Tools ^> CMake ^> tick 3.31.x ^> Apply.
)

echo.
echo === 6/6  Building release %TYPE% (first build takes 10-20 min) ===
if not exist "%RF_BUILD_DIR%\android\gradlew.bat" (echo [ERROR] android\gradlew.bat not found - prebuild did not finish. & goto :fail)
pushd "%RF_BUILD_DIR%\android"
if /i "%TYPE%"=="aab" (
    call "%RF_BUILD_DIR%\android\gradlew.bat" bundleRelease || (popd & goto :fail)
) else (
    call "%RF_BUILD_DIR%\android\gradlew.bat" assembleRelease || (popd & goto :fail)
)
popd

cd /d "%HOME_DIR%"
if not exist "builds" mkdir "builds"
if /i "%TYPE%"=="aab" (
    set "SRC=%RF_BUILD_DIR%\android\app\build\outputs\bundle\release\app-release.aab"
    set "OUT=builds\Multigym-Staff.aab"
) else (
    set "SRC=%RF_BUILD_DIR%\android\app\build\outputs\apk\release\app-release.apk"
    set "OUT=builds\Multigym-Staff.apk"
)
copy /y "%SRC%" "%OUT%" >nul || (echo [ERROR] Built file not found at %SRC% & goto :fail)

echo.
echo ============================================================
echo  DONE:  %HOME_DIR%\%OUT%
echo ============================================================
if not "%RF_NO_PAUSE%"=="1" pause
exit /b 0

:fail
cd /d "%HOME_DIR%"
echo.
echo ************ BUILD FAILED - see the error above ************
if not "%RF_NO_PAUSE%"=="1" pause
exit /b 1
