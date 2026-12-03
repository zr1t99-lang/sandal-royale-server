# PowerShell port of game-src/make_zip.py (no Python on this machine). Same rules:
# keep everything already in game.zip, replace index.html, vendor/*, pages/* (zip root), ui/*, assets/*, art/L/*; sorted; fixed date.
param([string]$GameSrc)
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$zpath = Join-Path $GameSrc '..\game.zip' | Resolve-Path
$files = [ordered]@{}
$old = [System.IO.Compression.ZipFile]::OpenRead($zpath)
foreach ($e in $old.Entries) { if ($e.FullName.EndsWith('/')) { continue }; $ms = New-Object IO.MemoryStream; $s = $e.Open(); $s.CopyTo($ms); $s.Close(); $files[$e.FullName] = $ms.ToArray() }
$old.Dispose()
$files['index.html'] = [IO.File]::ReadAllBytes((Join-Path $GameSrc 'dist\index.html'))
foreach ($pair in @(@('vendor', 'vendor/'), @('pages', ''), @('ui', 'ui/'), @('assets', 'assets/'), @('art\L', 'art/L/'))) {
  $base = (Resolve-Path (Join-Path $GameSrc $pair[0])).Path
  Get-ChildItem $base -Recurse -File | ForEach-Object { $rel = $_.FullName.Substring($base.Length + 1).Replace('\', '/'); $files[$pair[1] + $rel] = [IO.File]::ReadAllBytes($_.FullName) }
}
$files.Remove('assets/sandal_character_v2.glb')      # replaced by assets/char_*_v1.glb
$tmp = "$zpath.tmp"
$fs = [IO.File]::Open($tmp, 'Create')
$z = New-Object System.IO.Compression.ZipArchive($fs, [System.IO.Compression.ZipArchiveMode]::Create)
foreach ($n in ($files.Keys | Sort-Object -CaseSensitive)) {
  $en = $z.CreateEntry($n, [System.IO.Compression.CompressionLevel]::Optimal); $en.LastWriteTime = [DateTimeOffset]::new(2026, 1, 1, 0, 0, 0, [TimeSpan]::Zero)
  $w = $en.Open(); $b = $files[$n]; $w.Write($b, 0, $b.Length); $w.Close()
}
$z.Dispose(); $fs.Close()
Move-Item $tmp $zpath -Force
"game.zip updated: $($files.Count) files"
