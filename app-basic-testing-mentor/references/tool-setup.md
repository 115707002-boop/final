# 工具準備與安裝引導

1. 檢查目前 Agent 提供的工具清單與連線狀態；僅在學生授權的本機或已部署 APP 進行正常使用流程。確認網址、現有 Firebase 專案與本人測試帳號，使用虛構資料。
2. Chrome：若有瀏覽器操作工具，確認能開啟指定 APP 頁面；僅能讀取分頁不等於能點擊。若缺少操作能力，請學生開啟 Agent 的 Plugins/工具設定，查找官方 Chrome 整合，依該版本官方說明安裝、連線並允許指定 APP 網站。無法確認官方整合名稱或來源時，請學生提供工具畫面，不猜測商店連結或指令。可跳過，改由學生操作 Chrome。
3. Firebase：檢查是否有 Firebase Plugin 或已設定的官方 Firebase MCP 整合，確認支援的唯讀操作、登入狀態與專案識別。缺少時，詢問是否需要安裝引導；依 Agent 官方工具設定與 Firebase 官方文件進行，不自行安裝 CLI/npm 或要求私密金鑰。官方入口：https://firebase.google.com/docs/ai-assistance/mcp-server 。若環境不支援或學生跳過，使用 https://console.firebase.google.com/ 由學生親自查看測試資料。
4. 安裝與連線均須學生明確同意；完成後以無副作用的讀取確認工具可用。登入、OAuth、MFA、密碼均由學生親自操作，不要求貼上憑證或截取敏感內容。
5. 不要求另建測試環境，可直接使用本人有權操作的現有 APP 與 Firebase。正常寫入僅限經同意的本人虛構測試紀錄；修改或刪除前核對紀錄識別，避免影響真實資料。Firebase 工具以唯讀確認為主，不變更規則、不繞過登入、不探測第三方。無法安全執行的個別案例標記 BLOCKED，繼續其他案例。
6. 不安裝 Playwright、Firebase Emulator 或其他測試套件。工具無法使用不影響人工測試；如 APP 本身無法啟動，先做靜態檢核，執行項目標記 BLOCKED。
