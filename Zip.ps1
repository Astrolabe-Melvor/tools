# Zips a folder's contents with "/" in the paths, so the zip extracts the same on Windows and Linux
# (Compress-Archive in Windows PowerShell writes "\", which Linux tools turn into file names).
param([string]$From, [string]$To)
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$src = (Resolve-Path -LiteralPath $From).Path.TrimEnd('\')
if (Test-Path -LiteralPath $To) { Remove-Item -LiteralPath $To }
$zip = [System.IO.Compression.ZipFile]::Open($To, 'Create')
try {
  Get-ChildItem -LiteralPath $src -Recurse | ForEach-Object {
    $name = $_.FullName.Substring($src.Length + 1).Replace('\', '/')
    if ($_.PSIsContainer) {
      # Empty folders (the loader's "mods") need an entry of their own.
      if (-not (Get-ChildItem -LiteralPath $_.FullName -Force | Select-Object -First 1)) { [void]$zip.CreateEntry($name + '/') }
    } else {
      [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, $name, 'Optimal')
    }
  }
} finally { $zip.Dispose() }
