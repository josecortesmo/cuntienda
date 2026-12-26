@echo off
REM Lanzador de un solo clic para el analisis de SonarQube.
REM Uso: sonar.cmd            (todas las apps)
REM      sonar.cmd web         (una app: api, web, mobile, desktop)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0sonar.ps1" %*

if "%~1"=="" pause
