@echo off
chcp 65001 >nul
title Ma Rennes - serveur local

rem Sert le dossier ma-rennes-proto s'il est a cote de ce fichier, sinon le dossier du fichier.
if exist "%~dp0\MiseAJour\maj-v0.19-MapBox\index.html" (
    cd /d "%~dp0ma-rennes-proto"
) else (
    cd /d "%~dp0"
)

echo Ma Rennes tourne sur http://localhost:8000
echo Ferme cette fenetre (ou Ctrl+C) pour arreter.
echo.

start "" http://localhost:8000/
python -m http.server 8000
pause
