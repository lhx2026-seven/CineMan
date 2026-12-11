# CineMan 品牌圖示

使用已核准的金色弧形銀幕版本：光源來自 CineMan 的 i 圓點，銀幕與字標拉開距離、光束細淡。原始核准 PNG 保存在 `assets/brand/cineman-approved.png`，SHA-256 與字標顯示範圍記錄於 `assets/brand/source.json`。

- 網站現有頁首／導覽位置：只顯示 CineMan 字標，不加入銀幕、光束或新頁面區塊。
- App／加入主畫面圖示、瀏覽器 favicon：使用 `cineman-icon-approved.png` 核准新版（字標靠近銀幕、銀幕與字標同寬、琥珀光束更亮更寬），維持完整構圖。頁首仍使用原本的字標來源，不套用這次圖示的幾何變更。
- 首頁主視覺、啟動畫面、分享圖的設計 demo 不接入網站。

`python3 scripts/build-brand-icons.py` 分別讀取兩張核准來源，只等比例縮放，不重畫、不裁切完整圖示。輸出 PNG 16／32／48／180／192／512、含 16／32／48 的 ICO，以及網頁使用的 WebP。`manifest.webmanifest` 指定 192／512；apple-touch-icon 使用 180；兩個 HTML 的 favicon 指定 16／32 和 ICO。這是網站圖示與 Web App metadata，不增加原生 App 或離線功能。

頁首以 CSS 視窗顯示同一張核准圖的字標區域，排除銀幕和光束；screen 混合模式去除來源黑底的可見方框。原有文字保留透明占位，使頁首高度與點擊寬度不變，連結仍有完整無障礙名稱。手機 390、桌面 1440 均已比對修改前的 header／logo 高度和連結寬度。

更新 game.css 後依 AGENTS.md 重建 runtime／CSS 引用。更換核准原圖時，重建尺寸圖、更新 HTML／manifest 的圖示版本參數，並重新核對字標視窗和首頁返回連結。
