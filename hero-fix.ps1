$ic='C:\Users\VIGNESH\RouteFlow\Frontend\src\index.css'
$nl=[Environment]::NewLine
$lines=[System.IO.File]::ReadAllLines($ic)
$out=@()
foreach($l in $lines){
  # Wider hero ratio (16:9) instead of 4:3 -> less cropping / less zoomed look
  if($l -eq '  aspect-ratio: 4 / 3;'){ $out += '  aspect-ratio: 16 / 9;'; continue }
  # Shorter overlay card so it isn't squeezed/zoomed
  if($l -eq '  height: 320px;'){ $out += '  height: 260px;'; continue }
  if($l -eq '  margin-top: -90px;'){ $out += '  margin-top: -60px;'; continue }
  # Overlay image: shorter + contain so the full pallet photo is visible (not cropped/zoomed)
  if($l -eq '  height: 230px;'){ $out += '  height: 170px;'; continue }
  if($l -eq '  object-fit: cover;'){ $out += '  object-fit: contain;'; continue }
  $out += $l
}
[System.IO.File]::WriteAllText($ic,($out -join $nl))
$joined=$out -join $nl
Write-Output ('hero CSS zoom fix applied')
Write-Output ('aspect-ratio 16/9 present=' + $joined.Contains('aspect-ratio: 16 / 9;'))
Write-Output ('overlay height 260px present=' + $joined.Contains('  height: 260px;'))
Write-Output ('overlay img height 170px present=' + $joined.Contains('  height: 170px;'))
Write-Output ('object-fit contain count=' + (($joined -split 'object-fit: contain;').Count - 1))
Write-Output 'HERO-FIX DONE'
