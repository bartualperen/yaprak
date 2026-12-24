Unicode true
!include MUI2.nsh
Name "Günce"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\Yaprak"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64
BrandingText "Günce 1.2"
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Yaprak.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Günce'yi aç"
!define UK "Software\Microsoft\Windows\CurrentVersion\Uninstall\Yaprak"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Turkish"
!macro KAPAT
 nsExec::Exec 'taskkill /IM Yaprak.exe'
 Sleep 1200
 nsExec::Exec 'taskkill /F /IM Yaprak.exe'
 Sleep 400
!macroend
Section
 !insertmacro KAPAT
 RMDir /r "$INSTDIR\resources"
 SetOutPath "$INSTDIR"
 File /r "${SRC}/*"
 WriteUninstaller "$INSTDIR\Kaldir.exe"
 ; 1.1 ve öncesinin adı Yaprak'tı; eski kısayollar yenisiyle değişir
 Delete "$SMPROGRAMS\Yaprak.lnk"
 Delete "$DESKTOP\Yaprak.lnk"
 CreateShortcut "$SMPROGRAMS\Günce.lnk" "$INSTDIR\Yaprak.exe"
 CreateShortcut "$DESKTOP\Günce.lnk" "$INSTDIR\Yaprak.exe"
 WriteRegStr HKCU "${UK}" "DisplayName" "Günce"
 WriteRegStr HKCU "${UK}" "DisplayVersion" "1.2.0"
 WriteRegStr HKCU "${UK}" "DisplayIcon" "$INSTDIR\Yaprak.exe"
 WriteRegStr HKCU "${UK}" "UninstallString" '"$INSTDIR\Kaldir.exe"'
 WriteRegDWORD HKCU "${UK}" "NoModify" 1
 WriteRegDWORD HKCU "${UK}" "NoRepair" 1
SectionEnd
; Kayıtlar %APPDATA%\Yaprak içinde kalır, kaldırma onlara dokunmaz.
Section "Uninstall"
 !insertmacro KAPAT
 Delete "$SMPROGRAMS\Günce.lnk"
 Delete "$DESKTOP\Günce.lnk"
 DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "app.yaprak"
 DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "electron.app.Yaprak"
 DeleteRegKey HKCU "${UK}"
 SetOutPath "$TEMP"
 RMDir /r "$LOCALAPPDATA\Programs\Yaprak"
SectionEnd
