; 安装/卸载时保护用户数据
; 安装：写入安装标记，程序据此把数据放到 %APPDATA%\SodiumPet（不会被覆盖安装清掉）
!macro customInstall
  FileOpen $0 "${INSTDIR}\installed.marker" w
  FileWrite $0 "installed"
  FileClose $0
!macroend

; 卸载：先备份 data/save 到临时目录？这里保持简单——数据本来就在 %APPDATA%，安装目录里即使残留也不影响
!macro customUnInstall
!macroend
