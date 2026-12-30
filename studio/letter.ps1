# Reprint the seven lines on both physical copies, including the curl.
# Run from PowerShell 7. Skips frames that are already on disk.
param([string]$Blender, [switch]$Redo)
$ErrorActionPreference="Stop"
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
if(-not $Blender){$Blender=(Resolve-Path -LiteralPath '.tools/blender.exe').Path}
$env:BLENDER_USER_RESOURCES=Join-Path $PWD 'working/blender-profile'
$env:CUDA_CACHE_PATH=Join-Path $PWD 'working/cuda'
$env:OPTIX_CACHE_PATH=Join-Path $PWD 'working/optix'
$env:PYTHONIOENCODING='utf-8'
$env:PYTHONUTF8=1
$env:PYTHONDONTWRITEBYTECODE=1
New-Item -ItemType Directory -Path working/log -Force | Out-Null
foreach($gate in @('take','tall')){
    $blend=if($gate -eq 'take'){'Window-Return.blend'}else{'Window-Return-Portrait.blend'}
    foreach($pass in @('leaves','travel')){
        $log="working/log/letter-$pass-$gate.log"
        $opts=if($pass -eq 'leaves'){@('--start','389','--end','431','--samples','22')}else{@('--from-frame','-34','--to-frame','102','--samples','26')}
        if ($Redo){$opts+='--redo'}
        Write-Output "Rendering $pass $gate"
        & $Blender --background --factory-startup --disable-autoexec $blend --python-exit-code 1 -P "studio/$pass.py" -- --letter @opts *> $log
        if($LASTEXITCODE -ne 0){ Get-Content -LiteralPath $log -Tail 24;throw "Render failed $pass $gate" }
    }
    foreach($i in 389..568){
        $name='working/studio/letter/{0}/{1:d4}.png' -f $gate,$i
        if(!(Test-Path -LiteralPath $name)){throw "Missing $name"}
    }
    Write-Output "$gate completed"
}
