# Optional .NET test host. Invoked only by verify-native.cjs --csharp.
param([Parameter(Mandatory=$true)][string]$Plan,[Parameter(Mandatory=$true)][string]$Runs)
$ErrorActionPreference='Stop'
$references=@((Get-ChildItem -LiteralPath "$PSHOME\ref" -Filter '*.dll').FullName)+(Join-Path $PSHOME 'Newtonsoft.Json.dll')
# The copy of Json.NET supplied by PowerShell can target an earlier System.Runtime.
Add-Type -Path '.\LapPatchRunner.cs','.\DashGame.cs' -ReferencedAssemblies $references -CompilerOptions '/nowarn:1701,1702'
[LapPatch.DashGame]::Capture($Plan,$Runs)
