# 《我的開心多肉園》溫室原畫和材質

這批原創場景圖由 ChatGPT 內建 imagegen 以文字生成。四張原圖放在本目錄，建置使用同名 WebP。桌椅、遮陰棚、盆器、母株、葉片和切點由 Three.js 在遊戲中建模。以下室景是虛構的美術設定，不用來認定物種、生理症狀、光照或氣候條件。

| 原畫 | 前端材質 | 用途 |
| --- | --- | --- |
| [rosette.png](rosette.png) | [rosette.webp](rosette.webp) | 首頁的陶盆與石蓮插畫。透明背景，保留葉面水珠和盆沿砂石 |
| [species.webp](species.webp) | [產生程式](../qa/species-sheet.cjs) | 輕量畫面使用遊戲內 74 款 3D 植株的渲染縮圖，供辨識品種，沒有個體花紋細節 |
| [veranda.png](veranda.png) | [veranda.webp](veranda.webp) | 入口與工作室窗景 |
| [timber.png](timber.png) | [timber.webp](timber.webp) | 工作桌木紋、俯視取葉的桌面 |
| [bower.png](bower.png) | [bower.webp](bower.webp) | 花園遠景、窗台和熟睡的貓 |

[桌景與光影](../src/terrace.js)、[桌上設施](../src/world.js)、[葉面與盆土](../src/ceramics.js)、[圖示與金幣](../src/wharf.js) 和 [排版](../src/wharf.css) 分開維護。由 [build.cjs](../build.cjs) 產生含授權的建置檔，遊戲依需要從同一站台讀取 WebP 和 WOFF2。遊戲執行期間不向繪圖服務或字型供應商連線。

標題使用 [Noto Serif TC 的 600 字重子集](NotoSerifTC-600-ui.woff2)，透過 [Google Fonts CSS2 的文字子集功能](https://developers.google.com/fonts/docs/css2) 取得。參見 [SIL Open Font License 授權原文](https://raw.githubusercontent.com/google/fonts/main/ofl/notoseriftc/OFL.txt) 和[本機副本](NotoSerifTC-OFL.txt)。玩家自訂姓名等額外字形依系統字型顯示。

### 留影題字

按下「題字排版」才載入 [Noto Serif TC 600](NotoSerifTC-600-v37.woff2)，預覽與輸出共用同一個字型。資料來源為 [Google Fonts 的字型紀錄](https://raw.githubusercontent.com/google/fonts/main/ofl/notoseriftc/METADATA.pb) 與 [v37 靜態字型](https://fonts.gstatic.com/s/notoseriftc/v37/XLYzIZb5bJNDGYxLBibeHZ0BnHwmuanx8cUaGX-EN-pD.ttf)。字型版號 2.003-H1。原檔版權屬 Adobe，依上方 SIL Open Font License 1.1 散布。使用 FontTools 4.69.1 與 Brotli 1.2.1 轉為 WOFF2，保留原始時間戳與 20,748 個字元對應。字庫沒有的字及裝置無法載入的情形會使用系統字型。遊戲不將玩家題字傳給字型提供者。

- TTF SHA-256 `030ecc99c2283c60f199ba528c75932df655e61c329a5db92ad1a7a881340535`
- WOFF2 SHA-256 `935f24b1525bce514025b682c2f7274e055e7a642ff113c0a7092998c7a983f9`

## 內建 imagegen 提示詞

### veranda.png

```text
Use case: stylized-concept. Asset type: VERTICAL 9:16 mobile game environment matte painting, edge to edge. Entirely original, highly accomplished hand-painted background for a slow, contemplative, art-directed Japanese/Taiwanese indie gardening simulation for adult succulent enthusiasts.
Stand inside an old coastal Taiwanese collector’s greenhouse, looking directly toward the tall iron-and-glass windows over a single EMPTY honey walnut potting counter, in soft slanting morning sunlight. An open central view through the glass to distant misty jade coastal mountains and a pale glint of Pacific in the valley. Dark patinated bronze window mullions, small brass hardware, tiny beaded condensation, one propped-open glass vent. A few strands of hanging string-of-pearls and lush leaves framing the upper corners and very far edges only. A few terracotta pots on the far left and right ends of narrow background shelves. Let the broad middle breathe. Softly mottled lichen and faint artifacts of living and growing things, grain and reflected shimmer in the glass. Subtle atmosphere, excellent spatial perspective, elegant asymmetry. Textured painterly gouache and colored-pencil animation background, confident fine observational detail, gorgeous soft atmospheric depth, restrained mineral colors, warm morning ivory, muted olive, eucalyptus, ochre, walnut and deep petrol. Dappled light and fine leaf shadows from the upper left, calm and poetic.
Composition is critical: top 30 percent airy luminous hazy pale sky behind glass left BLANK for a title added later. The back edge of the long table is horizontal at about 54 percent image height. Rich, weathered, smooth EMPTY wooden worktop occupies 54–78 percent, viewed slightly from above. Clear central landing area for a real potted plant model to be added by code. Darker painted green drawer front below. Keep the entire central 65 percent unobstructed. No hero plant on worktop, no objects in foreground center. No people, animals, mascots, typography, labels, logos, text, user interface, border, fake game controls, floating icons or panels. Quiet premium painted artwork. No plastic, glossy toy look, exaggerated cartoon outlines, advertisements or flat vectors.
```

### timber.png

```text
Use case: stylized-concept. Asset type: straight overhead material texture for a 3D conservatory game. Full bleed vertical 9:16 image. Orthographic top-down directly perpendicular to the worktop, zero perspective, no camera tilt. The entire image is an EMPTY wooden succulent collector's nursery table surface made of long honeyed chestnut timber boards running the LONG direction, top to bottom. Seven parallel old, carefully crafted boards without gaps, genuinely distinctive wood grain and lovely worn softly matte patina, understated warm midtones, edge darkening and traces of greenish oxidation, occasional small knots. A little soil grit at the very periphery. Shallowly routed narrow trim, tiny aged brass screw in each corner, worn dark bottle green paint rubbed back just on the outermost edges of the table. No objects anywhere on the tabletop. The very edges and all four corners are within the picture frame, surface fills the picture, no visible floor beyond. A few very soft delicately dappled leaf shadows from the upper left cast on the very edges. Calm light amber central region. Fine, warm, painterly gouache and colored-pencil animation background, premium art-directed Taiwanese botanical indie game. Quiet observational texture, low contrast in the middle. No knots that resemble emblems. No patterns, no plant pots, tools, plants, silhouettes, labels, words, cards, text, icons, UI, logos, game grid, outlines, tray, border or watermarks. Do not show any object other than the flat, rectangular, board surface.
```

### bower.png

```text
Use case: stylized-concept. Asset type: vertical 9:16 fully illustrated environmental background plate for an original Three.js greenhouse game for adult plant collectors. Enchanting, finely detailed painted animation background, brushwork in gouache and colored pencil. Warm nostalgic Taiwanese conservatory looking toward distant blue green coastal mountains, late spring morning, smoky patinated brass and aged bottle-green wood, honey sunlight from upper left, painterly tonal variations, quiet and luminous, understated realism. No typography.
Camera is high, looking down toward the greenhouse floor. The image must be composed as a decorative environment surrounding a huge EMPTY CENTRAL FLOOR. Top 20% contains the only focal vignette: just below the top, a single shallow antique timber wall shelf stretching edge to edge under old divided greenhouse windows looking out to hazy green mountains. Tucked on the left end of this thin back shelf, a small delicate sleeping ginger and white tabby cat curled up between a few unplanted terracotta pots and a brass watering can. On the right end a folded linen cloth and glass jars. String-of-pearls hanging lightly from the far corners. Below this very narrow shelf an open clear empty floor of desaturated muted petrol-turquoise aged stone tiles extends ALL the way from ~22% down to the bottom edge. Floor seen at a steep angle from above. Very dark rich forest-green shadows, a little scattered soft sun and leaf shadows. Only the outermost left and right 6 percent of the frame have softly cropped foliage. Low contrast and quiet lower half. All the central 85 percent of this floor below the shelf is empty and uninterrupted. We will place a large actual 3D nursery worktable ON TOP OF this empty floor later in code. Do NOT paint a worktable or furniture in it. No tables, benches, desks, tools or objects on the floor. No animals on the floor. No people, typography, letters, signs, badges, icons, user interface, faux mobile screen, borders, frames, overlays, logos. Full bleed professional game background art with authentic observational detail and airy depth.
```
