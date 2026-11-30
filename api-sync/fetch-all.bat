@echo off
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File fetch.ps1 -All -Images 6000
