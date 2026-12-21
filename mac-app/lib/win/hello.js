// Windows Hello (Gesicht, Fingerabdruck oder Windows-PIN) für die privaten Bereiche – Gegenstück zu Touch ID am Mac.
// Windows prüft selbst; Lumen erfährt nur «ja» oder «nein» und sieht Gesicht oder Finger nie.
// Läuft über die Windows-Schnittstelle UserConsentVerifier, aufgerufen mit PowerShell (ohne eigenes Zusatzmodul).
const path = require('path');
const { execFile } = require('child_process');

const PS = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
const psq = s => "'" + String(s).replace(/'/g, "''") + "'";
const enc = script => Buffer.from(script, 'utf16le').toString('base64');

const KOPF = `$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
function Warte($op, $typ) { $t = $asTask.MakeGenericMethod($typ).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result }
$V = [Windows.Security.Credentials.UI.UserConsentVerifier, Windows.Security.Credentials.UI, ContentType = WindowsRuntime]
`;

let letzterFehler = '';
function ps(script, timeout) {
  return new Promise(res => {
    if (process.platform !== 'win32') return res('');
    execFile(PS, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', enc(KOPF + script)],
      { windowsHide: true, timeout }, (err, out, errOut) => { letzterFehler = err ? String(errOut || err.message).trim().slice(0, 500) : ''; res(err ? '' : String(out || '').trim()); });
  });
}

let da = null, laeuft = null, zustand = '';
// Ist Windows Hello eingerichtet? (Ergebnis wird gemerkt, neu = nochmals fragen; daSync() gibt bis zur ersten Antwort false)
function verfuegbar(neu) {
  if (da !== null && !neu) return Promise.resolve(da);
  if (!laeuft) laeuft = ps(`Write-Output (Warte ($V::CheckAvailabilityAsync()) ([Windows.Security.Credentials.UI.UserConsentVerifierAvailability]))`, 20000)
    .then(r => { zustand = r || 'Fehler'; da = r === 'Available'; laeuft = null; return da; });
  return laeuft;
}
const daSync = () => da === true;
// Fragt nach Gesicht, Finger oder PIN. true nur, wenn Windows die Person bestätigt hat.
async function pruefen(wofuer) {
  if (!(await verfuegbar())) return false;
  const text = String(wofuer || 'Lumen').slice(0, 200);
  const r = await ps(`Write-Output (Warte ($V::RequestVerificationAsync(${psq('Lumen: ' + text)})) ([Windows.Security.Credentials.UI.UserConsentVerificationResult]))`, 120000);
  return r === 'Verified';
}

// Für die Prüfung: Antwort von Windows (z. B. Available, DeviceNotPresent, NotConfiguredForUser) und letzter Fehler
const info = () => ({ zustand, fehler: letzterFehler });

module.exports = { verfuegbar, daSync, pruefen, info };
