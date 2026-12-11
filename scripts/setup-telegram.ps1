param([string]$SecretsFile = '.env.telegram.local', [Parameter(Mandatory=$true)][string]$ProjectRef, [switch]$StatusOnly)
$ErrorActionPreference = 'Stop'
if ($ProjectRef -notmatch '^[a-z0-9]{20}$') { throw 'Invalid Supabase project reference.' }
$cfg = @{}
Get-Content -LiteralPath $SecretsFile | ForEach-Object {
  if ($_ -match '^\s*([A-Z_][A-Z0-9_]*)=(.*)$') { $cfg[$Matches[1]] = $Matches[2].Trim().Trim('"').Trim("'") }
}
$token = $cfg['TELEGRAM_BOT_TOKEN']
$secret = $cfg['TELEGRAM_WEBHOOK_SECRET']
if ($token -notmatch '^\d+:[A-Za-z0-9_-]+$' -or $secret -notmatch '^[A-Za-z0-9_-]{32,256}$') { throw 'Missing or invalid bot/webhook secret.' }
$apiMode = if ($cfg['TELEGRAM_TEST_ENV'] -eq 'true') { 'test/' } else { '' }
$app = [uri]$cfg['FILELAB_APP_URL']
if ($app.Scheme -ne 'https') { throw 'HTTPS URL required.' }
function Call-Bot([string]$Method, [hashtable]$Body) {
  try {
    $res = Invoke-RestMethod -Method Post -Uri "https://api.telegram.org/bot$token/$apiMode$Method" -ContentType 'application/json; charset=utf-8' -Body ($Body | ConvertTo-Json -Depth 10 -Compress)
    if (-not $res.ok) { throw 'Bot API returned an error.' }
    return $res.result
  } catch { throw "Telegram API method $Method failed. Check bot configuration without sharing the token." }
}
$me = Call-Bot 'getMe' @{}
if ($me.username -ne $cfg['TELEGRAM_BOT_USERNAME'].TrimStart('@')) { throw 'Token does not belong to TELEGRAM_BOT_USERNAME.' }
if ($apiMode -eq '' -and [string]$me.id -ne $cfg['TELEGRAM_CLIENT_ID']) { Write-Warning 'Check OIDC Client ID: it differs from the bot ID. Webhook configuration is independent.' }
Write-Host "Bot: @$($me.username) | Project: $ProjectRef | App: $app"
function Show-Webhook {
  $info = Call-Bot 'getWebhookInfo' @{}
  Write-Host "Webhook: $($info.url) | Pending updates: $($info.pending_update_count)"
  if ($info.last_error_message) { Write-Host "Last Telegram delivery error: $($info.last_error_message)" }
  if (-not $info.url) { Write-Warning 'No webhook registered.' }
  elseif ($info.url -ne "https://$ProjectRef.supabase.co/functions/v1/telegram-webhook") { Write-Warning 'Webhook points to another URL.' }
}
if ($StatusOnly) { Show-Webhook; exit 0 }
if ((Read-Host 'Replace the webhook and menu for this bot? Type YES') -ne 'YES') { exit 0 }
$webhook = "https://$ProjectRef.supabase.co/functions/v1/telegram-webhook"
Call-Bot 'setWebhook' @{url=$webhook;secret_token=$secret;allowed_updates=@('message','pre_checkout_query');drop_pending_updates=$false;max_connections=10} | Out-Null
Call-Bot 'setChatMenuButton' @{menu_button=@{type='web_app';text='FileLab';web_app=@{url=$app.GetLeftPart([System.UriPartial]::Authority)}}} | Out-Null
Call-Bot 'setMyCommands' @{commands=@(@{command='start';description='Open FileLab'},@{command='pro';description='FileLab Pro'},@{command='profile';description='Account and subscription'},@{command='help';description='Help'},@{command='terms';description='Terms of use'},@{command='privacy';description='Privacy policy'},@{command='support';description='Support'},@{command='paysupport';description='Payment support'},@{command='id';description='My Telegram ID'})} | Out-Null
Show-Webhook
Write-Host 'Configured. Open the bot and send /start, then /id.'
