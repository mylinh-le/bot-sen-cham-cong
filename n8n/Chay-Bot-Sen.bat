@echo off
REM ===== Chay bot Sen: ngrok + n8n =====
REM Sua TEN-MIEN-NGROK-CUA-BAN.ngrok-free.dev (2 cho ben duoi) thanh ten mien tinh ngrok cua ban.
chcp 65001 >nul
set GENERIC_TIMEZONE=Asia/Ho_Chi_Minh
set TZ=Asia/Ho_Chi_Minh
set WEBHOOK_URL=https://TEN-MIEN-NGROK-CUA-BAN.ngrok-free.dev/
set N8N_PROXY_HOPS=1
set N8N_RUNNERS_ENABLED=true

set NGROK=ngrok
if exist C:\ngrok\ngrok.exe set NGROK=C:\ngrok\ngrok.exe
start "ngrok - Bot Sen" %NGROK% http --url=TEN-MIEN-NGROK-CUA-BAN.ngrok-free.dev 5678
timeout /t 3 >nul
title n8n - Bot Sen (dung tat cua so nay)
n8n start
pause
