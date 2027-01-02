# 正式版與 locked 測試版

GitHub Pages 使用 `.github/workflows/pages.yml` 發布同一份網站產物：

- 網站根目錄永遠來自 `main`。
- 測試子目錄永遠來自 `locked`，路徑見 `scripts/pages-preview.json`。
- 推送任一分支或手動執行工作流程，會重新發布兩個版本。
- 正式網站不放測試版連結；測試入口加入 noindex。
- 測試網址不需要密碼。儲存庫及工作流程公開，因此路徑不是存取保護。

部署腳本使用 `main` 上的版本。`locked` 推送只觸發通知工作流程，再由預設分支上的發布流程重新讀取兩個分支；部署始終從 main 執行，不需要開放 locked 部署正式環境，也不執行 locked 的通知輸出。兩個分支保留相同的部署檔。更改部署腳本時先更新 `main`。

首次啟用時，擁有者須在 Settings → Pages → Source 選擇 GitHub Actions，再執行 Publish main and locked preview。工作流程會先確認部署來源，設定未完成時不發布，保留目前正式站。以後推送 main 或 locked 即會自動更新對應版本，不必重做設定。

## 存檔隔離

正式版的資料庫、設定、舊存檔與通訊名稱不變。部署時只在測試版的產物複本調整 IndexedDB、BroadcastChannel、sessionStorage 與 localStorage 名稱，再依測試版的建置腳本重建 runtime 與版本網址。這些部署調整不寫回任何來源分支。測試版清空紀錄不會清掉正式版存檔。

若未來重構存檔模組，更新 `scripts/build-pages-site.cjs` 及隔離測試。隔離規則無法匹配時部署會失敗，保留目前線上的版本，不會發布混合產物。

## 本機驗證

```sh
node scripts/build-pages-site.cjs /path/to/main /path/to/locked /path/to/new-output
```

正式與測試版必須同時部署，不能只上傳測試資料夾，否則會覆蓋正式網站。不要將 Pages 的來源切成 locked。
