# CSV 輸出規格
兩表均用 Python 標準函式庫 csv，encoding="utf-8-sig"、newline=""、lineterminator="\r\n"；不依賴 artifact-tool 或 Excel 套件。每個欄位由 csv.writer 正確跳脫，禁止手動拼接逗號。文字若以 =、+、-、@ 或控制字元起始，作為文字安全輸出（加單引號），避免試算表公式執行。保留原始學生紀錄，更新另存。檢查 BOM、CRLF、欄數、唯一編號及讀回中文。學生表固定7欄，技術表固定9欄，依模板表頭。學生表不放技術代碼或證據欄。Excel 儲存選 CSV UTF-8（逗號分隔）；若顯示異常，以資料匯入選 UTF-8 與逗號。CSV 不支援下拉選單或格式。
