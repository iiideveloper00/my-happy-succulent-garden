# 開發與驗證

[回到遊戲介紹](README.md)　[線上測試站](https://yaya-succulent-island-test-1214.vercel.app/)

## 重建網頁

在專案根目錄使用 Node.js 24。建置所需的 Three.js、字型、插畫和音訊都已放進儲存庫，重建網頁與執行規則測試不必安裝其他套件。

```sh
node build.cjs
node --test --test-concurrency=1 "qa/*.test.cjs"
```

`build.cjs` 會把 `src/`、`artwork/`、`vendor/` 及 `music/out/sounds.json` 組合成 `index.html`，並重新計算頁內指令碼的內容安全政策雜湊。請保留原始換行，直接編輯編譯後的網頁會讓雜湊失效。以 `git diff --exit-code -- index.html` 比對乾淨副本的重建結果。

## 連線遊戲

正式園與好友房需要 HTTPS、同來源的 `/api/market` 和私有 Vercel Blob。直接開本機檔只提供入園連結。若要架設獨立環境，請在獨立專案安裝 `package.json` 的相依套件，讓伺服器接入單獨的私有儲存空間。服務端權杖與玩家資料不屬於這份原始碼，請勿放進前端或提交到版本庫。

- [遊戲模型](src/model.js)負責生長、光線、繁殖、容量、水量與交易規則。
- [連線端點](api/market.js)核對園主、版本、權限與資產。瀏覽器以 HTTPS 的 HttpOnly Cookie 維持匿名身分。清除 Cookie 可能失去原園的存取權。
- [測試帳本](qa/market-memory.cjs)在記憶體執行同一份市場程式。測試植株、金幣和時鐘都獨立，不會動到公開測試站的進度。早期模型只用於舊紀錄相容性測試。
- [美術](artwork/README.md)與[聲音](music/README.md)說明素材及授權。需要重做配樂或語音才會用到外部製作工具，原始曲譜保留於 `music/`。

## 手機遊戲畫面

這些畫面來自瀏覽器模擬觸控，使用測試植株與隔離帳本。沒有實機或商店發行驗證。

[巡園與葉插](qa/preview-site-patrol.png)　[發根與分盆](qa/preview-site-growth.png)　[再次澆水](qa/preview-site-repeat.png)　[根部巡診](qa/preview-site-clinic.png)
