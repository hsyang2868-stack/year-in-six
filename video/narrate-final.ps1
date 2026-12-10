param([string]$Only = '')
$ErrorActionPreference = 'Stop'
$videoRoot = Split-Path -Parent $PSCommandPath
$requests = Get-Content -LiteralPath (Join-Path $videoRoot 'build/final/narration-requests.json') -Raw -Encoding utf8 | ConvertFrom-Json
if ($Only) { $requests = @($requests | Where-Object { $_.id.StartsWith($Only) }) }
# Use the already installed Korean Windows voice without changing registry or settings.
$voiceToken = New-Object -ComObject SAPI.SpObjectToken
$voiceToken.SetId('HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\Speech_OneCore\Voices\Tokens\MSTTS_V110_koKR_HeamiM')
$speaker = New-Object -ComObject SAPI.SpVoice
$speaker.Voice = $voiceToken
$speaker.Rate = 1
$speaker.Volume = 100
foreach ($segment in $requests) {
    $stream = New-Object -ComObject SAPI.SpFileStream
    try {
        $stream.Format.Type = 22 # 22.05 kHz, 16 bit, mono PCM
        $stream.Open($segment.path, 3)
        $speaker.AudioOutputStream = $stream
        $null = $speaker.Speak($segment.text)
    } finally {
        $stream.Close()
        [void][System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($stream)
    }
}
[void][System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($speaker)
[void][System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($voiceToken)
Write-Output "Created $($requests.Count) Korean narration segments."
