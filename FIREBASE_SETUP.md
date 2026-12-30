# Firebase 실시간 공동 편집 5분 설정 가이드

이 프로젝트를 여러 임원진이 **실시간으로 동시에 수정·공유**할 수 있게 하려면 무료 **Firebase Firestore**만 한 번 연결하면 됩니다. (구글 계정만 있으면 신용카드 등록 없이 무료 플랜으로 충분합니다.)

---

## 1단계: Firebase 프로젝트 & Firestore 만들기

1. [Firebase 콘솔](https://console.firebase.google.com/)에 구글 계정으로 로그인합니다.
2. **프로젝트 만들기** 클릭 → 프로젝트 이름(예: `mgm-workspace`) 입력 → Google 애널리틱스는 꺼도 됩니다 → **프로젝트 만들기** 완료.
3. 왼쪽 메뉴에서 **빌드(Build) → Firestore Database** 클릭 → **데이터베이스 만들기** 클릭.
4. 위치는 `asia-northeast3 (Seoul)` 선택 → 보안 규칙은 **프로덕션 모드에서 시작** 선택 → **만들기**.

---

## 2단계: Firestore 보안 규칙 적용 (복사·붙여넣기)

Firestore 화면 상단의 **규칙(Rules)** 탭을 클릭하고, 기존 내용을 아래 규칙으로 교체한 뒤 **게시(Publish)**를 누르세요.

```rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 지정된 임원진 워크스페이스 하위 문서만 허용
    match /workspaces/02e9691e49ac85cfe90b1f34cf5168bb17a149e69a31330172668f06f38dd973/{document=**} {
      allow read, write: if true;
    }

    // 그 외 모든 경로 차단
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

> 참고: 앱은 비밀번호 잠금이 해제된 뒤에만 위 경로로 Firestore에 연결합니다.

---

## 3단계: 웹 앱 등록 및 설정값 복사

1. Firebase 콘솔 왼쪽 상단의 톱니바퀴(⚙️) → **프로젝트 설정** 클릭.
2. 아래로 내려 **내 앱** 섹션에서 **`</>` (웹)** 아이콘 클릭.
3. 앱 닉네임(예: `mgm-web`) 입력 → **앱 등록** 클릭.
4. 화면에 나오는 `firebaseConfig` 객체 값을 복사합니다.

---

## 4단계: `firebase-config.js`에 붙여넣기

이 프로젝트의 `firebase-config.js` 파일을 열고 복사한 값을 그대로 채워 넣습니다:

```js
window.MGM_FIREBASE_CONFIG = {
  apiKey: "AIzaSy...",
  authDomain: "mgm-workspace-xxxxx.firebaseapp.com",
  projectId: "mgm-workspace-xxxxx",
  storageBucket: "mgm-workspace-xxxxx.firebasestorage.app",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};
```

> 참고: Firebase 웹 설정의 `apiKey`는 클라이언트 식별용 공개 값이며, 실제 보안은 위 2단계의 Firestore 보안 규칙과 저장소 비공개(Netlify + Private Repo)로 관리합니다.

---

## 5단계: 저장 및 배포 반영

설정을 저장한 뒤 GitHub(또는 Netlify)에 반영하면 끝입니다!

```bash
git add firebase-config.js
git commit -m "Connect Firebase Firestore for real-time sync"
git push origin main
```

### 연결 확인 방법
- 사이트에 접속해 비밀번호를 입력하고 들어가면 오른쪽 상단에 **`● 실시간 동기화됨`**과 **`● N명 접속 중`** 배지가 표시됩니다.
- 브라우저 창 2개를 나란히 띄워 한쪽에서 체크박스를 누르거나 텍스트를 수정하면 **1초 이내에 다른 창에도 자동 반영**됩니다.
