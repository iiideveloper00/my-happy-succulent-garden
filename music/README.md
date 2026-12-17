# 芽芽島的聲音

## 玩家控制

預設全靜音。開啟聲音時才從同一站載入音訊包，並由瀏覽器驗證檔案雜湊。花灑與細嘴壺依按壓時間延續水聲，放手後淡出。點喇叭即可開啟或關閉。書本中的「音量與語音」和 [?audio](https://yaya-succulent-island-test-1214.vercel.app/?audio) 可調配樂、風雨、操作音和人聲。語音預設按需播放，可以改為自動提示。說話時配樂、風雨和操作音會降低音量。切換到背景會停止播放，回來不補播上一句。各裝置偏好存於 plan30.succulent.sound.v2。

## 可編輯原檔

| 內容 | 編輯檔和重製方式 |
| --- | --- |
| 《盆栽散步日》 | [porch.music.js](porch.music.js)，本機 Walzer，104 BPM，24 小節，鋼琴、豎琴和木琴。輸出 55.384625 秒的循環。 |
| 《新苗落盆》 | [unfurl.music.js](unfurl.music.js)，本機 Walzer，安置小苗時播放一次。 |
| 操作及環境音 | [foley.py](foley.py) 產生雨、風、水、拔草、剪、取葉、安置的聲音。使用合成音和程序雜訊。 |
| 中文短句 | [cues.json](cues.json) 有 68 段繁體中文腳本。[speech.py](speech.py) 在本機以 Kokoro 音色 14 預製音檔，無需瀏覽器語音服務。 |
| 混音 | [voice.js](../src/voice.js) 使用 Web Audio 管理四路音量、淡入淡出、互斥與靜音。 |

在 garden 目錄重製，音樂腳本讀取工作區既有的 GameMusic/Walzer。產生語音需要開發機的本地模型、sherpa-onnx、OpenCC、NumPy、SciPy、SoundFile，音訊編碼使用 ffmpeg。這些都是重製工具，玩家的裝置不需安裝。

```powershell
node music/render.mjs
python music/foley.py
python music/speech.py
python music/pack.py
node build.cjs
node qa/audio.cjs
```

只修改曲子可跳過重新產生音效與人聲。只修改部分語音可在 speech.py 後面跟句子鍵名，例如 roots 和 center。封裝程式只讀取 [sounds.json](out/sounds.json) 的壓縮音檔與提示詞。原始音樂的峰值、均方根、長度、循環接縫和雜湊記錄於 [porch.json](out/porch.json)、[unfurl.json](out/unfurl.json)。首尾接點還會以瀏覽器解碼後的音訊重驗。

## 來源與授權

- 工作區 Walzer 的 [MIT 授權](Walzer.LICENSE.txt) 和[第三方通知](Walzer.THIRD_PARTY_NOTICES.txt)。最終 HTML 包含使用到的 Versilian Community Sample Library 音色通知與 CC0 說明。
- [Kokoro-82M-v1.1-zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) 和 [sherpa-onnx 的模型文件](https://k2-fsa.github.io/sherpa/onnx/tts/all/Chinese-English/kokoro-multi-lang-v1_1.html)。語音為合成音，無真人錄音或麥克風輸入。模型和推論程式只留於開發機。
