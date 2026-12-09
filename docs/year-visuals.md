# 遊戲頁首與頁尾輪播

2022–2026 共用每家戲院自己的圖片組，不按年度替換圖片：

| 位置 | 輪播順序 |
| --- | --- |
| 頁首 | 外觀 exterior → 影廳 interior → 重複 |
| 頁尾 | 由內向外 outward → 櫃檯含場次表 counter → 2022 電影票 ticket → 放映視角 projection → 重複 |

每10秒切換一張，使用1秒opacity溶接；偏好減少動態時直接換圖。進入遊戲頁即啟動兩組10秒計時，不依圖片是否位於可視範圍暫停；頁首兩張、頁尾四張持續循環。背景分頁可能受到瀏覽器原生計時節流。每次進場由外觀／outward開始，跨週、年度會議與跨年不重新初始化輪播或新增計時器。輪播不修改存檔或遊戲規則。

2026仍依各家accent使用深紅、深橘、深紫、深藍、深綠底色與面板色調；其餘年份使用原底色。2026的面板框線、選片外框、頁籤、按鈕、滑桿accent及CineMan標題光暈一併使用戲院主題色；文字使用主題色混白以維持辨識度，停用按鈕維持可讀灰字。其他年份保留金色。圖片組相同。

## 集中管理

唯一設定來源為 [`data/cinema-scenes.json`](../data/cinema-scenes.json)：五家戲院每張圖的路徑、替換版本、響應式尺寸、替代文字，以及全域輪播順序與秒數都在此維護。遊戲由建置產生的 `data/cinema-scenes.js` 讀取設定，不在 `game.js` 拼接各家版本檔名。2026 主題色仍由既有戲院資料與 CSS 控制。

[圖片管理索引](cinema-scenes.html)提供 40 張現用原圖（每家 6 張常態＋2 張滿場）的縮圖、檔名及原圖連結，清單外圖片也會列出，供維護者檢查。這是靜態維護頁，玩家進場不會下載它或一次載入全部圖片。依核准清理舊圖時，應先查首頁與其他程式引用，再連同響應式版本刪除；建置腳本不會自動刪圖。

### 更新流程

1. 已核准圖片放入對應資料夾，維持 RGB WebP、2:1 構圖；更新圖片建議使用新版本檔名，避免瀏覽器沿用快取。
2. 編輯 `data/cinema-scenes.json` 對應戲院與場景。`fullHouse` 是獲利解鎖版本，清理時必須保留。
3. 執行 `node scripts/build-cinema-responsive.cjs` 產生現用清單所需尺寸（只處理清單內圖片）。
4. 執行 `node scripts/build-cinema-scenes.cjs` 更新遊戲資料與管理索引；會檢查缺檔、WebP 格式、尺寸候選及輪播設定。
5. 執行 `node scripts/build-game-runtime.cjs`，連同建置產物、索引與引用版本碼一起提交。
6. 檢查 `node scripts/build-cinema-responsive.cjs --check`、`node scripts/build-cinema-scenes.cjs --check`、`node scripts/build-game-runtime.cjs --check`、`git diff --check`，並跑下列相關畫面測試。responsive 的 `--check` 檢查候選檔存在，不比較編碼器輸出。

首頁外觀與影廳卡片仍使用原有固定路徑；若換掉這兩種圖的檔名，也要同步首頁卡片與外觀預載引用，並執行 entry-images 測試。

## 圖片來源

- 外觀、影廳：`landscape/{slug}-exterior*.webp`、`{slug}-interior.webp`。
- outward：`landscape/{slug}-outward-2026-v1.webp`，YLC使用v2，窗景約四樓高度、透明玻璃帷幕與弧形室內圍欄。檔名2026不限制使用年度。
- 櫃檯：`counters/{slug}-counter-schedule-v1.webp`，場次表為櫃檯景觀的一部分。
- 電影票：`tickets/{slug}-ticket-2022.webp`，五家皆為2022.01.01；YLC星期六、存根聯與含年份票號一併更新。寶宮保留A199308、手填座位與場次，新增小型2022日期。圖內資訊為固定示意，不連動當局票價、片名或日期。
- 放映：`projection/{slug}-projection.webp`。

滿場隱藏版：前一年年度稅後獲利嚴格大於 0 時，當年度 `interior`、`projection` 使用 `fullHouse` 圖。2022 沒有前一年紀錄，使用空景；0 或虧損也維持空景。每年重新判斷，不永久解鎖。向後照為男女主角與導演和滿場台灣觀眾合影，女主角使用核准的禮服版本。

原圖1774×887。響應式候選置於optimized，頁首640／960／1280，頁尾960／1280；projection使用960及原圖。2022票圖另備640／960／1280。未引用的舊2024／2025票圖與對應響應式版本已清除。

櫃檯固定示意時間：魔猴14:00／16:10／20:30、恐怖速食店11:50／18:20、酆都10:00。

## 畫面與載入

頁尾四張均以2:1、最高320px、contain完整顯示，下一週／年度會議／前往下一年共用按鈕以亮色字與深色底固定覆蓋圖片右下角，避開中央票券、場次表與窗景主體，切換不改變框高。頁首保留既有響應式布局。溶接使用一張覆蓋圖層，只在圖片解碼完成後切換；解碼失敗保留現圖。ResizeObserver同步覆蓋層位置，不重繪遊戲介面。

首頁仍只替所選戲院外觀預載，與遊戲頁首頁首sizes／srcset一致；節省流量模式沿用首頁既有預載策略。遊戲頁首頁首高優先，頁尾lazy、低優先。進頁後延遲1秒僅預載下一張，之後循序預載，不一次抓齊六張。開簾只等待首圖decode最多180ms，破圖或下載延遲不得阻擋進場。

`scripts/build-cinema-responsive.cjs`產生響應式WebP，不放進玩家進場流程。runtime來源或CSS變更後仍須重建runtime及所有引用hash。

## 驗證

- `tests/scene-slideshow-browser.cjs`：五家390／1440、10秒計時設定、頁首循環、頁尾四張循環、2022票圖引用、圖片解碼、框高不變與無重複計時器。
- `tests/year-visuals-browser.cjs`：五家五年度、四次實際跨年、年度會議與重整皆使用同組圖片，維持兩個輪播圖層。
- `tests/entry-performance-browser.cjs`：進場、延遲存檔讀取與初始化失敗復原。
- `tests/entry-images-browser.cjs`：手機與桌面響應圖、首頁預載相符、首圖解碼及破圖不阻擋開簾。

- `tests/full-house-browser.cjs`：五家手機／桌面、前一年獲利／0／虧損、不沿用更早年份解鎖、滿場圖片載入與構圖。
