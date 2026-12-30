# Run from window-take, in PowerShell 7. No scene is installed or registered globally.
param(
  [ValidateSet('Wide','Portrait','Air','AirPortrait','Desk','DeskPortrait','Print','PrintPortrait','Prologue','Return','Epilogue','Coda','CodaPortrait','Collar','CollarPortrait','Turn','Dial','All')][string]$Pass='All',
  [string]$Blender,
  [switch]$CPU
)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
if(-not $Blender) {
  if(Test-Path -LiteralPath '.tools/blender.exe'){$Blender=(Resolve-Path -LiteralPath '.tools/blender.exe').Path}
  else{$Blender=(Get-Command blender.exe).Source}
}
$env:BLENDER_USER_RESOURCES=(Join-Path $PWD 'working/blender-profile')
$env:CUDA_CACHE_PATH=(Join-Path $PWD 'working/cuda')
$env:OPTIX_CACHE_PATH=(Join-Path $PWD 'working/optix')
$env:PYTHONIOENCODING='utf-8'
$env:PYTHONUTF8=1
New-Item -ItemType Directory -Force -Path 'working/log' | Out-Null
function Invoke-WindowTake {
  param($Name,$Count,$Width,$Samples,$Target,[string[]]$Switches)
  $isTurn=$Name -in @('Collar','CollarPortrait')
  $start=if($isTurn){228}else{0}
  $isReturn=$Name -in @('Desk','DeskPortrait','Print','PrintPortrait')
  $isCoda=$Name -in @('Coda','CodaPortrait')
  if($isTurn -and $Pass -notin @('Turn',$Name)){return}
  if(-not $isTurn -and $Pass -ne 'All' -and $Pass -ne $Name -and -not ($Pass -eq 'Prologue' -and $Name -in @('Wide','Portrait','Air','AirPortrait')) -and -not ($Pass -eq 'Return' -and $isReturn) -and -not ($Pass -eq 'Epilogue' -and $isCoda)){return}
  $shoot=if($isReturn -or $isCoda){'scene/return_shoot.py'}else{'scene/shoot.py'}
  $log="working/log/pass-$Name.txt"
  $renderArgs=@('--background','--factory-startup','--python-exit-code','1','-P',$shoot,'--','--frames',"${start}:$Count",'--width',$Width,'--quality',$Samples,'--out',"working/$Target",'--resume')+$Switches
  if($CPU){$renderArgs+='--cpu'}
  Write-Output "Render $Name"
  & $Blender @renderArgs *> $log
  if($LASTEXITCODE -ne 0){Get-Content -LiteralPath $log -Tail 18;throw "Pass failed $Name"}
  for($i=$start;$i -lt $Count;$i++){
    $file='working/{0}/{1:d4}.png' -f $Target,$i
    if(-not (Test-Path -LiteralPath $file)){throw "Missing $file"}
  }
  Write-Output "Complete $Name"
}
function Invoke-MetalPlates {
  param([string]$Name,[string]$Target,[int]$Width,[string[]]$Switches)
  if($Pass -notin @('Dial','All')){return}
  $frames=@(0,14,25) | Where-Object {-not (Test-Path -LiteralPath ('working/{0}/{1:d4}.png' -f $Target,$_))}
  if(!$frames){return}
  $renderArgs=@('--background','--factory-startup','--python-exit-code','1','-P','scene/dial.py','--','--frames',($frames -join ','),'--width',$Width,'--quality','68','--out',"working/$Target")+$Switches
  if($CPU){$renderArgs+='--cpu'}
  $log="working/log/pass-$Name.txt"
  & $Blender @renderArgs *> $log
  if($LASTEXITCODE -ne 0){Get-Content -LiteralPath $log -Tail 18;throw "Metal plate failed $Name"}
}
Invoke-MetalPlates 'Dial' 'brass' 2608 @()
Invoke-MetalPlates 'DialPortrait' 'brassp' 1320 @('--portrait')
Invoke-WindowTake 'Wide' 331 1920 104 'woven' @('--save')
Invoke-WindowTake 'Portrait' 331 900 96 'wovenp' @('--portrait','--save')
Invoke-WindowTake 'Air' 168 1536 96 'bair' @('--breeze')
Invoke-WindowTake 'AirPortrait' 168 810 92 'bairp' @('--breeze','--portrait')

# Return to the original window. The two print mattes are the same sheet,
# lit from the same direction, with all other objects hidden from camera rays.
Invoke-WindowTake 'Print' 31 1920 100 'sheet' @('--matte')
Invoke-WindowTake 'PrintPortrait' 31 900 96 'sheetp' @('--matte','--portrait')
Invoke-WindowTake 'Desk' 393 1920 112 'leaf' @('--save')
Invoke-WindowTake 'DeskPortrait' 393 900 100 'leafp' @('--portrait','--save')

# The room keeps breathing after the letter. All props except flowers,
# foliage and gauze are held at their exact final position.
Invoke-WindowTake 'Coda' 168 1536 92 'coda' @('--breeze')
Invoke-WindowTake 'CodaPortrait' 168 810 90 'codap' @('--breeze','--portrait')

# Incremental refresh. Reuse the unmodified take until the collar begins to move.
Invoke-WindowTake 'Collar' 331 1920 104 'brotake' @('--save')
Invoke-WindowTake 'CollarPortrait' 331 900 96 'brotall' @('--portrait','--save')
