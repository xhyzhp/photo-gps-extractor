# 启动照片坐标提取服务器
Write-Host "启动照片坐标提取服务器..."
Set-Location "e:\AI学习\照片坐标提取"
Start-Process -FilePath "python" -ArgumentList "-m http.server 8000" -WindowStyle Minimized
Write-Host "服务器已启动在 http://localhost:8000"
Write-Host "按任意键退出..."
$null = $Host.UI.RawUI.ReadKey('NoEcho,IncludeKeyDown')