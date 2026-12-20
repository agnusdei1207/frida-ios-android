# S7 (SM-G930S)

- 문서: [s7-g930s.md](s7-g930s.md)
- 상태: 다운로드 모드 `detect`/PIT 확인 완료. TWRP 플래시는 아직.
- 파일: `files/`에 TWRP tar/img와 Magisk zip을 둔다. Git에는 추적하지 않는다(`.gitignore`).
- 현재 파일: `files/twrp-3.3.1-0-herolte.img.tar`, `files/recovery.img`, `files/Magisk-v20.4.zip`
- 플래시 전: `cd files` 후 `heimdall detect --verbose` → `heimdall flash --RECOVERY recovery.img --verbose`
