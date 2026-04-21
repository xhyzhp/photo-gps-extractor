@echo off
cd /d "e:\AI学习\照片坐标提取"
echo 启动照片坐标提取服务器...
python -m http.server 8000
echo 服务器已启动，按 Ctrl+C 停止
pause