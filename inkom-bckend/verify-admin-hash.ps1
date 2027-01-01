
$secure = Read-Host "Enter the admin password" -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)

try {
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)

    $line = Get-Content ".dev.vars" |
        Where-Object { $_ -match '^ADMIN_PASSWORD_HASH=' } |
        Select-Object -First 1

    $stored = $line -replace '^ADMIN_PASSWORD_HASH=', ''
    $parts = $stored -split ':'

    $derive = [Security.Cryptography.Rfc2898DeriveBytes]::new(
        $password,
        [Text.Encoding]::UTF8.GetBytes($parts[0]),
        310000,
        [Security.Cryptography.HashAlgorithmName]::SHA256
    )

    $actual = [BitConverter]::ToString($derive.GetBytes(32)).Replace("-", "").ToLower()

    Write-Host ""
    Write-Host "Local password verification:" ($actual -ceq $parts[1])

    $derive.Dispose()
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    $password = $null
    $secure.Dispose()
}
