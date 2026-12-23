param(
  [int]$Port = 1001
)

$ErrorActionPreference = 'Stop'
Write-Output "Menjalankan game di http://localhost:$Port"
Write-Output 'Permintaan /api lokal diteruskan ke backend production Vercel.'
& npm.cmd run dev -- --port $Port
exit $LASTEXITCODE
