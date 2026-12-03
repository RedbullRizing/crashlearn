param(
    [double]$Heures = 7,
    [int]$Pas = 2500000,
    [int[]]$Graines = @(1, 2, 3),
    [ValidateRange(1, 2)][int]$Paralleles = 2,
    [int]$MinutesParRun = 46,
    [int]$MinutesEvaluationParGraine = 10,
    [int[]]$SauvegardesEvaluees = @(300, 500, 1000, 1500, 2000, 2500),
    [string[]]$Selection = @('reference', 'prudent', 'lots512', 'prudent_lots512', 'cout02'),
    [switch]$VerifierSeulement,
    [switch]$AutoriserBatterie
)

$ErrorActionPreference = 'Stop'
$racine = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
Set-Location $racine

$configurations = [ordered]@{}
foreach ($nom in $Selection) {
    $configurations[$nom] = "training/configs/essais/$nom.yaml"
}

Add-Type -AssemblyName System.Windows.Forms
if (-not $AutoriserBatterie -and [System.Windows.Forms.SystemInformation]::PowerStatus.PowerLineStatus -ne 'Online') {
    throw 'Le PC n''est pas sur secteur : le brancher avant de lancer la campagne.'
}
$ErrorActionPreference = 'Continue'
docker info *> $null
$dockerPret = $LASTEXITCODE -eq 0
$ErrorActionPreference = 'Stop'
if (-not $dockerPret) { throw 'Docker ne repond pas : lancer Docker Desktop.' }
foreach ($fichier in $configurations.Values) {
    if (-not (Test-Path (Join-Path $racine $fichier))) { throw "Configuration introuvable : $fichier" }
}
if ($VerifierSeulement) {
    $etat = if (git status --porcelain) { 'modifie' } else { 'propre' }
    Write-Host "Pret : controles passes, Docker et $($configurations.Count) configurations. Commit $(git rev-parse --short HEAD), depot $etat."
    Write-Host "$($configurations.Count * $Graines.Count) runs de $Pas pas, $Paralleles en parallele, limite $Heures h."
    return
}

$debut = Get-Date
$limite = $debut.AddHours($Heures)
$dossier = Join-Path $racine ("runs\campagne-{0:yyyyMMdd-HHmmss}" -f $debut)
New-Item -ItemType Directory -Force $dossier | Out-Null
$journal = Join-Path $dossier 'journal.txt'
$tableRuns = Join-Path $dossier 'runs.csv'
$evaluations = Join-Path $dossier 'evaluations.txt'
'configuration,graine,run,code_sortie,minutes' | Out-File $tableRuns -Encoding ascii

function Write-Journal([string]$message) {
    $ligne = "{0:HH:mm:ss}  {1}" -f (Get-Date), $message
    Write-Host $ligne
    Add-Content -Path $journal -Value $ligne -Encoding ascii
}

$sha = (git rev-parse --short HEAD).Trim()
$modifie = if (git status --porcelain) { '1' } else { '0' }

Add-Type -Namespace Campagne -Name Veille -MemberDefinition '[System.Runtime.InteropServices.DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint esFlags);'
$continu = [uint32]2147483648
$systemeRequis = [uint32]2147483649
[void][Campagne.Veille]::SetThreadExecutionState($systemeRequis)

function Start-Entrainement([string]$nom, [int]$graine) {
    $trace = Join-Path $dossier "$nom-g$graine.log"
    $arguments = "compose run --rm -T -e GIT_SHA=$sha -e GIT_DIRTY=$modifie -e PYTHONUNBUFFERED=1 sim " +
        "python -m training.train --pilote driver3 --config $($configurations[$nom]) --pas $Pas --graine $graine"
    $processus = Start-Process docker -ArgumentList $arguments -PassThru -NoNewWindow `
        -RedirectStandardOutput $trace -RedirectStandardError "$trace.err"
    $null = $processus.Handle
    Write-Journal "depart $nom graine $graine"
    $attente = (Get-Date).AddMinutes(4)
    while (-not $processus.HasExited -and (Get-Date) -lt $attente -and
           -not (Select-String -Path $trace -Pattern 'run : /app/runs/' -Quiet)) {
        Start-Sleep -Seconds 2
    }
    Start-Sleep -Seconds 3
    return [pscustomobject]@{ Nom = $nom; Graine = $graine; Trace = $trace; Processus = $processus; Debut = Get-Date }
}

function Complete-Entrainement($tache) {
    $minutes = [math]::Round(((Get-Date) - $tache.Debut).TotalMinutes, 1)
    $trouve = Select-String -Path $tache.Trace -Pattern 'run : /app/runs/(\S+)' | Select-Object -First 1
    $run = if ($trouve) { $trouve.Matches[0].Groups[1].Value } else { '' }
    $code = $tache.Processus.ExitCode
    Add-Content $tableRuns "$($tache.Nom),$($tache.Graine),$run,$code,$minutes" -Encoding ascii
    Write-Journal "fin $($tache.Nom) graine $($tache.Graine) : code $code, $minutes min, $run"
    $reussi = $code -eq 0 -and $run -and (Test-Path (Join-Path $racine "runs\$run\model.zip"))
    return [pscustomobject]@{ Run = $run; Reussi = [bool]$reussi; Minutes = $minutes }
}

function Invoke-Evaluation([string[]]$runs, [string]$groupe) {
    $modeles = @()
    foreach ($run in $runs) {
        foreach ($k in $SauvegardesEvaluees) {
            $source = Join-Path $racine "runs\$run\sauvegardes\model_$($k * 1000)_steps.zip"
            if (Test-Path $source) {
                $copie = Join-Path $racine "runs\$run-c${k}k"
                New-Item -ItemType Directory -Force $copie | Out-Null
                Copy-Item $source (Join-Path $copie 'model.zip') -Force
                $modeles += "$run-c${k}k"
            }
        }
        $modeles += $run
    }
    Write-Journal "evaluation de $($modeles.Count) modeles"
    $depart = Get-Date
    $sortie = Join-Path $dossier "evaluation-$groupe.txt"
    $processus = Start-Process docker -ArgumentList "compose run --rm -T sim python -m training.evaluer $($modeles -join ' ')" `
        -PassThru -NoNewWindow -Wait -RedirectStandardOutput $sortie -RedirectStandardError "$sortie.err"
    Get-Content $sortie | Where-Object { $_ -like 'driver3-*' } | Add-Content $evaluations -Encoding ascii
    $minutes = [math]::Round(((Get-Date) - $depart).TotalMinutes, 1)
    Write-Journal "evaluation terminee : code $($processus.ExitCode), $minutes min"
    return $processus.ExitCode -eq 0
}

try {
    Write-Journal "campagne : $Pas pas, graines $($Graines -join ' '), $Paralleles run(s) en parallele, commit $sha, modifie $modifie"
    Write-Journal ("limite : {0:dd/MM HH:mm}" -f $limite)
    $dureeRun = $MinutesParRun
    $attendus = [System.Collections.Queue]::new()
    foreach ($graine in $Graines) {
        foreach ($nom in $configurations.Keys) { $attendus.Enqueue(@{ Nom = $nom; Graine = $graine }) }
    }
    $enCours = @()
    $reussis = [ordered]@{}
    $durees = @()

    while ($attendus.Count -gt 0 -or $enCours.Count -gt 0) {
        while ($attendus.Count -gt 0 -and $enCours.Count -lt $Paralleles) {
            $suivant = $attendus.Dequeue()
            $aEvaluer = @($reussis.Keys) + @($enCours | ForEach-Object { "g$($_.Graine)" }) + "g$($suivant.Graine)"
            $reserve = $MinutesEvaluationParGraine * @($aEvaluer | Sort-Object -Unique).Count
            if ((Get-Date).AddMinutes($dureeRun + $reserve) -gt $limite) {
                Write-Journal "saute $($suivant.Nom) graine $($suivant.Graine) : pas assez de temps avant la limite"
                continue
            }
            $enCours += Start-Entrainement $suivant.Nom $suivant.Graine
        }
        if ($enCours.Count -eq 0) { continue }
        Start-Sleep -Seconds 10
        foreach ($tache in @($enCours | Where-Object { $_.Processus.HasExited })) {
            $resultat = Complete-Entrainement $tache
            if ($resultat.Reussi) {
                if (-not $reussis.Contains("g$($tache.Graine)")) { $reussis["g$($tache.Graine)"] = @() }
                $reussis["g$($tache.Graine)"] += $resultat.Run
                $durees += $resultat.Minutes
                $dureeRun = ($durees | Measure-Object -Maximum).Maximum
            }
            $enCours = @($enCours | Where-Object { $_ -ne $tache })
        }
    }

    $enEchec = @()
    foreach ($groupe in $reussis.Keys) {
        Write-Journal "evaluation du groupe $groupe"
        if (-not (Invoke-Evaluation $reussis[$groupe] $groupe)) { $enEchec += $groupe }
    }
    if ($enEchec.Count -gt 0) {
        throw "evaluation en echec pour $($enEchec -join ' ') : voir les fichiers evaluation-<groupe>.txt.err"
    }
    Write-Journal ("campagne terminee en {0:N2} h" -f ((Get-Date) - $debut).TotalHours)
}
catch {
    Write-Journal "ERREUR : $($_.Exception.Message)"
    throw
}
finally {
    [void][Campagne.Veille]::SetThreadExecutionState($continu)
}
