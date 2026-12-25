# 루팅 기록

기기별 루팅/커스텀 리커버리 진행 기록. 현재 진행 중인 문서와 이전 기기 기록을 구분해 둔다.

- [S7 (SM-G930S)](s7/s7-g930s.md) — 현재 진행 중. Exynos herolte/herolteskt, android 8.0.0, Knox 3.1/TIMA 3.3.0. 도구/연결/PIT 확인까지만 완료.
- [S8 (SM-G950N)](s8/s8.md) — 이전 기록. Exynos dreamlte, Windows/Odin 기준. S7에 그대로 적용하지 말 것.

## 공통 원칙

- 자기 소유 또는 명시적으로 허가받은 기기에서만 진행한다.
- 모델/코드네임/CSC/빌드 번호를 먼저 확인한다. 비슷한 이름의 다른 모델 파일을 섞지 않는다.
- 플래시는 복구 경로를 확보한 뒤 진행한다. `--repartition`, NAND erase는 쓰지 않는다.
- S7은 Exynos herolte 계열, S8은 Exynos dreamlte 계열이다. 파일과 도구를 섞지 않는다.
