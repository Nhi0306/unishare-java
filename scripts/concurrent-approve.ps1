#requires -Version 7.0
<#
.SYNOPSIS
    Demo 3 admin duyet cung mot yeu cau tai lieu cung luc.

.DESCRIPTION
    Script tao mot yeu cau moi bang tai khoan sinh vien, sau do 3 admin
    goi API approve song song. Ket qua dung phai la:
      - 1 request nhan 200 (admin thang cuoc)
      - 2 request nhan 409 (admin den sau, kem ten/thoi diem nguoi da duyet)

.EXAMPLE
    pwsh -File scripts\concurrent-approve.ps1
#>
param(
    [string]$BaseUrl = 'http://localhost:8080',
    [string]$Password = 'password'
)

$ErrorActionPreference = 'Stop'

$admins = @(
    'admin@unishare.test',
    'admin2@unishare.test',
    'admin3@unishare.test'
)

function Get-Token {
    param([string]$Email)

    $payload = @{ email = $Email; password = $Password } | ConvertTo-Json
    $response = Invoke-RestMethod `
        -Uri "$BaseUrl/api/login" `
        -Method Post `
        -ContentType 'application/json; charset=utf-8' `
        -Body ([Text.Encoding]::UTF8.GetBytes($payload))

    return $response.token
}

Write-Host "Dang dang nhap cac tai khoan..." -ForegroundColor Cyan

$tokens = @{}
foreach ($email in $admins) {
    $tokens[$email] = Get-Token -Email $email
}

$studentToken = Get-Token -Email 'student@unishare.test'

$categories = Invoke-RestMethod -Uri "$BaseUrl/api/categories" -Headers @{
    Authorization = "Bearer $studentToken"
}

$categoryId = $categories.data[0].id
$stamp = Get-Date -Format 'HH:mm:ss'

$payload = @{
    title       = "Kiem thu duyet song song $stamp"
    description = 'Yeu cau duoc tao tu scripts/concurrent-approve.ps1 de kiem tra khoa duyet.'
    category_id = $categoryId
} | ConvertTo-Json

$created = Invoke-RestMethod `
    -Uri "$BaseUrl/api/requests" `
    -Method Post `
    -Headers @{ Authorization = "Bearer $studentToken" } `
    -ContentType 'application/json; charset=utf-8' `
    -Body ([Text.Encoding]::UTF8.GetBytes($payload))

$requestId = $created.data.id
Write-Host "Da tao yeu cau id=$requestId. Bat dau duyet song song..." -ForegroundColor Cyan

$results = $admins | ForEach-Object -Parallel {
    $email = $_
    $token = ($using:tokens)[$email]
    $id = $using:requestId
    $base = $using:BaseUrl

    try {
        $response = Invoke-WebRequest `
            -Uri "$base/api/admin/requests/$id/approve" `
            -Method Post `
            -Headers @{ Authorization = "Bearer $token" } `
            -UseBasicParsing `
            -SkipHttpErrorCheck

        $body = $null
        try { $body = $response.Content | ConvertFrom-Json } catch { }

        [pscustomobject]@{
            Admin   = $email
            Code    = [int]$response.StatusCode
            Success = $body.success
            Message = $body.message
        }
    }
    catch {
        [pscustomobject]@{
            Admin   = $email
            Code    = -1
            Success = $false
            Message = $_.Exception.Message
        }
    }
}

Write-Host ''
Write-Host 'Ket qua:' -ForegroundColor Cyan
$results | Format-Table -AutoSize -Wrap

$winners = @($results | Where-Object { $_.Code -eq 200 }).Count
$conflicts = @($results | Where-Object { $_.Code -eq 409 }).Count

Write-Host "So admin duyet thanh cong : $winners" -ForegroundColor $(if ($winners -eq 1) { 'Green' } else { 'Red' })
Write-Host "So admin nhan 409        : $conflicts" -ForegroundColor $(if ($conflicts -eq 2) { 'Green' } else { 'Red' })

if ($winners -eq 1 -and $conflicts -eq 2) {
    Write-Host 'PASS: chi mot admin duoc duyet, hai admin con lai duoc thong bao cu the.' -ForegroundColor Green
    exit 0
}

Write-Host 'FAIL: ket qua khong dung ky vong.' -ForegroundColor Red
exit 1
