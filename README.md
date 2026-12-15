```powershell
git clone https://github.com/MagicSoull/salon_web.git
Set-Location salon_web
npm ci
createdb -U postgres salon
$dbPassword = Read-Host 'Пароль PostgreSQL для postgres'
$encodedPassword = [Uri]::EscapeDataString($dbPassword)
$payloadSecret = [Guid]::NewGuid().ToString('N') + [Guid]::NewGuid().ToString('N')
@(
  "PAYLOAD_SECRET=$payloadSecret"
  "DATABASE_URL=postgresql://postgres:${encodedPassword}@127.0.0.1:5432/salon"
  'NEXT_PUBLIC_2GIS_MAP_KEY='
) | Set-Content -Encoding utf8 .env.local
Remove-Variable dbPassword, encodedPassword, payloadSecret
npm run dev
```
