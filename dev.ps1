param(
  [int]$Port = 1001
)

$ErrorActionPreference = 'Stop'
$envFile = Join-Path $PSScriptRoot '.env.local'
$required = @('DATABASE_URL', 'SESSION_SECRET', 'GOOGLE_CLIENT_ID')

if (-not (Test-Path -LiteralPath $envFile)) {
  throw 'File .env.local tidak ditemukan di folder proyek.'
}

foreach ($line in Get-Content -LiteralPath $envFile) {
  if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$' -and $required -contains $matches[1]) {
    $key = $matches[1]
    $value = $matches[2].Trim()
    if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
      $value = $value.Substring(1, $value.Length - 2)
    }
    [Environment]::SetEnvironmentVariable($key, $value, 'Process')
  }
}

foreach ($key in $required) {
  if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($key, 'Process'))) {
    throw "Variabel $key tidak ada atau kosong di .env.local."
  }
}

if ($env:SESSION_SECRET.Length -lt 32) {
  throw 'SESSION_SECRET harus berisi minimal 32 karakter.'
}

Write-Output 'Environment lokal dimuat tanpa menampilkan nilainya.'
& npx vercel dev --listen $Port
exit $LASTEXITCODE
