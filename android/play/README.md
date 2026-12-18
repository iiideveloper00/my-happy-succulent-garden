# 《我的開心多肉園》Android 上架包

第 4 版 `1.1.1`，套件 `tw.pioter.succulentgarden`。支援 Android 8.0（API 26）起，目標 API 36。2026 年 12 月 18 日備妥免費單機版。實際發布狀態需在 Google Play Console 核實。

## 打包

Windows、Node.js 24、JDK 17、Gradle 8.13、Android SDK 36。採用 Android Gradle Plugin 8.13.2 和 [bundletool 1.18.3](https://github.com/google/bundletool/releases/tag/1.18.3)。設定 `JAVA_HOME`、`ANDROID_HOME`、`GARDEN_GRADLE`（gradle.bat）及 `GARDEN_BUNDLETOOL`（已驗證的 JAR）。在專案根目錄執行下列指令。

```powershell
.\android\play\build-play.ps1 -Offline
node --test --test-concurrency=1 'qa/*.test.cjs'
```

若 Gradle 快取尚未備妥，建置時可省略 `-Offline` 下載依賴。腳本會先重建網站，再以 `node build.cjs --play` 產生隔離的 19 份 Android 素材，保留主程式 CSP 與離線簽章。打包時驗證簽署身分、Manifest、每個資源的 SHA-256、bundletool、Lint 和檔案清單。產物位於 `output/play/MyHappySucculentGarden-1.1.1-play.aab`。

專用上傳憑證僅在最初建置當次以 `-CreateUploadKey` 建立，保存於 Windows 使用者的 LocalAppData 下 `Pioter/PlayUpload/tw.pioter.succulentgarden`。口令由目前 Windows 使用者的 DPAPI 保護。同一個 App 建置後續版本時沿用該身分，若缺檔先確認原本的安全備份或依 Play 指引重設上傳金鑰。切勿將金鑰、DPAPI 檔或測試憑證加入 Git、網站或商店素材。DPAPI 檔無法單靠複製至另一部電腦解密。

Google Play 會使用應用程式簽署金鑰配送 APK。首次建置尚未取得這個金鑰的公開憑證指紋。上架包會比對已簽署的資源清單，並將本機加密存檔額外繫結到 Android 驗證過的最早安裝簽章。明確匯出的換機檔可跨安裝使用。取得原始 Play 應用程式簽署憑證之後，可在後續建置用 `GARDEN_PLAY_SIGNER_SHA256` 指定其 SHA-256，再從實際測試軌驗證。腳本拒絕把上傳憑證當成 Play 應用程式憑證。測試用 APK 保留原測試憑證檢查。

裝置端保護用來降低誤改與直接替換存檔的風險。具有系統權限或修改過的執行環境仍有可能干預離線遊戲。不要信任本機金幣進行真實交易。這一版移除 Billing SDK、付款及連網權限。咖啡頁會顯示尚未開放。

## 素材與驗證

[商店文案](listing.json)及[隱私權政策](policy.json)共用 Pioter 公開客服信箱。[公開政策頁](https://yaya-succulent-island-test-1214.vercel.app/privacy.html)與遊戲內「花園偏好 → 隱私權政策」共用政策內容。變更資料處理、版本或付款功能時要重新核對政策、資料安全性和商店文案。

上架用圖片由 `sheet.cjs` 以遊戲原有[美術](../../artwork/README.md)產生。手機與平板截圖需先在已安裝該版的隔離測試裝置擷取。依 `listing.json` 的 `shots` 欄位，將原始 RGBA PNG 放在 `output/android-test/pics`。這次使用無帳戶的 Android 15 模擬器。手機解析度 1080 × 1920，平板以 1080 × 1920 和 1440 × 2560 配合密度模擬。未以實體裝置或 Google Play 測試軌驗收。

```powershell
node android/play/sheet.cjs
node android/play/verify.cjs
node --test android/play/test.cjs
```

第 2 步會產生 `output/play/upload`，包含 AAB、圖示、橫幅、17 張遊戲實畫面、政策副本、文案、可複製欄位的本機網頁和 SHA-256 清單。所有截圖只移除完全不透明的 alpha 通道，逐像素比對 RGB，禁止多餘檔案。驗證還包含資源遭修改時的否定案例及 320、390、1280 像素寬度的離線操作。

本次驗證涵蓋遊戲規則 193 項與 Play 專用檢查 4 項。另以 bundletool 產生不同於上傳憑證的測試簽章 APK，通用版換成裝置分割版後保留 7 盆與零餘額。從另一台 Android 15 模擬器的舊版 1.1.0-solo 匯出 5 盆、50 枚遊戲金幣的測試花園，於第 4 版的空白安裝接回，確認再次重新啟動後保存且無重複匯入入口。只在本機驗收，未測 Google Play 正式配送簽章。

## 發行範圍

- 繁體中文（台灣）。免費模擬遊戲，發行地區台灣。目標族群為 13–15 歲、16–17 歲及 18 歲以上。IARC 內容分級由實際問卷結果決定。
- 公開商店上傳 `.aab`。測試者若曾安裝 `1.1.0-solo`，請先在「我的存檔」匯出加密備份並分開保管換機碼。簽章不同時不能直接覆裝。新安裝須先接回花園才開園。相簿、偏好與新手村進度另存。
- [建立應用程式](https://support.google.com/googleplay/android-developer/answer/9859152?hl=zh-Hant)時先確認同名項目與不可變更的套件名稱。依帳戶實際資格決定發布途徑，參考[新個人帳戶規定](https://support.google.com/googleplay/android-developer/answer/14151465?hl=zh-Hant)、[商店素材規格](https://support.google.com/googleplay/android-developer/answer/9866151?hl=zh-Hant)、[Play 應用程式簽署](https://support.google.com/googleplay/android-developer/answer/9842756?hl=zh-Hant)及[資料安全性](https://support.google.com/googleplay/android-developer/answer/10787469?hl=zh-Hant)。
