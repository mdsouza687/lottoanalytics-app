; Fecha o LottoAnalytics aberto antes de instalar (30/12/2026).
; O electron-builder inclui este arquivo sozinho (build/installer.nsh), aqui no computador e no release automático.
;
; Por que existe: com o programa aberto, o instalador não o fechava e parava em "Não é possível fechar o LottoAnalytics".
; São dois defeitos do electron-builder 24.13.3 (templates/nsis):
;   1) a busca do programa aberto chama "%SYSTEMROOT%\System32\cmd.exe", mas o nsExec não troca %SYSTEMROOT% pelo caminho:
;      o comando nem começa (devolve "error") e o instalador entende que não há nada aberto;
;   2) na instalação para todos os usuários (Arquivos de Programas) quem instala é a segunda cópia, já com permissão de
;      administrador, e nela a verificação é pulada (installSection.nsh: ifNot UAC_IsInnerInstance).
; O desinstalador da versão que já está no computador tem o mesmo defeito 1, então quem precisa fechar é o instalador novo,
; ANTES de chamar esse desinstalador.

; _ERR = 0: está aberto. Só para mim: programas desta conta do Windows; para todos: de qualquer conta.
!macro laProcurar _ERR
  ${if} $installMode == "all"
    nsExec::Exec /TIMEOUT=20000 `"$SYSDIR\cmd.exe" /c tasklist /FI "IMAGENAME eq ${APP_EXECUTABLE_FILENAME}" /FO csv | "$SYSDIR\find.exe" "${APP_EXECUTABLE_FILENAME}"`
  ${else}
    nsExec::Exec /TIMEOUT=20000 `"$SYSDIR\cmd.exe" /c tasklist /FI "USERNAME eq %USERNAME%" /FI "IMAGENAME eq ${APP_EXECUTABLE_FILENAME}" /FO csv | "$SYSDIR\find.exe" "${APP_EXECUTABLE_FILENAME}"`
  ${endif}
  Pop ${_ERR}
!macroend

; _COMO = "" pede para fechar, como clicar no X; "/f" encerra à força.
!macro laFechar _COMO
  ${if} $installMode == "all"
    nsExec::Exec /TIMEOUT=20000 `"$SYSDIR\cmd.exe" /c taskkill ${_COMO} /im "${APP_EXECUTABLE_FILENAME}"`
  ${else}
    nsExec::Exec /TIMEOUT=20000 `"$SYSDIR\cmd.exe" /c taskkill ${_COMO} /im "${APP_EXECUTABLE_FILENAME}" /fi "USERNAME eq %USERNAME%"`
  ${endif}
  Pop $R0
!macroend

; Usada no lugar da verificação original, no instalador e no desinstalador.
!macro customCheckAppRunning
  Push $R0
  Push $R1
  ${if} ${isUpdated}
    Sleep 300 ; atualização automática: o programa já está saindo sozinho
  ${endif}
  !insertmacro laProcurar $R0
  ${if} $R0 == 0
    ${ifNot} ${isUpdated}
      MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "$(appRunning)" /SD IDOK IDOK +2
      Quit
    ${endif}
    DetailPrint `Closing running "${PRODUCT_NAME}"...`
    !insertmacro laFechar ""
    StrCpy $R1 0
    ${do}
      Sleep 500
      !insertmacro laProcurar $R0
      ${if} $R0 != 0
        ${exitdo}
      ${endif}
      IntOp $R1 $R1 + 1
      ${if} $R1 > 5 ; não saiu em uns 3 segundos
        !insertmacro laFechar "/f"
      ${endif}
      ${if} $R1 > 15
        MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(appCannotBeClosed)" /SD IDCANCEL IDRETRY +2
        Quit
        StrCpy $R1 5
      ${endif}
    ${loop}
    Sleep 700 ; o Windows leva um instante para soltar os arquivos
  ${endif}
  Pop $R1
  Pop $R0
!macroend

; Defeito 2: verifica ao clicar em "Instalar", nas duas cópias do instalador.
!macro customPageAfterChangeDir
  !ifdef MUI_PAGE_CUSTOMFUNCTION_PRE
    !undef MUI_PAGE_CUSTOMFUNCTION_PRE
  !endif
  !define MUI_PAGE_CUSTOMFUNCTION_PRE laAntesDeInstalar
  Function laAntesDeInstalar
    !ifdef allowToChangeInstallationDirectory
      Call instFilesPre
    !endif
    !insertmacro customCheckAppRunning
  FunctionEnd
!macroend

; O mesmo na instalação silenciosa (/S), que não passa pelas telas.
!macro customInit
  ${if} ${Silent}
  ${andIf} ${UAC_IsInnerInstance}
    !insertmacro customCheckAppRunning
  ${endif}
!macroend
