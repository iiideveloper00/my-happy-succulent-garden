# 開發與驗證

[遊戲與操作](README.md)　[Android 建置與金幣保護](android/README.md)　[測試資料](evidence/solo-checks.json)　[線上測試站](https://yaya-succulent-island-test-1214.vercel.app/?welcome)

## 從乾淨的工作目錄開始

單機網頁需 Node.js 24。重建遊戲不需服務憑證、付費工具或重新錄製音樂。請在專案根目錄執行。

```sh
node build.cjs
node --check garden.js
node --check care.js
node --check keeper.js
node --check sw.js
git diff --exit-code -- index.html garden.js care.js keeper.js sw.js
node qa/solo-serve.cjs
```

開啟 [本機花園](http://127.0.0.1:4173/?welcome)。可在命令後指定另一個埠，但瀏覽器會視為不同來源，存檔亦分開。這個伺服器只接收本機請求，僅提供列入清單的遊戲檔。請勿將專案根目錄或輸出目錄整體提供下載。網頁要在 HTTPS 或 127.0.0.1 的安全環境執行，以支援 Web Crypto 和離線快取。

### 建置與發布範圍

- `build.cjs` 從 `src/`、`lib/`、`vendor/` 和素材建立五個輸出。`index.html` 包含入口和安全政策，`garden.js` 是 Three.js 完整版，`care.js` 是無 WebGL 的基本照護版，`keeper.js` 是結算規則與存檔邏輯，`sw.js` 只快取本次建置的靜態檔。直接修改輸出檔會使內容雜湊、簽名包或快取不一致。
- `node qa/solo-release.cjs` 核對每個檔案，再於 `output` 產生全新的 `solo-public-…` 目錄。網站只需這個子目錄的 20 個檔案。遊戲版本 1.1.0-solo 的 Android 發行檔內含其中 19 個，不需瀏覽器快取程式。**不要部署專案根目錄、可選付款程式、測試資料、憑證或 Android 簽名檔。**
- `node qa/solo-release.cjs --check-site` 只讀取測試網站，比對 20 個檔案和入口的 SHA-256，並確認舊市場、救援與咖啡接口回傳 404。這個命令不會發布。若網站尚未更新，出現版本差異是預期結果。
- 每次更版先保留可回復的程式和可用存檔。使用新分頁驗收更新，舊版分頁可暫時保留原快取，避免剪到一半突然重載。

## 單機資料流

渲染層向 `src/solo-entry.js` 傳遞動作。`lib/solo.js` 的 `createKeeper` 對照允許的欄位、版號和最近一次收據，在暫存副本套用 `src/model.js`。成功寫入再回覆。購買重算品項及架費，回收核對盆號、個體識別碼、照護和鎖定狀態。使用者可選數量或位置，不能直接指定餘額。批發回收後保留個體履歷，沒有再轉售或拍賣。

每次讀取、動作與匯入，均核對初始金 150、可核實任務、唯一回收紀錄、核准訂單及累積支出。餘額必須是非負安全整數並符合收支。回收價固定 20、40、160 金幣。若要調整品級或任務獎金，先做版本遷移，保留歷史收支所用的舊表，再同步規則、原生檢查與回歸測試。

- **Android** 使用獨立來源的規則頁、原生金額核對、版本標記和 Android Keystore。詳見[裝置保護與限制](android/README.md#金幣和備份)。
- **網頁** 使用 IndexedDB、不可匯出的 AES-256-GCM 金鑰和同版本副本，並以 Web Locks 及寫入交易內的版本比對阻擋舊分頁覆寫。網頁所屬者若能控制執行環境，仍可操作同來源的儲存空間、時間和程式。完整回復瀏覽器設定檔不在此防護承諾內。
- **換機** 僅支援同平台、相容版本的空白進度。不要刪除舊資料來繞過異常檢查。相片、偏好與教學另存。不得將這些使用者控制的備份直接兌為多人資產或付款憑證。
- **連線舊版** 程式保留在 `checkpoint-network-20261218`。本版只在回歸測試的記憶體替身中使用 `lib/legacy-market.js`。原先的連線花園和救援碼沒有匯入、覆寫或清除。若日後恢復，必須重審身分、來源與伺服器帳本，隔離單機資產。[舊版紀錄](UX-20261218.md)僅供歷史對照。

## 測試方法

```sh
npm ci --ignore-scripts --no-fund --no-audit
node --test --test-concurrency=1 "qa/*.test.cjs"
node qa/run-ux.cjs
node qa/run-ux.cjs --site
node qa/solo-guide.cjs
```

完整回歸套件含舊版的伺服器相依套件，使用 `package-lock.json` 鎖定。瀏覽器測試另需可從 Node 載入的 Playwright 和 Chromium，或以 `CHROME_PATH` 指定 Chrome。可在另一個工具目錄安裝 Playwright 並把該目錄的 node_modules 加到 `NODE_PATH`。入園指南沿用收錄在 `evidence` 的實際畫面，輸出 HTML 及 PDF 至 `output/pdf`。

`qa/run-ux.cjs` 可指定一個或多個下列名稱。每次使用隔離瀏覽器資料。`--site` 僅載入測試站靜態檔，操作皆寫在本機測試設定檔。不要連到玩家的帳本測試交易。

| 測試 | 覆蓋的操作 |
| --- | --- |
| `solo-walk` | 開園與擺位、四盆一起購買、餘額不足、移盆、砍頭兩段比對、舊版本操作、備份與錯碼 |
| `solo-care` | 拖曳放苗、長按出水、取名、首次任務、購買與[售後餘額](evidence/solo-pilot-bill320.png)。測試時鐘推至介質回乾，重送同一筆售出 |
| `solo-modes` | 關閉 WebGL、輕量照護與返回 3D 共用存檔，100 倍新手村實際等待、[分盆](evidence/solo-site-320-village-end.png)與[留群生](evidence/solo-site-390-village-end.png)兩條路 |
| `solo-weather` | 架區燈光、器材只計費一次、淋雨、預警、移盆避風。以測試時鐘觀察第 4、6、7 遊戲日 |
| `solo-offline` | 19 項素材離線快取、關閉本機站台後斷網重開、保留舊園標記、主檔損壞用副本、雙檔損壞停止讀取 |
| `solo-tabs` | 同一瀏覽器兩分頁同時簽到及結帳，分別在有無 Web Locks 情況下確認只入帳一次。重送已確認收據不再扣款 |

## 2026 年 12 月 18 日驗收

- 193 項 Node 測試通過。其中含舊版的模擬多人測試和模擬 Play 購買。6 組本機、6 組測試站瀏覽器流程通過。主要操作使用 Chromium 的 320 × 568 和 390 × 844 觸控模擬。斷網重開另用 390，兩分頁另用 320。
- Android 15 API 35 模擬器、飛航模式、簽名測試包。以 150 金幣買五盆七福神同時開架餘 5，強制停止及同版本覆裝後仍有 6 盆與 5 金幣。第三盆澆到適量，買一顆加速器後餘 0，賣回後餘 20，重開查到 5 盆。簽章 v2、v3、zipalign、19 項資產與 Android Lint 通過。
- 另一個隔離的 Android 偵錯測試包記錄移盆與砍頭單次結算回覆為 47 和 102 毫秒，沒有量測顯示動畫與真機幀率。這個包另測換機錯碼、正確備份、單檔替換、花費後整組舊檔還原遭拒、回收後任務重領遭拒。未用這些資料進行真實購買。
- 尚未驗證實體手機、Google Play 真實結帳、退款和正式發行。無法保證 Root、重打包或完全受操控的裝置不能作弊。網站的靜態遊戲可以離線，首次取得檔案需要網路。

[完整摘要與測試包 SHA-256](evidence/solo-checks.json)
