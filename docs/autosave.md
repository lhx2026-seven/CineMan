# IndexedDB 自動存檔與繼續經營

## 玩家操作

首頁提示列由左至右為自動存檔 ON／OFF、請選擇你想經營的電影院、繼續經營。初次使用開關預設 OFF（已有偏好仍保留）；右側紀錄顯示為「寶宮戲院 2026年1週」，沒有紀錄則顯示尚無存檔、停用繼續經營。

本版按 runId 保留多局自動存檔。點「繼續經營」展開抽屜，點選紀錄還原；抽屜提供「清空紀錄」，確認後刪除所有存檔，保留開關偏好。ON 時新開局分派成功及設定變更會更新紀錄；OFF 停止寫入，保留原紀錄，仍可繼續經營。重新選戲院確認建立新 run，仍會重抽場地；繼續經營與同 run 重新整理則還原原有場地，不抽新場地。OFF 開新局不覆蓋先前紀錄。

存檔限同一裝置、同一瀏覽器及相同網站來源，不是帳號／雲端同步。清除網站資料會清除本機存檔。此功能不提供離線網頁快取，也不實作目前尚未定義的週進程、事件效果或財務結算。

## 儲存內容與格式

`autosave.js` 對外提供 `CinemaSave.getSettings / setEnabled / getLatest / getByRun / list / clear / save / subscribe`。資料庫 `CineMan`，版本 1：

- preferences：key 為 autoSave，保存 enabled。
- saves：key 為 runId，各局保存最新完整 checkpoint。相容舊版 latest 紀錄，列表按 runId 去重；同局再次保存時移除舊 latest 鍵。

checkpoint 含存檔版本、cinemaID／cinemaName、runId、遊戲年／週、savedAt、完整場地 allocation、地點／權屬／活化空間 property、獨家餐飲 exclusiveFood（產品名稱或 null）、表單 values、兩項預算鎖定狀態、營運頁籤、財報頁籤及影廳明細展開狀態。表單包含行政管理、一般／特殊廳票價、餐飲／商品設定、主打片及整數場次、特別場選片與價格。

讀回時檢查版本與必要欄位。場地使用已存快照，並依目前資料庫規則驗證，不依新 seed 重新生成。規則不相容、存檔損壞或讀取失敗時，繼續經營顯示錯誤及重試入口；不藉由重抽來偽裝讀檔成功。新局的場地資料成功取得後才建立新 checkpoint。

## 自動保存時機與一致性

表單 input／change、頁籤切換、影廳明細切換、預算鎖定變動會保存；進入有效的新局也保存初始場地。pref 與 checkpoint 在同一個 readwrite transaction 內讀取／寫入，每次重新檢查是否 ON，避免另一分頁切 OFF 後，舊遊戲分頁仍依快取設定寫入。

「已自動存檔」只在 transaction 完成後顯示；處理中及寫入失敗各有獨立狀態，不樂觀宣稱成功。按下一週預覽會等待當前保存工作完成。點 LOGO 則立即使用原生連結返回首頁，不等待 IndexedDB；最新快照先交給同分頁的暫存緩衝，由首頁完成寫入，仍依交易當下的 ON/OFF 設定決定是否保存。頁面隱藏／離開亦嘗試保存，但強制關閉或刷新時尚未完成的非同步 transaction 不保證完成；應以已自動存檔狀態為準。失敗時 IndexedDB 原子性保留上一筆完整 checkpoint，不會把半筆狀態當成可繼續紀錄。

以 BroadcastChannel 通知首頁紀錄與偏好變動，不支援時首頁重新取得焦點也會更新。DB 被禁止或不可用時，首頁停用繼續經營並說明原因；新遊戲仍可操作但不假裝存檔成功。開關 OFF 仍會保存開關偏好本身，不寫遊戲 checkpoint。

舊版 localStorage 草稿只作相同 run 的一次相容讀取（ON 時），之後所有遊戲設定寫入均使用 IndexedDB。舊的首頁選擇暫存鍵仍為選擇頁本身使用，不是自動存檔來源。

## 驗證

`CINEMAN_BASE_URL=http://127.0.0.1:8000 node tests/autosave-browser.cjs`（需本機靜態伺服器、Playwright、Chromium）。

已驗證 ON 保存完整配置與繼續、原場地不重抽、OFF 偏好重整保留、OFF 不覆寫、重新選戲院新 run／新配置、跨分頁 OFF 禁止寫入、320／390／1440px 首頁位置及無水平溢出，以及 IndexedDB 被禁止時的新局可操作／讀檔失敗不重抽。

另外以持久化 browser profile 實測完整關閉瀏覽器再開啟仍可讀回配置、頁籤與鎖定狀態；模擬存檔 put 寫入失敗，確認顯示失敗、沒有未處理錯誤且上一筆完整紀錄不變。既有場地與排片測試已配合非同步存檔，等 transaction 完成後才進行還原驗證。

## 獨家餐飲

每次新開局用獨立的 `exclusive-food/v1/{cinemaID}/{runId}` 亂數流，以 50% 機率抽取一種產品，再從十五種產品等機率抽選。結果與獨家餐飲售價一併保存；讀檔優先還原已保存的產品（含未抽中 null）。舊存檔缺少此欄位時，以同局種子補齊，重新整理不變；與影廳分派亂數互不影響。未抽中時隱藏商品並停用售價欄位。

`node tests/food-rules.cjs` 檢查各戲院 20,000 局的抽中率、產品分布與可重現性；`CINEMAN_BASE_URL=http://127.0.0.1:8000 node tests/food-browser.cjs` 驗證五家戲院抽中／未抽中、定價保存、重整、繼續經營與手機版無溢出。

## 遊戲進場資料載入

首頁與遊戲頁共用 `data/cinemas.js`，由原始 `data/cinemas.json` 產生，並以相同版本網址重用快取，遊戲啟動不再另發 JSON 請求。更新原始資料後執行 `node scripts/build-cinema-data.cjs`，一併提交產物。進場測試會比較產物與來源，避免漏更新。

單局還原使用 runId 直接查詢 IndexedDB（另讀舊版 latest 相容紀錄），不讀取全部存檔。偏好與單局查詢並行。轉場等待配置與還原完成才開幕；進場不等待外觀圖片解碼，圖片不會阻擋顯示配置。正常流程不顯示分派提示；真正失敗仍保留錯誤與重試。

`CINEMAN_BASE_URL=http://127.0.0.1:8000 node tests/entry-performance-browser.cjs` 刻意延遲單局查詢 1100ms，確認開幕前配置完成、沒有分派提示或額外 JSON 請求，且預載網址與實際資源版本一致。測試中的本機耗時只供開發比對，不代表正式網路速度。

### 進場修正（2026-10-20）

遊戲九個腳本整併為單一 `game-runtime.js`，不新增第三方套件。`node scripts/build-game-runtime.cjs` 從原始腳本產生檔案，並同步更新遊戲 HTML、首頁預載與內容雜湊；`--check` 可檢查未重建／版本不同步，避免再次使用過期預載。更新原始資料後先重建 cinema-data，再重建 runtime。

首頁確認新局以一次性的 fresh=1 進場，立即移除該旗標。新局不必等待 IndexedDB 查詢；配置完成便可開幕，保存仍由獨立交易檢查實際 ON/OFF 設定。重新整理與繼續經營仍會等原局資料讀取完畢，不跳過存檔驗證或重抽場地。存檔服務失敗時仍顯示未保存狀態。

### 簡化轉場

首頁與遊戲頁各使用單層純色遮罩、150ms 透明度淡入／淡出，移除雙片窗簾、條紋漸層、陰影與歡迎文字。首頁約 180ms 後導頁，遊戲資料就緒後淡入，180ms 移除遮罩；不額外等待圖片解碼。偏好減少動態效果時直接切換，資料就緒前仍保留遮罩。

### 恢復窗簾視覺

依使用者要求恢復原 CSS 雙片條紋窗簾、陰影與歡迎文字，首頁約 480ms 關幕後導頁，配置就緒後開幕並於 500ms 清除。單一 runtime、內容雜湊同步、新局不等待存檔，以及不等待圖片解碼均保留。動畫不是已證實的主要瓶頸；減少動態效果時直接切換。

### LOGO 返回首頁

移除原本攔截連結、等待存檔（最久 1200ms）的流程。離開前以 sessionStorage 的 cineman.navigationCheckpoint 暫交最新快照，首頁立即載入介面，並背景完成 IndexedDB 寫入。成功（或 OFF 不寫入）後移除緩衝；失敗則保留供重新整理重試並顯示錯誤。清空紀錄也清除此緩衝。此緩衝不是額外的永久存檔。若瀏覽器禁止 sessionStorage，仍可立即返回，原頁原有的存檔交易持續嘗試，無法保證強制離頁前未完成的寫入。

`CINEMAN_BASE_URL=http://127.0.0.1:8000 node tests/home-navigation-browser.cjs` 人為卡住原頁 save promise，檢查原生連結未被攔截、立即回首頁、最後金額完成還原、OFF 不寫入與緩衝移除。

地點、土地與空間首抽機率及收費設定見 [property-draw.md](property-draw.md)。舊存檔補入新欄位時不重抽原影廳。

Slider input events update only the affected amount/derived ticket prices or featured-share label, without rerendering movie cards and unrelated controls. Continuous input coalesces draft writes after 150 ms idle. Native change commits immediately; saveDraft cancels any pending timer before capturing the current state, so next-week, tab changes, visibility/pagehide and logo navigation still flush the latest settings. Navigation handoff remains intact. Local Chromium measurement for 80 synchronous slider events: handler work approximately 82 ms / 80 save calls before, 7 ms / 1 call after; timings depend on device. Regression: tests/slider-performance-browser.cjs covers write coalescing, reload and immediate logo navigation.

遊戲頁在標題下方左側保留與首頁共用的自動存檔開關。開啟時立即保存目前進度，關閉時保留原有紀錄。
