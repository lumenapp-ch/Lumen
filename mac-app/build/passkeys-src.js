// Passkeys auf Webseiten (Mac, 21.12.): navigator.credentials.create/get gehen an den Passkey-Speicher von Lumen (lib/passkeys.js).
// Nur in der Hauptseite; eingebettete Rahmen, Sicherheitsschlüssel (USB) und alles andere behandelt weiterhin Chromium selbst.
// Die Seite sieht nur das Ergebnis. Ursprung, Adresse und Zustimmung prüft immer der Hauptprozess (main.js «passkey»).
module.exports = function passkeys(ipcRenderer) {
  if (!/^https:$/.test(location.protocol) || window.top !== window) return;
  let da; try { da = ipcRenderer.sendSync('passkeyDa'); } catch { return; }
  if (!da || !da.an) return;
  try {
    require('electron').contextBridge.executeInMainWorld({ args: [(art, o) => ipcRenderer.invoke('passkey', art, o), !!da.bio], func: function (rufen, bio) {
      if (typeof PublicKeyCredential === 'undefined' || !navigator.credentials) return;
      const C = CredentialsContainer.prototype, altCreate = C.create, altGet = C.get;
      const roh = b => (b instanceof ArrayBuffer ? new Uint8Array(b) : ArrayBuffer.isView(b) ? new Uint8Array(b.buffer, b.byteOffset, b.byteLength) : null);
      const zu = b => { const u = roh(b); if (!u) throw new TypeError('BufferSource expected'); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
      const auf = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)).buffer;
      const bauen = (P, werte) => { const o = Object.create(P); for (const k of Object.keys(werte)) Object.defineProperty(o, k, { value: werte[k], enumerable: true, configurable: true }); return o; };
      const liste = l => Array.from(l || []).filter(x => x && x.id).map(x => ({ id: zu(x.id), wege: Array.from(x.transports || []).map(String) }));
      function ergebnis(r, neu) {
        const antwort = neu ? bauen(AuthenticatorAttestationResponse.prototype, {
          clientDataJSON: auf(r.clientDataJSON), attestationObject: auf(r.attestationObject),
          getAuthenticatorData: () => auf(r.authenticatorData), getPublicKey: () => auf(r.publicKey), getPublicKeyAlgorithm: () => -7, getTransports: () => ['internal']
        }) : bauen(AuthenticatorAssertionResponse.prototype, {
          clientDataJSON: auf(r.clientDataJSON), authenticatorData: auf(r.authenticatorData), signature: auf(r.signature), userHandle: r.userHandle ? auf(r.userHandle) : null
        });
        const zusatz = neu && r.credProps ? { credProps: { rk: true } } : {};
        return bauen(PublicKeyCredential.prototype, {
          id: r.id, rawId: auf(r.id), type: 'public-key', authenticatorAttachment: 'platform', response: antwort,
          getClientExtensionResults: () => zusatz,
          toJSON: () => ({ id: r.id, rawId: r.id, type: 'public-key', authenticatorAttachment: 'platform', clientExtensionResults: zusatz,
            response: neu ? { clientDataJSON: r.clientDataJSON, attestationObject: r.attestationObject, authenticatorData: r.authenticatorData, publicKey: r.publicKey, publicKeyAlgorithm: -7, transports: ['internal'] }
              : { clientDataJSON: r.clientDataJSON, authenticatorData: r.authenticatorData, signature: r.signature, userHandle: r.userHandle || undefined } })
        });
      }
      async function fragen(art, daten, signal, sonst) {
        const abbruch = () => signal.reason || new DOMException('The operation was aborted.', 'AbortError');
        if (signal && signal.aborted) throw abbruch();
        const anfrage = rufen(art, daten);
        const r = await (signal ? Promise.race([anfrage, new Promise((_, nein) => signal.addEventListener('abort', () => { rufen('abbruch', {}); nein(abbruch()); }, { once: true }))]) : anfrage);
        if (r && r.ok) return ergebnis(r, art === 'neu');
        if (!r || r.chromium) return sonst();
        throw new DOMException(r.text || 'The operation either timed out or was not allowed.', r.fehler || 'NotAllowedError');
      }
      C.create = { create(o) {
        const p = o && o.publicKey, sonst = () => altCreate.call(this, o);
        if (!p || !p.challenge || !p.user || !p.user.id) return sonst();
        const a = p.authenticatorSelection || {}, algs = Array.from(p.pubKeyCredParams || []).map(x => x && x.alg);
        if (a.authenticatorAttachment === 'cross-platform' || (algs.length && !algs.includes(-7))) return sonst();
        return (async () => fragen('neu', { rpId: p.rp && p.rp.id ? String(p.rp.id) : '', challenge: zu(p.challenge), userId: zu(p.user.id), name: String(p.user.name || ''), anzeige: String(p.user.displayName || ''),
          uv: String(a.userVerification || 'preferred'), ohne: liste(p.excludeCredentials), credProps: !!(p.extensions && p.extensions.credProps) }, o.signal, sonst))();
      } }.create;
      C.get = { get(o) {
        const p = o && o.publicKey, sonst = () => altGet.call(this, o);
        if (!p || !p.challenge || o.mediation === 'conditional' || o.mediation === 'silent') return sonst();
        return (async () => fragen('holen', { rpId: p.rpId ? String(p.rpId) : '', challenge: zu(p.challenge), uv: String(p.userVerification || 'preferred'), nur: liste(p.allowCredentials) }, o.signal, sonst))();
      } }.get;
      // «Kann dieses Gerät Passkeys?» Ja, wenn Touch ID da ist. Vorschläge im Eingabefeld (conditional) kann Lumen nicht.
      PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable = { isUserVerifyingPlatformAuthenticatorAvailable() { return Promise.resolve(bio); } }.isUserVerifyingPlatformAuthenticatorAvailable;
      PublicKeyCredential.isConditionalMediationAvailable = { isConditionalMediationAvailable() { return Promise.resolve(false); } }.isConditionalMediationAvailable;
      const cap = PublicKeyCredential.getClientCapabilities;
      if (cap) PublicKeyCredential.getClientCapabilities = { getClientCapabilities() { return cap.call(PublicKeyCredential).then(r => ({ ...r, conditionalGet: false, conditionalCreate: false, userVerifyingPlatformAuthenticator: bio, passkeyPlatformAuthenticator: bio })); } }.getClientCapabilities;
    } });
  } catch (e) {}
};
