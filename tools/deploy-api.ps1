# Deploy the study tutor backend: Lambda (response streaming) behind its own CloudFront
# distribution with origin access control. The API gets a distribution of its own, on the
# pay-as-you-go plan without a web ACL: the site distribution uses a flat-rate plan whose
# managed WAF rules block request bodies over 8 KB, and chat requests carry the history.
# Safe to run again: each step creates what is missing and updates the code.
# Usage: ./tools/deploy-api.ps1 [-Region ap-southeast-1] [-Profile name]
#
# Before the first run, store the two secrets yourself (they never go into this repo):
#   aws ssm put-parameter --region ap-southeast-1 --name /sapc03/anthropic-key --type SecureString --value "<your Claude API key>"
#   aws ssm put-parameter --region ap-southeast-1 --name /sapc03/passcode --type SecureString --value "<a long passcode you will type on the site>"
param(
  [string]$Region = 'ap-southeast-1',
  [string]$Profile,
  [int]$CapUsd = 50
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$src = Join-Path $root 'api/chat'
$fn = 'sapc03-chat'; $role = 'sapc03-chat-role'; $table = 'sapc03-chat'; $oacName = 'sapc03-chat-lambda'
$tmp = Join-Path ([IO.Path]::GetTempPath()) "sapc03-api-$PID"; New-Item -ItemType Directory -Force $tmp | Out-Null
$p = @(); if ($Profile) { $p = @('--profile', $Profile) }
$r = @('--region', $Region) + $p

function Invoke-Aws { $out = & aws @args 2>&1; if ($LASTEXITCODE) { throw "aws $($args[0..1] -join ' ') failed: $out" }; $out }
function Invoke-AwsTry { $out = & aws @args 2>$null; if ($LASTEXITCODE) { $null } else { $out } }
function Json($obj, $name) { $f = Join-Path $tmp $name; $obj | ConvertTo-Json -Depth 30 | Set-Content -Encoding utf8NoBOM $f; "file://$f" }

$acct = Invoke-Aws sts get-caller-identity --query Account --output text @p

# 1. Secrets must exist
foreach ($n in '/sapc03/anthropic-key', '/sapc03/passcode') {
  if (-not (Invoke-AwsTry ssm get-parameter --name $n --query Parameter.Name --output text @r)) {
    throw "SSM parameter $n is missing. Create it first (see the comment at the top of this script)."
  }
}

# 2. Spend table (provisioned 1/1 stays inside the DynamoDB always-free tier)
if (-not (Invoke-AwsTry dynamodb describe-table --table-name $table --query Table.TableName --output text @r)) {
  Invoke-Aws dynamodb create-table --table-name $table --attribute-definitions 'AttributeName=pk,AttributeType=S' --key-schema 'AttributeName=pk,KeyType=HASH' --provisioned-throughput 'ReadCapacityUnits=1,WriteCapacityUnits=1' @r | Out-Null
  Invoke-Aws dynamodb wait table-exists --table-name $table @r
  Write-Host "Created table $table"
}

# 3. Execution role: logs, the two parameters, the table
$roleArn = Invoke-AwsTry iam get-role --role-name $role --query Role.Arn --output text @p
if (-not $roleArn) {
  $trust = @{ Version = '2012-10-17'; Statement = @(@{ Effect = 'Allow'; Principal = @{ Service = 'lambda.amazonaws.com' }; Action = 'sts:AssumeRole' }) }
  $roleArn = Invoke-Aws iam create-role --role-name $role --assume-role-policy-document (Json $trust 'trust.json') --query Role.Arn --output text @p
  Invoke-Aws iam attach-role-policy --role-name $role --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole @p | Out-Null
  Write-Host "Created role $role"; Start-Sleep 10
}
$pol = @{ Version = '2012-10-17'; Statement = @(
    @{ Effect = 'Allow'; Action = 'ssm:GetParameters'; Resource = @("arn:aws:ssm:${Region}:${acct}:parameter/sapc03/anthropic-key", "arn:aws:ssm:${Region}:${acct}:parameter/sapc03/passcode") },
    @{ Effect = 'Allow'; Action = 'kms:Decrypt'; Resource = '*'; Condition = @{ StringEquals = @{ 'kms:ViaService' = "ssm.$Region.amazonaws.com" } } },
    @{ Effect = 'Allow'; Action = @('dynamodb:GetItem', 'dynamodb:UpdateItem'); Resource = "arn:aws:dynamodb:${Region}:${acct}:table/$table" }
  )
}
Invoke-Aws iam put-role-policy --role-name $role --policy-name app --policy-document (Json $pol 'policy.json') @p | Out-Null

# 4. Package
Push-Location $src
try { npm install --omit=dev --no-audit --no-fund --silent | Out-Null } finally { Pop-Location }
$zip = Join-Path $tmp 'fn.zip'
Compress-Archive -Path (Join-Path $src 'index.mjs'), (Join-Path $src 'prompt.mjs'), (Join-Path $src 'package.json'), (Join-Path $src 'node_modules') -DestinationPath $zip -Force

# 5. Function
$envJson = Json @{ Variables = @{ CAP_USD = "$CapUsd"; TABLE = $table } } 'env.json'
if (Invoke-AwsTry lambda get-function --function-name $fn --query Configuration.FunctionName --output text @r) {
  Invoke-Aws lambda update-function-code --function-name $fn --zip-file "fileb://$zip" @r | Out-Null
  Invoke-Aws lambda wait function-updated-v2 --function-name $fn @r
  Invoke-Aws lambda update-function-configuration --function-name $fn --runtime nodejs22.x --timeout 300 --memory-size 256 --environment $envJson @r | Out-Null
  Write-Host "Updated function $fn"
} else {
  Invoke-Aws lambda create-function --function-name $fn --runtime nodejs22.x --handler index.handler --role $roleArn --zip-file "fileb://$zip" --timeout 300 --memory-size 256 --environment $envJson --architectures arm64 @r | Out-Null
  Write-Host "Created function $fn"
}
Invoke-Aws lambda wait function-updated-v2 --function-name $fn @r
# Cap parallel runs so a leaked passcode cannot burn the budget quickly (skipped if the account has too little unreserved concurrency).
if (-not (Invoke-AwsTry lambda put-function-concurrency --function-name $fn --reserved-concurrent-executions 2 @r)) { Write-Warning 'Could not reserve concurrency; continuing.' }
Invoke-AwsTry logs create-log-group --log-group-name "/aws/lambda/$fn" @r | Out-Null
Invoke-AwsTry logs put-retention-policy --log-group-name "/aws/lambda/$fn" --retention-in-days 14 @r | Out-Null


# 6. Function URL: IAM auth (only CloudFront can call it), streaming responses
$url = Invoke-AwsTry lambda get-function-url-config --function-name $fn --query FunctionUrl --output text @r
if ($url) { Invoke-Aws lambda update-function-url-config --function-name $fn --auth-type AWS_IAM --invoke-mode RESPONSE_STREAM @r | Out-Null }
else { $url = Invoke-Aws lambda create-function-url-config --function-name $fn --auth-type AWS_IAM --invoke-mode RESPONSE_STREAM --query FunctionUrl --output text @r }
# The function URL answers CORS preflight itself: the site calls the API on another domain.
$cors = Json @{ AllowOrigins = @('*'); AllowMethods = @('POST'); AllowHeaders = @('content-type', 'x-chat-key', 'x-amz-content-sha256'); MaxAge = 86400 } 'cors.json'
Invoke-Aws lambda update-function-url-config --function-name $fn --cors $cors @r | Out-Null
$host_ = ([Uri]$url).Host

# 7. Origin access control for Lambda
$oac = (Invoke-Aws cloudfront list-origin-access-controls --output json @p | ConvertFrom-Json).OriginAccessControlList.Items | Where-Object Name -eq $oacName
if (-not $oac) {
  $cfg = Json @{ Name = $oacName; Description = 'Study tutor Lambda URL'; SigningProtocol = 'sigv4'; SigningBehavior = 'always'; OriginAccessControlOriginType = 'lambda' } 'oac.json'
  $oacId = Invoke-Aws cloudfront create-origin-access-control --origin-access-control-config $cfg --query OriginAccessControl.Id --output text @p
  Write-Host "Created OAC $oacId"
} else { $oacId = $oac.Id }

# 8. The API's own distribution (found by its comment), every path goes to the function
$apiComment = 'sapc03-chat-api'
$dist = (Invoke-Aws cloudfront list-distributions --output json @p | ConvertFrom-Json).DistributionList.Items | Where-Object Comment -eq $apiComment | Select-Object -First 1
if (-not $dist) {
  $originId = 'sapc03-chat-lambda'
  $cfg = @{
    CallerReference = "$apiComment-$(Get-Date -Format yyyyMMddHHmmss)"; Comment = $apiComment; Enabled = $true
    PriceClass = 'PriceClass_200'; HttpVersion = 'http2and3'; IsIPV6Enabled = $true
    Origins = @{ Quantity = 1; Items = @(@{
          Id = $originId; DomainName = $host_; OriginPath = ''; OriginAccessControlId = $oacId
          CustomHeaders = @{ Quantity = 0 }; ConnectionAttempts = 3; ConnectionTimeout = 10
          CustomOriginConfig = @{ HTTPPort = 80; HTTPSPort = 443; OriginProtocolPolicy = 'https-only'; OriginSslProtocols = @{ Quantity = 1; Items = @('TLSv1.2') }; OriginReadTimeout = 60; OriginKeepaliveTimeout = 5 }
        }) }
    DefaultCacheBehavior = @{
      TargetOriginId = $originId; ViewerProtocolPolicy = 'https-only'; Compress = $false
      AllowedMethods = @{ Quantity = 7; Items = @('GET', 'HEAD', 'OPTIONS', 'PUT', 'POST', 'PATCH', 'DELETE'); CachedMethods = @{ Quantity = 2; Items = @('GET', 'HEAD') } }
      CachePolicyId = '4135ea2d-6df8-44a3-9df3-4b5a84be39ad'          # Managed-CachingDisabled
      OriginRequestPolicyId = 'b689b0a8-53d0-40ab-baf2-68738e2966ac'  # Managed-AllViewerExceptHostHeader
    }
  }
  $dist = (Invoke-Aws cloudfront create-distribution --distribution-config (Json $cfg 'dist.json') --output json @p | ConvertFrom-Json).Distribution
  Write-Host "Created distribution $($dist.Id); CloudFront needs a few minutes to deploy."
}
$distArn = "arn:aws:cloudfront::${acct}:distribution/$($dist.Id)"
foreach ($a in @(@('cf-api-url', 'lambda:InvokeFunctionUrl'), @('cf-api-invoke', 'lambda:InvokeFunction'))) {
  Invoke-AwsTry lambda add-permission --function-name $fn --statement-id $a[0] --action $a[1] --principal cloudfront.amazonaws.com --source-arn $distArn @r | Out-Null
}
Remove-Item -Recurse -Force $tmp
Write-Host "API ready at https://$($dist.DomainName)/api/chat"
