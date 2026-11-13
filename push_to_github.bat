@echo off
setlocal
chcp 65001 >nul
title Push Physics 10-4 to GitHub

echo ======================================================================
echo    Pushing Physics 10-4 to GitHub (cikoliass/scherbina)
echo ======================================================================
echo.

echo 1. Checking git status...
git status -s

echo.
echo 2. Pushing main branch to origin...
git push -u origin main

if errorlevel 1 (
    echo.
    echo [ERROR] Push failed!
    echo Possible reasons:
    echo  1. The repository 'scherbina' has not been created yet on GitHub:
    echo     Go to https://github.com/new and create repository 'scherbina' (Public).
    echo  2. If your repository has a different name, run:
    echo     git remote set-url origin https://github.com/cikoliass/YOUR-REPO-NAME.git
    echo.
) else (
    echo.
    echo ======================================================================
    echo [SUCCESS] Code successfully pushed to GitHub!
    echo.
    echo To enable GitHub Pages (to open via link from phone and PC):
    echo  1. Open: https://github.com/cikoliass/scherbina/settings/pages
    echo  2. Under "Build and deployment" - "Source", select:
    echo     "Deploy from a branch" -> Branch: "main" -> Folder: "/docs" -> Save
    echo.
    echo Your site will be available at:
    echo https://cikoliass.github.io/scherbina/
    echo ======================================================================
)

pause
