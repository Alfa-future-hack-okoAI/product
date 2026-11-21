param(
    [ValidatePattern('^[a-z0-9][a-z0-9-]*$')][string] $Stack = 'oko-integrated',
    [ValidateRange(1,65535)][int] $WebPort = 8080,
    [ValidateRange(1,65535)][int] $GatewayPort = 8088,
    [string] $Workspace,
    [switch] $SkipBuild
)

$ErrorActionPreference = 'Stop'
$product = $PSScriptRoot
if (-not $Workspace) {
    $parent = Split-Path -Parent $product
    $Workspace = if (Test-Path (Join-Path $parent 'Account-Service')) { $parent } else { Split-Path -Parent $parent }
}

function Find-Repository([string] $Name, [string] $OuterName = $Name) {
    $outer = Join-Path $Workspace $OuterName
    foreach ($candidate in @($outer, (Join-Path $outer $Name))) {
        if (Test-Path -LiteralPath (Join-Path $candidate 'compose.yaml')) {
            return (Resolve-Path -LiteralPath $candidate).Path.Replace('\','/')
        }
    }
    throw "No Compose checkout for $Name in $Workspace."
}

$repositories = @{
    account = Find-Repository 'Account-Service'
    news = Find-Repository 'News-Collector-Service'
    bi = Find-Repository 'Business-Impact-Service'
    insight = Find-Repository 'Insight-Service'
    gateway = Find-Repository 'API-Gateway' 'Api-Gateway'
    product = $product.Replace('\','/')
}
$ml = Find-Repository 'ml' 'Ml'
foreach ($service in @('account', 'news', 'bi', 'insight', 'gateway')) {
    $file = Join-Path $repositories[$service] '.env'
    if (-not (Test-Path -LiteralPath $file)) {
        $example = Join-Path $repositories[$service] '.env.example'
        $content = Get-Content -LiteralPath $example -Raw
        if ($service -eq 'bi') {
            $key = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
            $content = $content -replace '(?m)^SERVICE_API_KEY=[^\r\n]*', "SERVICE_API_KEY=$key"
        }
        Set-Content -LiteralPath $file -Value $content -NoNewline -Encoding utf8
    }
}

$env:PRODUCT_STACK = $Stack
$env:PRODUCT_WEB_PORT = [string]$WebPort
$env:PRODUCT_GATEWAY_PORT = [string]$GatewayPort
$env:ACCOUNT_DIR = $repositories.account
$env:ML_DIR = $ml
$env:PRODUCT_GENERATED_DIR = (Join-Path $product ".local/$Stack/fixtures").Replace('\','/')
New-Item -ItemType Directory -Path (Join-Path $env:PRODUCT_GENERATED_DIR 'keycloak') -Force | Out-Null

function Get-ComposeArgs([string] $Service) {
    $root = $repositories[$Service]
    $arguments = @('-p', "$Stack-$Service", '--project-directory', $root, '-f', "$root/compose.yaml")
    if ($Service -ne 'product') { $arguments += @('-f', "$product/docker/$Service.yaml") }
    return $arguments
}

function Compose([string] $Service, [string[]] $Arguments) {
    $base = Get-ComposeArgs $Service
    docker compose @base @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Compose failed for $Service." }
}

# Use the exact broker URLs from the standalone Compose projects. The private
# Account and News networks both have a service named rabbitmq.
function Read-Broker([string] $Service) {
    $base = Get-ComposeArgs $Service
    $configuration = docker compose @base config --format json
    if ($LASTEXITCODE -ne 0) { throw "Cannot read $Service broker settings." }
    $parsed = $configuration | ConvertFrom-Json
    $url = [UriBuilder]$parsed.services.api.environment.RABBITMQ_URL
    $url.Host = "$Stack-$Service-rabbitmq-1"
    $url.Uri.AbsoluteUri
}

$env:PRODUCT_ACCOUNT_BROKER = Read-Broker 'account'
$env:PRODUCT_NEWS_BROKER = Read-Broker 'news'

if (-not $SkipBuild) {
    Compose account @('build', 'api', 'minio')
    Compose news @('build', 'api')
    Compose bi @('build', 'api')
    Compose insight @('build')
    Compose gateway @('build')
    Compose product @('build')
}

Compose account @('up', '-d', '--no-build', 'app-db', 'keycloak-db', 'minio', 'rabbitmq')
$accountArgs = Get-ComposeArgs 'account'
$accountStartup = Start-Job -ScriptBlock {
    param([string[]] $ComposeArgs)
    docker compose @ComposeArgs up -d --no-build 2>&1 | ForEach-Object { $_.ToString() }
    if ($LASTEXITCODE -ne 0) { throw 'Account failed. Check compose ps and logs.' }
} -ArgumentList (,$accountArgs)

try {
    Compose news @('up', '-d', '--no-build')
    Compose product @('create', '--no-build', 'ml')
    Compose bi @('up', '-d', '--no-build', '--wait', '--wait-timeout', '120')
    $biReadyBy = [DateTime]::UtcNow.AddSeconds(90)
    do {
        $logs = (docker logs "$Stack-bi-ml-results-worker-1" 2>&1) -join "`n"
        if ($logs -match 'Consumer ready; queue=business-impact.ai-preparations' -and
            $logs -match 'Consumer ready; queue=business-impact.ml-results') { break }
        if ([DateTime]::UtcNow -ge $biReadyBy) { throw 'BI did not subscribe to both brokers.' }
        Start-Sleep -Seconds 2
    } while ($true)
    Compose product @('start', 'ml')
    Compose insight @('up', '-d', '--no-build', '--wait', '--wait-timeout', '120')
    Compose gateway @('up', '-d', '--no-build')
    Receive-Job $accountStartup -Wait
    if ($accountStartup.State -ne 'Completed') { throw 'Account startup failed.' }

    $readyBy = [DateTime]::UtcNow.AddSeconds(120)
    do {
        try {
            Invoke-WebRequest "http://127.0.0.1:$GatewayPort/readyz" -TimeoutSec 8 | Out-Null
            break
        } catch {
            if ([DateTime]::UtcNow -ge $readyBy) { throw }
            Start-Sleep -Seconds 3
        }
    } while ($true)
    Compose product @('up', '-d', '--no-build', '--wait', '--wait-timeout', '60', 'web')
    Invoke-WebRequest "http://127.0.0.1:$WebPort/login" -TimeoutSec 10 | Out-Null
    "Product http://localhost:$WebPort/login"
    "Gateway http://localhost:$GatewayPort/docs"
    "Demo credentials $env:PRODUCT_GENERATED_DIR/users_credentials.csv"
} finally {
    Remove-Job $accountStartup -Force
}
