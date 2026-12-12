$ErrorActionPreference = 'Stop'
$env:JAVA_HOME = 'D:\java installer'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
$base = $PSScriptRoot
$tools = Join-Path $base 'tools'
$maven = Join-Path $tools 'apache-maven-3.9.11'
if (!(Test-Path "$maven\bin\mvn.cmd")) {
 New-Item -ItemType Directory -Force $tools | Out-Null
 $url = 'https://archive.apache.org/dist/maven/maven-3/3.9.11/binaries/apache-maven-3.9.11-bin.zip'
 Invoke-WebRequest $url -OutFile "$tools\maven.zip"
 $expected = ((Invoke-RestMethod "$url.sha512") -split '\s+')[0]
 if ((Get-FileHash "$tools\maven.zip" -Algorithm SHA512).Hash -ne $expected) { throw 'Maven checksum mismatch' }
 Expand-Archive "$tools\maven.zip" -DestinationPath $tools -Force
}
Set-Location "$base\backend"
& "$maven\bin\mvn.cmd" "-Dmaven.repo.local=$tools\repository" spring-boot:run
