# Controles de musica: lee que se esta reproduciendo (Chrome, Edge, Spotify... via Windows) y ejecuta play/siguiente/anterior/volumen.
# Habla con el gato por la entrada/salida estandar: salen lineas JSON con el estado, entran comandos (una palabra por linea).
$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
Add-Type -Namespace W -Name K -MemberDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, int dwFlags, int dwExtraInfo);'
function Tecla($vk, $n) { for ($i = 0; $i -lt $n; $i++) { [W.K]::keybd_event($vk, 0, 0, 0); [W.K]::keybd_event($vk, 0, 2, 0) } }

$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Esperar($op, $tipo) { $t = $asTask.MakeGenericMethod($tipo).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result }

$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime]
$null = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime]
$mgr = Esperar ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

$script:sel = $null
$script:op = $null

function Ejecutar($c) {
  $s = $script:sel
  switch ($c) {
    'playpause' { if ($s) { $script:op = $s.TryTogglePlayPauseAsync() } else { Tecla 0xB3 1 } }
    'next'      { if ($s) { $script:op = $s.TrySkipNextAsync() } else { Tecla 0xB0 1 } }
    'prev'      { if ($s) { $script:op = $s.TrySkipPreviousAsync() } else { Tecla 0xB1 1 } }
    'volup'     { Tecla 0xAF 3 }
    'voldown'   { Tecla 0xAE 3 }
    'mute'      { Tecla 0xAD 1 }
  }
}

$script:ultimo = ''; $script:ultPos = 0; $script:ultT = [DateTime]::UtcNow
function Estado() {
  $estado = 'none'; $titulo = ''; $artista = ''; $app = ''; $pos = 0; $dur = 0
  try {
    $elegida = $null
    foreach ($x in $mgr.GetSessions()) { if ($x.GetPlaybackInfo().PlaybackStatus.ToString() -eq 'Playing') { $elegida = $x; break } }
    if (-not $elegida) { $elegida = $mgr.GetCurrentSession() }
    $script:sel = $elegida
    if ($elegida) {
      $estado = $elegida.GetPlaybackInfo().PlaybackStatus.ToString()
      $p = Esperar ($elegida.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
      $titulo = [string]$p.Title; $artista = [string]$p.Artist; $app = [string]$elegida.SourceAppUserModelId
      try {   # progreso de la canción (no todas las apps lo informan; si falla queda en 0 y la barra se oculta)
        $tl = $elegida.GetTimelineProperties()
        $dur = [math]::Round(($tl.EndTime - $tl.StartTime).TotalSeconds)
        $pos = [math]::Round(($tl.Position - $tl.StartTime).TotalSeconds)
      } catch { $pos = 0; $dur = 0 }
    }
  } catch { }
  $clave = "$estado|$titulo|$artista|$app|$dur"
  $esperada = $script:ultPos
  if ($estado -eq 'Playing') { $esperada += ([DateTime]::UtcNow - $script:ultT).TotalSeconds }
  # solo avisa si cambió algo o si el tiempo saltó (adelantaron/atrasaron la canción); la barra de progreso avanza sola en el gato
  if ($clave -ne $script:ultimo -or [math]::Abs($pos - $esperada) -gt 2.5) {
    $json = @{ estado = $estado; titulo = $titulo; artista = $artista; app = $app; pos = $pos; dur = $dur } | ConvertTo-Json -Compress
    $script:ultimo = $clave; $script:ultPos = $pos; $script:ultT = [DateTime]::UtcNow
    [Console]::Out.WriteLine($json); [Console]::Out.Flush()
  }
}

$lector = New-Object System.IO.StreamReader([Console]::OpenStandardInput())
$lectura = $lector.ReadLineAsync()
$tic = 99
while ($true) {
  if ($lectura.IsCompleted) {
    $cmd = $lectura.Result
    if ($null -eq $cmd) { break }          # el gato cerro la tuberia: salir
    Ejecutar ($cmd.Trim())
    $lectura = $lector.ReadLineAsync()
    $tic = 99                              # refrescar el estado enseguida
  }
  if ($tic -ge 4) { $tic = 0; Estado }
  $tic++
  Start-Sleep -Milliseconds 300
}
