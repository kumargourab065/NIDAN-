@echo off
cd /d "%~dp0"
docker compose up -d --build
echo NIDAN started:
echo   Frontend: http://localhost:5175
echo   Backend:  http://localhost:8005
echo   Swagger:  http://localhost:8005/docs
