Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = 0
$outPath = Join-Path $PSScriptRoot "sample_dictation.wav"
$synth.SetOutputToWaveFile($outPath)
$text = "Liver measures thirteen point three centimetres. Portal vein is normal. Gallbladder is partially contracted. Pancreas shows fatty infiltration. Spleen measures eight point four centimetres. Right kidney measures ten by four point three centimetres. Left kidney measures ten point two by four point nine centimetres. Prostate volume is nineteen cc. Impression grade one fatty liver."
$synth.Speak($text)
$synth.Dispose()
Write-Output "Generated: $outPath"
