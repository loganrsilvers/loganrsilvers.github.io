@echo off
rem Double-click this after adding, renaming or removing photos.
rem It only writes the names of the folders and files here into photo-list.js.
setlocal DisableDelayedExpansion
cd /d "%~dp0"
chcp 65001 >nul

>photo-list.js echo /* Written by UPDATE-GALLERY.bat. Run that again instead of editing this. */
>>photo-list.js echo window.PHOTO_LIST = String.raw`
for /d %%F in (*) do (
  >>photo-list.js echo /%%F
  >>photo-list.js dir /b /a-d "%%F" 2>nul
)
>>photo-list.js echo `;

echo Done. Refresh the gallery page to see your photos.
echo.
pause
