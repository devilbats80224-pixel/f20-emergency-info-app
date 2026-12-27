# 緊急應變資訊整合系統（獨立單檔工具）

來源：原 LYWU 入口主線 705866f6d8a887d301d3ecd13ff5c8558a97aa25 的 f20-emergency-info-app/index.single.html（入口實際使用版，含 IndexedDB 上傳內容）。兩個獨立入口使用同一份自含 HTML，保存舊有同來源 LocalStorage/IndexedDB、匯入匯出及自訂分頁。預設不包含實際資料或來源；使用者自行配置的內容留在自己的瀏覽器。新單檔下載可離線開啟，但外部網頁仍需其本身的網路。只提供介面操作，不是現場應變指引。

預定部署：GitHub Pages，需同版 CI 綠燈與實際驗收。舊入口保留。SOP 位於 site/sop/，合成圖文實測仍待補齊。
