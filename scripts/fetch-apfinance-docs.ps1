# APPSC Smart AP Finance Downloader (apfinance.gov.in)
# Automatically inspects apfinance.gov.in/budget.html, budget-speech.html, and frbmreport.html,
# decides which PDFs match APPSC Economy / Welfare syllabi, SKIPS granular department salary/grant
# volumes (Volume-III-1..17, circulars, Telugu duplicates), and downloads only high-yield docs.
#
# Usage:
#   .\fetch-apfinance-docs.ps1
#   .\fetch-apfinance-docs.ps1 -OutDir "C:\Users\mahes\OneDrive\Desktop\APPSC\Drive_Upload_Pack\04_Economy_Surveys"

param(
  [string]$OutDir = "C:\Users\mahes\OneDrive\Desktop\APPSC\Drive_Upload_Pack\04_Economy_Surveys",
  [string]$BudgetYearTag = "26-27"
)

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

function Test-ApFinancePdfRelevance {
  param([string]$Href, [string]$Label = "")
  $h = $Href.ToLowerInvariant()
  # Exclude granular department-wise demand volumes (Vol III), pay scales, circulars, Telugu copies
  if ($h -match 'volume-iii|volume-viii|suppl|pay_scales|go%27s|go ms|smart_metering|incometax|tel\.pdf|speechtelugu|meetings\.schedule') {
    return @{ Keep = $false; Reason = "Low-yield granular DDO demand / circular / Telugu duplicate" }
  }
  if ($h -match 'volume-vi\.pdf') { return @{ Keep = $true; Reason = "AP Budget in Brief (GSDP, Fiscal Indicators, Sectoral Spend)" } }
  if ($h -match 'volume-i-1\.pdf') { return @{ Keep = $true; Reason = "Annual Financial Statement & Explanatory Memorandum" } }
  if ($h -match 'volume-vii-1\.pdf') { return @{ Keep = $true; Reason = "Outcome Budget (Scheme Deliverables)" } }
  if ($h -match 'volume-vii-2\.pdf') { return @{ Keep = $true; Reason = "Scheduled Tribes Sub-Plan Component (ASWO/Group-II)" } }
  if ($h -match 'volume-vii-3\.pdf') { return @{ Keep = $true; Reason = "Scheduled Castes Sub-Plan Component (ASWO/Group-II)" } }
  if ($h -match 'backward-classes|gender-budget|child-budget') { return @{ Keep = $true; Reason = "Social Welfare Sector Budget Allocation" } }
  if ($h -match 'speechenglish\.pdf') { return @{ Keep = $true; Reason = "Finance Minister Budget Speech (English)" } }
  if ($h -match 'frbm_be_.*book.*\.pdf|frbm_2025-26_book\.pdf|frbm_fiscal_policy') {
    return @{ Keep = $true; Reason = "FRBM Macro-Fiscal Policy & Debt-to-GSDP Indicators" }
  }
  return @{ Keep = $false; Reason = "Other historical or non-core file" }
}

$urlsToScan = @(
  "https://apfinance.gov.in/budget.html",
  "https://apfinance.gov.in/budget-speech.html",
  "https://apfinance.gov.in/frbmreport.html"
)

$candidates = New-Object System.Collections.Generic.List[object]
foreach ($pageUrl in $urlsToScan) {
  Write-Host "Scanning $pageUrl ..." -ForegroundColor Cyan
  $resp = Invoke-WebRequest -Uri $pageUrl -UseBasicParsing -TimeoutSec 25
  $links = $resp.Links | Where-Object { $_.href -match '\.pdf$' } | Select-Object -ExpandProperty href -Unique
  foreach ($href in $links) {
    if ($pageUrl -match 'budget' -and $href -match '20\d{2}-\d{2}|Bud@et' -and $href -notmatch [regex]::Escape($BudgetYearTag)) {
      continue
    }
    $decision = Test-ApFinancePdfRelevance -Href $href
    if ($decision.Keep) {
      $fullUrl = if ($href -match '^https?://') { $href } else { "https://apfinance.gov.in/$($href.TrimStart('/'))" }
      $candidates.Add([PSCustomObject]@{ Url = $fullUrl; Reason = $decision.Reason })
    }
  }
}

Write-Host "`nSelected $($candidates.Count) high-yield APPSC Economy/Welfare PDFs (latest Budget + FRBM):" -ForegroundColor Green
$candidates | Format-Table -AutoSize

foreach ($c in $candidates) {
  $leaf = [IO.Path]::GetFileName(($c.Url -split '\?')[0])
  $prefix = if ($c.Url -match 'frbm') { "AP_FRBM_" } else { "AP_Budget_${BudgetYearTag}_" }
  $dest = Join-Path $OutDir ($prefix + $leaf)
  if (Test-Path $dest) {
    Write-Host "[SKIP existing] $dest" -ForegroundColor DarkGray
    continue
  }
  Write-Host "[DOWNLOAD] $($c.Url) -> $dest" -ForegroundColor Yellow
  Invoke-WebRequest -Uri $c.Url -OutFile $dest -UseBasicParsing -TimeoutSec 40
}

Write-Host "`nDone! Upload $OutDir to Google Drive folder 04_Economy_Surveys and refresh Admin & Sync." -ForegroundColor Green
