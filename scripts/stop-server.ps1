$ports = @(4567, 3456, 3001)

foreach ($port in $ports) {
  $connections = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
  foreach ($conn in $connections) {
    $processId = $conn.OwningProcess
    $proc = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if ($proc -and $proc.ProcessName -eq 'node') {
      Write-Host "停止占用端口 $port 的 node 进程 (PID: $processId)"
      Stop-Process -Id $processId -Force
    }
  }
}

Write-Host "完成"
