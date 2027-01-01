
$secure = Read-Host "Enter your new admin password" -AsSecureString

$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)

try {
    $password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)

    $saltBytes = New-Object byte[] 16
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($saltBytes)

    $salt = [BitConverter]::ToString($saltBytes).Replace("-", "").ToLower()

    $derive = [Security.Cryptography.Rfc2898DeriveBytes]::new(
        $password,
        [Text.Encoding]::UTF8.GetBytes($salt),
        310000,
        [Security.Cryptography.HashAlgorithmName]::SHA256
    )

    $hashBytes = $derive.GetBytes(32)
    $hash = [BitConverter]::ToString($hashBytes).Replace("-", "").ToLower()

    Write-Host ""
    Write-Host "New ADMIN_PASSWORD_HASH:"
    Write-Host "$salt`:$hash"

    $derive.Dispose()
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    $password = $null
    $secure.Dispose()
}
