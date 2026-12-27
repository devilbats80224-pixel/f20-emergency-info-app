# 緊急應變資訊整合系統（獨立單檔工具）

來源：原 LYWU 入口主線 705866f6d8a887d301d3ecd13ff5c8558a97aa25 的 f20-emergency-info-app/index.single.html（入口實際使用版，含 IndexedDB 上傳內容）。兩個獨立入口使用同一份自含 HTML，保存舊有同來源 LocalStorage/IndexedDB、匯入匯出及自訂分頁。預設不包含實際資料或來源；使用者自行配置的內容留在自己的瀏覽器。新單檔下載可離線開啟，但外部網頁仍需其本身的網路。只提供介面操作，不是現場應變指引。

預定部署：GitHub Pages，需同版 CI 綠燈與實際驗收。舊入口保留。SOP 位於 site/sop/，現行圖示採用真正公開預設與實際設定匯出／匯入；下列早期合成測試紀錄僅為歷史回歸。早期驗證來源：GitHub Actions run 52090183232、head f8abb3eb2322c079b2f821c497a01931f12d56f7、artifact 17968263032（ZIP SHA256 dd61ddef747e50a282b557520663c0b95d1d2ecad3c494e6186034fc9fc50f4c）。僅公開合成圖片；無實際作業資料。

手機實測：GitHub Actions run 52096276579、head 40d06dc7c1b45128f3559451f36eb69ad868a299、macOS Intel / iPhone 13 WebKit、artifact 17969934372（ZIP SHA256 13fcbdf9baf382b9c01848c72d47c8726f3bdf2ef9fe38712c6d26088208316f），四張實際合成截圖；既有三張桌面實測原圖保留，各步以紅框標註。

圖文 SOP：原始桌面與手機合成實測 PNG 不變；以實際截圖像素範圍裁切並以 5px 紅框標註各自操作項目。電腦操作／手機操作直接顯示，手機 375、390、430px 寬度以實際 WebKit 驗證裁切、紅框位置、厚度、可讀尺寸和整頁無橫向溢出；完整原圖可另開。

手機相容性驗收：實際 Playwright iPhone WebKit 與 Android Pixel Chromium 模擬裝置，沿用完整操作測試，另外在 320、375、390、430px 直向及 844×390 橫向實際操作，確認頁面、對話框、圖片或表格內部捲動；清楚區分裝置模擬與實體手機。
