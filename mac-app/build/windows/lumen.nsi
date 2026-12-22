; Installationsprogramm für Lumen unter Windows (NSIS).
; Bauen: makensis /DQUELLE=<Ordner mit Lumen.exe> /DVERSION=<x.y.z> /DAUSGABE=<Lumen-Windows-Setup.exe> lumen.nsi
; Installiert für alle Konten nach «C:\Program Files\Lumen» (nur mit Administratorrechten änderbar),
; meldet Lumen als Browser bei Windows an und legt Verknüpfungen an.
Unicode true
SetCompressor /SOLID lzma
RequestExecutionLevel admin
ManifestDPIAware true

!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "x64.nsh"

!ifndef VERSION
  !define VERSION "0.0.0"
!endif
!define NAME "Lumen"
!define UNINST "Software\Microsoft\Windows\CurrentVersion\Uninstall\Lumen"
!define CLIENT "Software\Clients\StartMenuInternet\Lumen"
!define DEINST "Lumen deinstallieren.exe"

Name "${NAME}"
OutFile "${AUSGABE}"
InstallDir "$PROGRAMFILES64\Lumen"
BrandingText "Lumen ${VERSION}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Lumen"
VIAddVersionKey "FileDescription" "Lumen installieren"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "CompanyName" "Lumen"
VIAddVersionKey "LegalCopyright" "Lumen"

!define MUI_ICON "..\Lumen.ico"
!define MUI_UNICON "..\Lumen.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "$(T_WILLKOMMEN)"
!define MUI_WELCOMEPAGE_TEXT "$(T_WILLKOMMEN_TEXT)"
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_TEXT "$(T_STARTEN)"
!define MUI_FINISHPAGE_RUN_FUNCTION StarteLumen

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
; Sprache: wie Windows, sonst Englisch (die erste)
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "Italian"
LangString T_WILLKOMMEN ${LANG_GERMAN} "Willkommen bei Lumen"
LangString T_WILLKOMMEN_TEXT ${LANG_GERMAN} "Lumen ist ein geschützter Browser mit Tagebuch, Bibel und vielen Werkzeugen. Deine Inhalte bleiben auf diesem PC.$\r$\n$\r$\nLumen wird für alle Konten auf diesem PC installiert. Danach richtest du Lumen beim ersten Start in wenigen Schritten ein.$\r$\n$\r$\nTipp: Arbeite mit einem Standardkonto. Das Administratorkonto hält deine Vertrauensperson."
LangString T_STARTEN ${LANG_GERMAN} "Lumen jetzt starten"
LangString T_BIT ${LANG_GERMAN} "Lumen braucht ein 64-Bit-Windows (Windows 10 oder 11)."
LangString T_BESCHREIBUNG ${LANG_GERMAN} "Der Browser, der auf deiner Seite steht."
LangString T_GESCHUETZT ${LANG_GERMAN} "Lumen ist geschützt und lässt sich hier nicht entfernen.$\r$\n$\r$\nSo geht es: Stell in Lumen unter Einstellungen bei «Lumen entfernen» den Antrag. Nach 24 Stunden bestätigst du ihn nochmals, und die Vertrauensperson gibt ihn mit ihrem Code frei. Dann entfernt sich Lumen selbst. Die Vertrauensperson kann den Schutz auch in den Einstellungen aufheben."
LangString T_WILLKOMMEN ${LANG_ENGLISH} "Welcome to Lumen"
LangString T_WILLKOMMEN_TEXT ${LANG_ENGLISH} "Lumen is a protected browser with a journal, the Bible and many tools. Your content stays on this PC.$\r$\n$\r$\nLumen is installed for all accounts on this PC. When you start it for the first time, you set it up in a few steps.$\r$\n$\r$\nTip: use a standard account. Your trusted person keeps the administrator account."
LangString T_STARTEN ${LANG_ENGLISH} "Start Lumen now"
LangString T_BIT ${LANG_ENGLISH} "Lumen needs 64-bit Windows (Windows 10 or 11)."
LangString T_BESCHREIBUNG ${LANG_ENGLISH} "The browser that is on your side."
LangString T_GESCHUETZT ${LANG_ENGLISH} "Lumen is protected and cannot be removed here.$\r$\n$\r$\nHow it works: in Lumen, make the request under Settings, “Remove Lumen”. After 24 hours you confirm it again, and your trusted person approves it with their code. Lumen then removes itself. Your trusted person can also turn off the protection in the settings."
LangString T_WILLKOMMEN ${LANG_FRENCH} "Bienvenue dans Lumen"
LangString T_WILLKOMMEN_TEXT ${LANG_FRENCH} "Lumen est un navigateur protégé avec un journal, la Bible et de nombreux outils. Tes contenus restent sur ce PC.$\r$\n$\r$\nLumen est installé pour tous les comptes de ce PC. Au premier démarrage, tu le configures en quelques étapes.$\r$\n$\r$\nConseil : utilise un compte standard. Ta personne de confiance garde le compte administrateur."
LangString T_STARTEN ${LANG_FRENCH} "Démarrer Lumen maintenant"
LangString T_BIT ${LANG_FRENCH} "Lumen a besoin d’un Windows 64 bits (Windows 10 ou 11)."
LangString T_BESCHREIBUNG ${LANG_FRENCH} "Le navigateur qui est de ton côté."
LangString T_GESCHUETZT ${LANG_FRENCH} "Lumen est protégé et ne peut pas être retiré ici.$\r$\n$\r$\nVoici comment faire : dans Lumen, fais la demande sous Réglages, « Retirer Lumen ». Après 24 heures, tu la confirmes encore une fois et ta personne de confiance l’accepte avec son code. Lumen se retire alors lui-même. Ta personne de confiance peut aussi lever la protection dans les réglages."
LangString T_WILLKOMMEN ${LANG_ITALIAN} "Benvenuto in Lumen"
LangString T_WILLKOMMEN_TEXT ${LANG_ITALIAN} "Lumen è un browser protetto con diario, Bibbia e molti strumenti. I tuoi contenuti restano su questo PC.$\r$\n$\r$\nLumen viene installato per tutti gli account di questo PC. Al primo avvio lo configuri in pochi passaggi.$\r$\n$\r$\nConsiglio: usa un account standard. L’account amministratore lo tiene la tua persona di fiducia."
LangString T_STARTEN ${LANG_ITALIAN} "Avvia Lumen adesso"
LangString T_BIT ${LANG_ITALIAN} "Lumen richiede Windows a 64 bit (Windows 10 o 11)."
LangString T_BESCHREIBUNG ${LANG_ITALIAN} "Il browser che sta dalla tua parte."
LangString T_GESCHUETZT ${LANG_ITALIAN} "Lumen è protetto e non si può rimuovere da qui.$\r$\n$\r$\nEcco come fare: in Lumen, fai la richiesta in Impostazioni, «Rimuovi Lumen». Dopo 24 ore la confermi di nuovo e la tua persona di fiducia la approva con il suo codice. Poi Lumen si rimuove da solo. La tua persona di fiducia può anche togliere la protezione nelle impostazioni."

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "$(T_BIT)"
    Abort
  ${EndIf}
  SetRegView 64
FunctionEnd

; Lumen im Konto der angemeldeten Person starten, nicht mit den Rechten des Installationsprogramms
Function StarteLumen
  Exec '"$WINDIR\explorer.exe" "$INSTDIR\Lumen.exe"'
FunctionEnd

; Laufendes Lumen aus dem Programmordner beenden (der Wächter läuft aus einer eigenen Kopie und bleibt)
!macro LumenBeenden
  nsExec::Exec `"$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -NonInteractive -Command "Get-Process -Name Lumen -ErrorAction SilentlyContinue | Where-Object { $$_.Path -and $$_.Path.StartsWith('$INSTDIR\', [StringComparison]::OrdinalIgnoreCase) } | Stop-Process -Force"`
  Pop $0
  Sleep 1500
!macroend

Section "Lumen"
  SetShellVarContext all
  !insertmacro LumenBeenden
  ; alte Dateien entfernen, damit nichts von früheren Versionen liegen bleibt
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  SetOutPath "$INSTDIR"
  File /r "${QUELLE}\*.*"
  WriteUninstaller "$INSTDIR\${DEINST}"

  CreateShortcut "$SMPROGRAMS\Lumen.lnk" "$INSTDIR\Lumen.exe" "" "$INSTDIR\Lumen.exe" 0
  CreateShortcut "$DESKTOP\Lumen.lnk" "$INSTDIR\Lumen.exe" "" "$INSTDIR\Lumen.exe" 0

  ; Eintrag in «Apps & Features»
  WriteRegStr HKLM "${UNINST}" "DisplayName" "Lumen"
  WriteRegStr HKLM "${UNINST}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UNINST}" "Publisher" "Lumen"
  WriteRegStr HKLM "${UNINST}" "DisplayIcon" "$INSTDIR\Lumen.exe,0"
  WriteRegStr HKLM "${UNINST}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNINST}" "UninstallString" '"$INSTDIR\${DEINST}"'
  WriteRegStr HKLM "${UNINST}" "QuietUninstallString" '"$INSTDIR\${DEINST}" /S'
  WriteRegDWORD HKLM "${UNINST}" "NoModify" 1
  WriteRegDWORD HKLM "${UNINST}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKLM "${UNINST}" "EstimatedSize" $0

  ; Lumen als Browser anmelden (erscheint unter Einstellungen → Apps → Standard-Apps)
  WriteRegStr HKLM "Software\Classes\LumenURL" "" "Lumen-Webadresse"
  WriteRegStr HKLM "Software\Classes\LumenURL" "URL Protocol" ""
  WriteRegStr HKLM "Software\Classes\LumenURL\DefaultIcon" "" "$INSTDIR\Lumen.exe,0"
  WriteRegStr HKLM "Software\Classes\LumenURL\shell\open\command" "" '"$INSTDIR\Lumen.exe" "%1"'
  WriteRegStr HKLM "Software\Classes\LumenHTML" "" "Lumen-Dokument"
  WriteRegStr HKLM "Software\Classes\LumenHTML\DefaultIcon" "" "$INSTDIR\Lumen.exe,0"
  WriteRegStr HKLM "Software\Classes\LumenHTML\shell\open\command" "" '"$INSTDIR\Lumen.exe" "%1"'
  WriteRegStr HKLM "${CLIENT}" "" "Lumen"
  WriteRegStr HKLM "${CLIENT}\DefaultIcon" "" "$INSTDIR\Lumen.exe,0"
  WriteRegStr HKLM "${CLIENT}\shell\open\command" "" '"$INSTDIR\Lumen.exe"'
  WriteRegStr HKLM "${CLIENT}\Capabilities" "ApplicationName" "Lumen"
  WriteRegStr HKLM "${CLIENT}\Capabilities" "ApplicationDescription" "$(T_BESCHREIBUNG)"
  WriteRegStr HKLM "${CLIENT}\Capabilities" "ApplicationIcon" "$INSTDIR\Lumen.exe,0"
  WriteRegStr HKLM "${CLIENT}\Capabilities\URLAssociations" "http" "LumenURL"
  WriteRegStr HKLM "${CLIENT}\Capabilities\URLAssociations" "https" "LumenURL"
  WriteRegStr HKLM "${CLIENT}\Capabilities\FileAssociations" ".htm" "LumenHTML"
  WriteRegStr HKLM "${CLIENT}\Capabilities\FileAssociations" ".html" "LumenHTML"
  WriteRegStr HKLM "${CLIENT}\Capabilities\StartMenu" "StartMenuInternet" "Lumen"
  WriteRegStr HKLM "Software\RegisteredApplications" "Lumen" "${CLIENT}\Capabilities"
  ; Windows über die neue Anmeldung informieren
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

Function un.onInit
  SetRegView 64
  ; Ist der Schutz eingerichtet, entfernt nur der Wächter Lumen (nach dem Antrag mit Code der Vertrauensperson)
  ReadEnvStr $1 "ProgramData"
  ${GetParameters} $0
  ClearErrors
  ${GetOptions} $0 "/LUMENFREIGABE" $2
  ${If} ${Errors}
  ${AndIf} ${FileExists} "$1\Lumen\settings.json"
    MessageBox MB_ICONINFORMATION "$(T_GESCHUETZT)"
    Abort
  ${EndIf}
FunctionEnd

Section "Uninstall"
  SetShellVarContext all
  !insertmacro LumenBeenden
  Delete "$SMPROGRAMS\Lumen.lnk"
  Delete "$DESKTOP\Lumen.lnk"
  DeleteRegKey HKLM "${UNINST}"
  DeleteRegKey HKLM "${CLIENT}"
  DeleteRegKey HKLM "Software\Classes\LumenURL"
  DeleteRegKey HKLM "Software\Classes\LumenHTML"
  DeleteRegValue HKLM "Software\RegisteredApplications" "Lumen"
  RMDir /r "$INSTDIR"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
