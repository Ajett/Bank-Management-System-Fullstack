param(
    [string]$DbUsername = "root",
    [string]$DbPassword = ""
)

if (-not $env:JAVA_HOME) {
    $env:JAVA_HOME = "C:\Program Files\Java\jdk-24"
}
$env:DB_USERNAME = $DbUsername
if ($DbPassword -ne "") {
    $env:DB_PASSWORD = $DbPassword
}

Set-Location "$PSScriptRoot\backend"
.\mvnw.cmd spring-boot:run
