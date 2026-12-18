# Android 單機版

Google Play 使用[獨立的 1.1.1 AAB 建置流程](play/README.md)。這個頁面的指令只產生本機測試 APK，兩種簽章分開保存。

## 本機測試包

這個原生外殼把遊戲和照護規則放在安裝包內。遊戲可在飛航模式開園及遊玩。測試包不要求網路、帳單、廣告識別碼和定位權限。這是本機測試簽名，尚未在 Google Play 上架。

- 應用程式代號 `tw.pioter.succulentgarden`，第 3 版，`1.1.0-solo`。Android 8.0 起，目標 SDK 36。使用可支援 AndroidX WebKit 訊息及現代 JavaScript 的 Android System WebView。過舊時請先更新。完整 3D 需要 WebGL。
- [玩家操作手冊](../README.md)說明如何換機。新裝置**先接回再開園**。備份不會覆蓋、合併到已有進度的裝置。解除安裝或清除 App 資料會移除本機金鑰，請先匯出備份，分開保存換機碼。
- 將來由 Play App Signing 發行的版本很可能採不同簽章。不要假設能直接覆裝測試包。裝置顯示簽章不符時，請先保留舊版與備份。

## 建置

使用 Windows PowerShell、Node.js 24、JDK 17、Gradle 8.13、Android SDK Platform 36 和 Android Build Tools。以專案根目錄為工作目錄。初次建置 Gradle 須下載 Android 外掛與函式庫，建置後遊戲執行不依靠這些服務。

```powershell
# JAVA_HOME 指向 JDK 17，ANDROID_HOME 指向安裝 SDK 的位置
# gradle.bat 在 PATH 時可以省略 -Gradle
.\android\build.ps1 -Gradle $env:GARDEN_GRADLE -Tools $env:GARDEN_BUILD_TOOLS
# 本機快取齊全後可用
.\android\build.ps1 -Offline
```

`GARDEN_GRADLE` 指向 gradle.bat 完整路徑，`GARDEN_BUILD_TOOLS` 指向含 apksigner.jar、aapt.exe 與 zipalign.exe 的 build-tools 版本目錄。也可以由腳本自動尋找。使用 [Gradle 公開校驗值](https://gradle.org/release-checksums/) 核對下載物。

1. 腳本會執行 `node build.cjs`。Gradle 僅打包 `assets.txt` 中 19 個遊戲資產，以及 Android 圖示、原生程式和必要資源。
2. 首次建置在忽略的 `output/android-signing` 裡產生專用測試簽章，密碼以 Windows DPAPI 保護。更新測試包要沿用同一身分。不要把這個目錄放進版本庫、部署目錄、紀錄檔或分享包。
3. 預設 `pilot` 啟用 R8 並關閉偵錯，核對簽章、對齊、資產 SHA-256。有 aapt 時也核對套件代號、偵錯及離線權限。正式交測應安裝 aapt 並檢查「Verified package identity and offline permissions」。
4. 成品為 `output/MyHappySucculentGarden-1.1.0-solo.apk`。這次交測的雜湊與簽名驗證狀態在[驗收紀錄](../evidence/solo-checks.json)。不同簽章或工具鏈會改變 APK 雜湊。
5. `-Qa` 只供隔離裝置偵錯，使用 `.qa` 套件代號，不能拿來交付。未經同意不要清除裝置上的進度。

## 金幣和備份

| 邊界 | 負責項目 |
| --- | --- |
| `MainActivity` | 從 APK 攔截資產請求，限制本機來源，拒絕網路載入。用系統檔案挑選器存取玩家選定的備份檔 |
| `GardenKeeper` | 只收主畫面來源的特定動作。核對 App 簽章與規則檔摘要，以獨立來源的 WebView 執行規則，依序落盤再回覆 |
| `GardenWallet` | 在原生端獨立檢查起始金、版本、支出、已售盆號、每日任務與成就獎勵的金額。試玩版拒絕含真實付款的進度 |
| `GardenVault` | 用 Android Keystore 產生每台裝置自己的 AES-256-GCM 金鑰。每次寫入使用新的 IV，將用途、版本等當作驗證資料。收支或指定資產異動時換鑰，完成存檔後淘汰舊金鑰 |
| `garden.bin`、`safety.bin` 和 `head.bin` | 位於免備份的私有目錄。分別保存主檔、副本與帶驗證的版本摘要。讀檔採用通過驗證的較新進度，修復落後的單一副本。無法核對時停止讀寫，保留原檔 |

同一次開機用系統開機次數與 `elapsedRealtime` 計算經過時間，含待機。在重新開機或無法取得開機次數時，依裝置時間及上次儲存時間下限繼續。單機版無法證明跨重開的世界標準時間。

每次匯出使用獨立 160 位元隨機換機碼與 AES-GCM，另以 Android Keystore 中的 P-256 私鑰簽署。移轉檔內附公開金鑰。新裝置首次接觸時無法向第三方查證來源，匯入仍會核對收支和植株資料。離線簽章不能阻止將同一備份匯入多台空白裝置。根權限、執行期間控制、改包與換簽也超出本機防護能保證的範圍。**後續若重開連線交易，須由獨立伺服器帳本核發可交易資產，不能直接採信單機餘額。**

## 咖啡付款預備程式

測試包固定 `PLAY_ENABLED=false`，不具連網或購買權限。顯示[免費遊玩與自願支持說明](../evidence/solo-pilot-coffee320.png)，未送出真實訂單。以下是開發驗證範圍。

- 預留的消耗型單次商品為 `garden_coffee_30`、`garden_coffee_60`、`garden_coffee_100`，尚未核實任何 Play Console 設定。未來畫面金額由 Google Play 取得。
- `optional/PlayCoffee.java` 只交付訂單憑證與雜湊形式的園主識別碼。`lib/coffee-verifier.js`、`lib/play.js` 用 Publisher 訂單驗證狀態、商品、帳戶與幣別，按核准的實付新臺幣總額乘 100。測試案例用折扣後 58 元核對 5,800 枚。以訂單唯一紀錄防重，寫入本機成功後才消耗商品。不收前端指定的金額。
- 本次靜態網站不部署 `api/coffee.js`。沒有設定正式服務帳戶。正式收款還需要獨立 Play 版本、商店及測試商品、必要權限、Publisher 驗證服務、限額與訂單儲存、授權測試、退款通知和處理、跨裝置重複發放防護，以及結帳與商店揭露審核。保護憑證並保留於服務端，不要放在 APK 或網頁。
- Google 官方文件涵蓋[應用程式內購](https://developer.android.com/google/play/billing/integrate)、[查詢商品購買](https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.productsv2/getproductpurchasev2)、[查詢實付訂單](https://developers.google.com/android-publisher/api-ref/rest/v3/orders/get)與[消耗商品](https://developers.google.com/android-publisher/api-ref/rest/v3/purchases.products/consume)。
