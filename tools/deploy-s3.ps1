# Upload the site to a private S3 bucket and refresh CloudFront.
# Usage: ./tools/deploy-s3.ps1 -Bucket my-bucket -DistributionId E123ABC [-Profile myprofile]
param(
  [Parameter(Mandatory)][string]$Bucket,
  [string]$DistributionId,
  [string]$Profile
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$root = Split-Path $PSScriptRoot -Parent
$p = @(); if ($Profile) { $p = @('--profile', $Profile) }
$skip = @('--exclude', 'local/*', '--exclude', 'api/*', '--exclude', '.git/*', '--exclude', 'tools/*', '--exclude', 'README.md', '--exclude', 'vercel.json', '--exclude', '.gitignore')

# Static assets: cache one day at the edge and in browsers.
aws s3 sync $root "s3://$Bucket" --delete @skip --exclude 'index.html' --exclude 'data/*' --cache-control 'public,max-age=86400' @p
# Lesson data and the page shell change often: always revalidate.
aws s3 sync (Join-Path $root 'data') "s3://$Bucket/data" --delete --cache-control 'no-cache' @p
aws s3 cp (Join-Path $root 'index.html') "s3://$Bucket/index.html" --cache-control 'no-cache' --content-type 'text/html; charset=utf-8' @p

if ($DistributionId) {
  aws cloudfront create-invalidation --distribution-id $DistributionId --paths '/*' @p | Out-Null
  Write-Host "Invalidation sent to $DistributionId"
}
Write-Host "Deployed to s3://$Bucket"
