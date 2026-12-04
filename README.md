# 一起交差｜前端互動原型

期末分工救援站的原生 HTML、CSS、JavaScript 前端原型。此階段使用瀏覽器 `localStorage` 模擬 Firebase 資料服務，不會連接 Firebase、Gemini API、電子郵件服務或推播服務。

## 本機預覽

直接以瀏覽器開啟 `index.html`，或在此資料夾啟動任何靜態 HTTP 伺服器。無需安裝套件或建置工具。

## 發布至 GitHub Pages

此 repository 尚未啟用 GitHub Pages。Repository 管理者需先到 **Settings → Pages**，將 **Build and deployment** 的來源設為 **GitHub Actions**；接著到 **Actions → Deploy static site to GitHub Pages → Run workflow** 手動啟動部署。部署完成後，Pages 網址會顯示在 workflow 執行結果中。

## 示範操作

- 初次開啟會進入已登入的組長示範空間。
- 左下角切換按鈕可輪流切換示範成員，並檢查不同角色權限。
- 可操作總覽、任務、新增任務、討論提案／審核／發布、收件確認、出席回覆、通知中心、團隊設定、通知偏好及 Gemini 草稿模擬。
- 團隊設定頁的「重設範例資料」會將本機資料恢復到初始範例。

## 專案檔案

- `index.html`：應用程式入口。
- `styles.css`：視覺樣式與 RWD 斷點。
- `src/app.js`：畫面、操作流程及前端狀態呈現。
- `src/data.js`：本機模擬資料層；日後可由 Firebase 實作替換。
- `期末分工救援站_最終系統規格書.md`：系統需求、資料模型、架構及驗收規格。
- `一起交差_系統開發需求定義書.pdf`：需求定義文件。

正式版串接時，Firebase Authentication、Cloud Firestore、Cloud Functions／Scheduler、Web Push 與 Gemini 需在資料層和服務層實作；GitHub Pages 只負責提供靜態前端。
