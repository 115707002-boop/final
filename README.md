# 一起交差｜小組協作空間

以原生 HTML、CSS、JavaScript 建立的協作網站，沿用 TEAMSPACE Firebase 專案 `teamspace-188d5`。

## 目前功能

- Google 登入／登出使用 Firebase Authentication。
- 登入後以 Firebase UID 讀取個人團隊索引，並即時監聽團隊成員與任務。
- 可建立團隊、用邀請碼加入團隊、切換團隊、修改團隊名稱及換發邀請碼。
- 任務可新增、修改、刪除及更新狀態；任務與團隊資料存在 Firestore `groups/{groupId}` 結構中。
- 會議、站內通知、通知偏好與 Gemini 草稿仍是 UID 專屬的瀏覽器本機資料，尚未同步至 Firestore 或外部服務。

## 本機執行

在專案根目錄執行：

```powershell
python -m http.server 8000
```

瀏覽器開啟 <http://localhost:8000>。Google OAuth 的 Firebase 授權網域需包含 `localhost`。

若電腦沒有 Python，可用 Node.js 內建 HTTP 模組啟動同一網站：

```powershell
node dev-server.js
```

## Firestore 安全規則

`firestore.rules` 沿用目前資料庫的 `groups`、`members`、`tasks`、`inviteCodes` 與 `users/{uid}/groups` 路徑；`firebase.json` 和 `.firebaserc` 指向既有 TEAMSPACE 專案。規則須發布至 Firebase Console 或使用已登入的 Firebase CLI 後，團隊／任務 CRUD 才能由前端正常使用。

使用 CLI 發布規則：

```powershell
firebase deploy --only firestore:rules --project teamspace-188d5
```

## 專案檔案

- `index.html`：載入 Firebase compat SDK 與前端程式。
- `styles.css`：網站樣式與響應式版面。
- `src/firebase-auth.js`：TEAMSPACE Firebase 初始化、Google 登入及登出。
- `src/data.js`：Firestore 團隊／任務資料層及 UID 專屬本機偏好資料。
- `src/app.js`：頁面呈現、表單及操作流程。
- `firestore.rules`：Firestore 權限規則草案。
- `期末分工救援站_最終系統規格書.md`、`一起交差_系統開發需求定義書.pdf`：產品需求與系統規格。
