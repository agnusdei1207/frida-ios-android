# iOS 15.8.8 — TrollStore와 Dopamine 탈옥

대상 기기: iPhone 7 등 iOS 15.8.8을 지원하는 기기

이 폴더는 iOS 버전 하나를 다룹니다. 다른 버전은 이 안에 버전 이름의 영어 하위 폴더로 따로 만듭니다. 현재 문서는 15.8.8 한 개입니다. 원문은 이 글입니다: https://velog.io/@agnusdei1207/iOS-15.8.8-TrollStore-%EC%84%A4%EC%B9%98-%EB%B0%8F-Dopamine-%ED%83%88%EC%98%A5-%EC%A0%84%EC%B2%B4-%EA%B0%80%EC%9D%B4%EB%93%9C (2026년 11월 28일)

구성은 두 부분입니다. 1부는 Windows PC에서 TrollStore를 설치하고 Persistence Helper로 재부팅 후에도 유지되게 합니다. 2부는 기기에서 Dopamine을 설치해 탈옥하고 Sileo와 트윅 환경을 갖춥니다. 탈옥이 필요 없고 TrollStore만 원하면 1부까지만 해도 되고, 재부팅 후에도 TrollStore는 유지됩니다.

## 준비물

- Windows PC와 USB 데이터 케이블
- Windows용 iTunes: https://support.apple.com/ko-kr/106372
- TrollRestore: https://github.com/JJTech0130/TrollRestore/releases
- Dopamine .tipa: https://github.com/opa334/Dopamine/releases — 15.8.8은 2.5 Beta4
- 참고 영상: http://www.youtube.com/watch?v=Xd-J2CgAz_s

1부에 별도 Python 설치는 필요하지 않습니다.

## 1부. PC 준비와 TrollStore 설치

1. iTunes를 설치하고 Apple 모바일 기기 드라이버가 제대로 잡히도록 PC를 재부팅합니다. 확인: iTunes가 오류 없이 열립니다.
2. Windows 보안 → 바이러스 및 위협 방지 → 설정 관리로 가서 실시간 보호를 잠시 끕니다. 확인: 실시간 보호가 끔으로 표시. TrollRestore.exe가 윈도우에서 무반응이면 이 항목을 다시 확인합니다.
3. 최신 릴리스의 Assets에서 Windows용 TrollRestore.exe를 받습니다. 확인: 다운로드 폴더에 파일이 남아 있고 백신에 의해 삭제되거나 격리되지 않았습니다.

기기에서:

4. 설정 → 상단 이름/Apple ID → 나의 찾기로 들어가 나의 찾기를 끕니다. 확인: 꺼짐 상태. 켜져 있으면 다음 단계에서 오류가 납니다.
5. USB로 연결하고 기기 화면에서 신뢰를 누른 뒤 기기 암호를 입력합니다. 확인: iTunes나 탐색기에서 기기가 인식됩니다.
6. TrollRestore.exe를 실행하고 기기가 인식될 때까지 기다립니다. 교체할 시스템 앱 이름을 물으면 Tips를 입력하고 Enter. 완료되면 기기가 자동 재부팅되고 Tips가 TrollStore Helper로 바뀝니다. 콘솔에 완료 메시지가 뜨면 Enter로 창을 닫습니다. 확인: 오류 없이 재부팅되면 성공입니다.

## 2부. TrollStore 설치와 영속성 도우미

7. 기기가 Wi-Fi에 연결되었는지 확인하고 Tips 앱을 실행합니다. Install TrollStore 버튼을 누르면 리스프링됩니다. 확인: 잠금 해제 후 홈 화면에 TrollStore 아이콘이 생겼습니다.
8. TrollStore를 실행합니다. 첫 실행 때 ldid가 자동 설치됩니다. 하단 메뉴에서 Settings → Install Persistence Helper를 누르고 목록에서 Tips를 선택합니다. 이제 Tips가 Persistence Helper 역할을 해서 전원을 끄거나 배터리가 완전히 방전된 뒤 다시 켜도 TrollStore가 유지됩니다. 확인: 완전히 껐다 켠 뒤 TrollStore와 Settings가 정상 동작합니다.
9. 원상복구: PC 실시간 보호를 다시 켜고, 기기에서 나의 찾기를 다시 켭니다. 확인: 둘 다 활성화 상태입니다.

## 3부. Dopamine 설치와 탈옥

10. 기기 Safari에서 https://github.com/opa334/Dopamine/releases 에 접속합니다. 15.8.8을 지원하는 릴리스(Dopamine 2.5 Beta4)의 Assets에서 Dopamine.tipa를 받습니다. 확인: Safari 다운로드 목록에서 완료.
설치가 어려우면 Dopamine 앱 상단의 + → URL 입력창에 아래를 붙여넣어 설치합니다.

```text
https://github.com/opa334/Dopamine/releases/download/2.5b4/Dopamine.tipa
```

11. TrollStore에서 우상단 + 를 누르고 Install을 선택합니다. 파일 앱 → Downloads(또는 나의 iPhone/나의 iPad → Downloads)에서 Dopamine.tipa를 고르고 Install. 확인: 홈 화면에 Dopamine 아이콘이 생겼습니다.
12. Dopamine을 실행하고 Jailbreak을 누릅니다. 패키지 매니저 선택 화면에서 Sileo를 고르고 Continue. sudo 암호 설정 창이 나오면 비밀번호를(영문자 사용 권장) 입력하고 Set. 완료되면 기기가 재부팅되고 홈 화면에 Sileo 아이콘이 생깁니다. 확인: Sileo를 열어 15.8.8 환경으로 정상 진입되는지 확인합니다.
Sileo 아이콘이 보이지 않을 때: 기기를 완전히 껐다 켠 뒤 Dopamine에서 다시 Jailbreak을 실행하거나, TrollStore → Settings → Rebuild Icon Cache를 눌러 아이콘 캐시를 재구축합니다.

## 4부. Sileo 업데이트와 트윅 환경

13. Sileo에서 하단 Sources를 당겨 새로고침합니다. 업데이트가 표시되면 Upgrade All → Confirm. 확인: 업데이트 후 Sileo가 정상 실행됩니다.
14. Search에서 ElleKit을 검색해 Get을 누르고 큐에 추가합니다. PreferenceLoader도 검색해 Get을 누르고 큐에 추가합니다. 하단 큐 막대를 눌러 Confirm으로 두 패키지를 함께 설치합니다. 그다음 Reboot Device를 누릅니다. 이건 전원이 완전히 꺼지는 것이 아니라 빠른 유저스페이스 리부트입니다. 확인: 리부트 후 Sileo가 정상적으로 열립니다.
15. 선택 사항: Sileo 검색에서 무료 트윅 Cylinder Reborn을 검색해 Get → 큐 → Confirm 순서로 설치한 뒤 Restart SpringBoard를 누릅니다. 확인: SpringBoard 재시작 후 트윅 효과가 적용되고 설정 앱 하단에도 트윅 메뉴가 표시되면 완료입니다.

## 5부. 탈옥 해제와 순정 복구

16. Dopamine을 열고 Settings → Remove Jailbreak → Continue. 기기가 재부팅되며 탈옥 환경과 Sileo가 완전히 제거됩니다. 이후 Dopamine 아이콘을 길게 눌러 삭제할 수 있고 TrollStore는 그대로 유지됩니다. 확인: 재부팅 후 Sileo와 트윅 설정이 사라지고 TrollStore만 정상 동작합니다.

## 참고

- 버전 짝이 중요합니다. Dopamine 빌드는 지원 iOS 범위가 정해져 있으니 받는 릴리스의 릴리스 노트를 확인하세요. 이 문서의 2.5 Beta4는 원문에서 15.8.8과 짝지은 버전입니다.
- TrollStore는 시스템 앱(Tips)을 교체하는 방식이라 작업 중 나의 찾기를 꺼야 합니다.
- 이 폴더는 15.8.8 전용입니다. 다른 iOS 버전은 여기에 새 폴더를 만들고 그 버전의 절차를 따로 쓰세요. 이 문서를 그대로 복사해 버전만 바꾸지 마세요.
- 본인 기기와 계정에서 분석 목적으로만 사용합니다.