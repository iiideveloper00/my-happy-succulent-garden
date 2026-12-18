# 開發與驗證

[回到遊戲介紹](README.md)　[線上測試站](https://yaya-succulent-island-test-1214.vercel.app/)

## 重建網頁

本版在 Windows、Node.js 24 重建。請在專案根目錄執行以下命令。伺服器端相依版本列於 `package-lock.json`。素材已封裝好，重建不需另外錄製音樂或語音。

```sh
npm ci --ignore-scripts --no-fund --no-audit
npm audit --omit=dev
node build.cjs
node --check garden.js
node --check care.js
node --test --test-concurrency=1 "qa/*.test.cjs"
git diff --exit-code -- index.html garden.js care.js
```

[建置程式](build.cjs)產生三個檔案。入口 `index.html` 會檢測圖形支援，挑選包含 Three.js 的 `garden.js` 或基本照護用的 `care.js`。兩個版本都使用同一份遊戲模型。聲音開啟後才載入音訊包。更動腳本、樣式或素材請重新建置，保留原始換行。入口會驗證內容安全政策與子資源完整性雜湊。

[套件鎖定](package.json)使用 npm 的 [overrides](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#overrides) 將 `@vercel/cli-config` 引入的 Zod 固定在 4.6.7。受影響的版本可查 [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)。

## 手機瀏覽器測試

測試需能從 Node 載入 Playwright，並有可執行的 Chrome。可在另一個目錄安裝 Playwright，將該處的 `node_modules` 加入 `NODE_PATH`，以 `CHROME_PATH` 指向瀏覽器。測試程式優先使用明確設定的瀏覽器，亦可用 Playwright 自帶的 Chromium。

```sh
node qa/run-ux.cjs
node qa/run-ux.cjs basket shelf-flow
node qa/run-ux.cjs cover
node qa/cover.cjs --edge
node qa/cover.cjs --webkit
node qa/cover-gallery.cjs --site
node qa/online-garden.cjs --edge
node qa/endurance.cjs
```

第一行依序跑全部情境，第二行只跑購物與搬盆。Edge 指令使用 Windows 安裝位置。最後一行持續 30 分鐘，反覆進出工作室、澆水、巡園、商店與架位預覽，取樣垃圾回收後的 JavaScript 記憶體與 WebGL 物件數。加 `--short` 可做 50 秒快速檢查。

[首頁測試](qa/cover.cjs)會比對六張封面、按鍵與滑動、窄螢幕版面、快速連按、載圖失敗、3D 賞株、回首頁，以及從不同入口進同一份存檔。預設 Chrome。Edge 和 WebKit 可分開執行。Chrome、Edge 使用模擬觸控拖曳，WebKit 使用滑鼠拖曳和觸控點按。Windows WebKit 測試需要已安裝的 Playwright WebKit，不能替代 iPhone 實機。

[封面合照](qa/cover-gallery.cjs)在同頁並排開六個 320 × 568 的遊戲入口，等圖片和字體載入後直接截圖。省略 `--site` 改讀本機檔案。每一格都要顯示不同的品種，整頁不能呼叫市場 API 或載入遊戲主程式。

[瀏覽器攔截器](qa/online-harness.cjs)只允許指定的靜態檔案與隔離 API。預設使用測試網域，`--site` 使用既有測試站靜態檔，核對入口雜湊，所有市場 POST 仍留在本機記憶體。通行密鑰測試固定用測試網域及虛擬驗證器。測試輸出放在 `qa/`，供參考的固定畫面另存於 `evidence/`。

## 連線遊戲

正式園與好友房需要 HTTPS、同來源的 `/api/market` 和私有 Vercel Blob。直接開本機檔只提供入園連結。若要架設獨立環境，請在獨立專案安裝 `package.json` 的相依套件，讓伺服器接入單獨的私有儲存空間。服務端權杖與玩家資料不屬於這份原始碼，請勿放進前端或提交到版本庫。

- [遊戲模型](src/model.js)負責生長、光線、繁殖、容量、水量與交易規則。
- [連線端點](api/market.js)核對園主、版本、權限與資產。瀏覽器以 HTTPS 的 HttpOnly Cookie 維持匿名身分。清除 Cookie 可能失去原園的存取權。
- [測試帳本](qa/market-memory.cjs)在記憶體執行同一份市場程式。測試植株、金幣和時鐘都獨立，不會動到公開測試站的進度。早期模型只用於舊紀錄相容性測試。
- [美術](artwork/README.md)與[聲音](music/README.md)說明素材及授權。需要重做配樂或語音才會用到外部製作工具，原始曲譜保留於 `music/`。

- [保管與換機](lib/keepers.js)為各房間分開儲存救援摘要與通行密鑰。伺服器驗證來源、身分、挑戰與有效時間。救援碼只能核銷一次。可對照 [OWASP 復原流程設計](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) 及 [SimpleWebAuthn 伺服器驗證介面](https://simplewebauthn.dev/docs/packages/server)。
- [批次選購](src/basket.js)和模型共用報價。伺服器核對園區、版本、可安置條件、位置、架費和總額。收到同一筆回條時，會回傳現況。客戶端重連只查結果，保留最近 20 筆操作回條。實際成交仍取決於伺服器接納的那次寫入。
- 每個植株使用既有永久編號。家族資料按同房可追溯的記錄產生，未知的祖先及日期保留空缺。

## 手機遊戲畫面

[本次介面與驗收紀錄](UX-20261218.md)

### 改版前的測試畫面

這些畫面來自瀏覽器模擬觸控，使用測試植株與隔離帳本。沒有實機或商店發行驗證。

[巡園與葉插](qa/preview-site-patrol.png)　[發根與分盆](qa/preview-site-growth.png)　[再次澆水](qa/preview-site-repeat.png)　[根部巡診](qa/preview-site-clinic.png)

## 題字、組盆和花園小事

- [花園小事](src/leisure.js)依伺服器的植株狀態列出下一件事。[工作台](src/craft.js)和[桌面組盆](src/earthenware.js)共用同一批實際植株模型。展示托盤沿用各植株的編號和格位。玩家選擇才提交，伺服器重算報價與空位。
- [原圖和相簿](src/prints.js)由使用者操作寫入 IndexedDB 的 `garden-prints`，依房間與園主分開。題字照片保存原始 PNG、排版資料與成品 PNG。每次編輯另存新紀錄。[題字](src/lettering.js)只在點開時從本站讀取 [明體](artwork/README.md#留影題字)。字型載入失敗時可以繼續用裝置字型。
- `node qa/run-ux.cjs idle-guide craft lettered print-safety` 測試拔草、組盆、鋪苔、護欄、題字、輸出與容量。加 `--site` 時僅取公開靜態檔，資料與交易仍在隔離帳本。三個直達網址均需玩家點擊進園，首次先放入幼苗，遇到正在泡盆則優先提盆。
- `node qa/endurance.cjs --postcards` 在一般 30 分鐘循環中再加入組盆試擺、鋪苔、拍照、題字、合成與取消，檢查是否殘留 WebGL 資源或多出存檔寫入。
- `node qa/run-ux.cjs first-photo photo-journey photo-layout` 驗證新園放第一盆後直接拍攝、檔案分享替身、完整相簿與十種裝置尺寸。這些測試不會啟用真實的系統分享或上傳玩家照片。
- `node qa/photo-engine.cjs` 使用已安裝的 Playwright WebKit，`--edge` 改用 Edge。兩者用隔離的瀏覽器環境檢查旋轉畫面、編輯、下載內容與相簿重開。Windows WebKit 對攔截器隱藏 Cookie，這項測試僅對同來源的模擬 API 使用該瀏覽器測試環境中的暫時 Cookie。未測真實登入、iPhone 或 App 分享。

- 相簿在原有資料列加上選用的 JPEG 預覽。沒有提升 IndexedDB 版本，也沒有改動舊紀錄或傳送到伺服器。原圖和題字版仍為 PNG。若選用的預覽使空間不足，會重試一次不帶預覽的交易。
- `node qa/endurance.cjs --album` 以全新的測試瀏覽器多次收藏、打開、整理與重讀相片，僅在這個隔離相簿滿 12 張時移除最早一張測試圖。加 `--short` 可快速測試部分循環。一般遊戲不會自動刪圖。
