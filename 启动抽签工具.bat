@echo off
chcp 65001 >nul
cd /d "G:\邹熙\darw"

echo =========================================
echo    🎲 抽签工具 - 云端联机版
echo =========================================
echo.
echo 正在启动服务器...

:: 杀掉已有的 node 进程
taskkill /f /im node.exe >nul 2>&1

:: 启动后端服务器（后台运行）
start "DrawLots-Server" /MIN cmd /c "node backend\auth-demo\server.js"

:: 等待服务器就绪
timeout /t 3 /nobreak >nul

:: 启动 ngrok 隧道
start "DrawLots-Ngrok" /MIN cmd /c "ngrok http 5179 --log=stdout"

:: 等待 ngrok 就绪
timeout /t 4 /nobreak >nul

:: 获取公网链接
echo.
echo =========================================
echo    📡 正在获取公网链接...
echo =========================================
powershell -Command "try { $r = Invoke-RestMethod -Uri 'http://127.0.0.1:4040/api/tunnels' -TimeoutSec 5; $url = $r.tunnels[0].public_url; Write-Host ''; Write-Host '   🔗 公网链接：' $url; Write-Host ''; Write-Host '   把这个链接发给朋友就能一起玩了！'; Write-Host ''; Start-Process $url } catch { Write-Host '   链接生成中，请稍候...' }"

echo.
echo   按任意键退出（服务器会继续在后台运行）
echo =========================================
pause >nul
