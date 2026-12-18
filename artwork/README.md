# 《我的開心多肉園》溫室原畫和材質

這批原創場景圖由 ChatGPT 內建 imagegen 以文字生成。本目錄保留透明盆栽與溫室場景的原圖，前端使用同名 WebP。桌椅、遮陰棚、盆器、母株、葉片和切點由 Three.js 在遊戲中建模。以下室景是虛構的美術設定，不用來認定物種、生理症狀、光照或氣候條件。

| 原畫 | 前端材質 | 用途 |
| --- | --- | --- |
| [rosette.png](rosette.png) | [rosette.webp](rosette.webp) | 首頁備用的陶盆與石蓮插畫。透明背景，保留葉面水珠和盆沿砂石 |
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

## 六盆晨光 · 2026 年 12 月 18 日

在[溫室入口](https://yaya-succulent-island-test-1214.vercel.app/?welcome)左右滑動或按箭頭換圖。點盆栽或下方主鍵會進入同一座花園。想轉動模型，可在「玩法與時間」點「3D 賞株」。只按品種連結看封面不會開園或抽苗。

| 看封面 | 名稱與外形參考 | 畫面重點 | 透明圖 |
| --- | --- | --- | --- |
| [桃美人](https://yaya-succulent-island-test-1214.vercel.app/?welcome&cover=moonstone) | [Pachyphytum oviferum](https://www.rhs.org.uk/plants/12090/pachyphytum-oviferum/details) | 粉紫卵葉、小側芽與青花山水盆 | [PNG](cover-moonstone.png) · [WebP](cover-moonstone.webp) |
| [熊童子](https://yaya-succulent-island-test-1214.vercel.app/?welcome&cover=paws) | [Cotyledon tomentosa subsp. tomentosa](https://www.rhs.org.uk/plants/327513/cotyledon-tomentosa-subsp-tomentosa/details) | 帶小紅爪的絨葉與暖陶盆 | [PNG](cover-paws.png) · [WebP](cover-paws.webp) |
| [玉露](https://yaya-succulent-island-test-1214.vercel.app/?welcome&cover=windows) | [Haworthia cooperi var. pilifera](https://www.worldfloraonline.org/taxon/wfo-0000650023) | 迎光的綠色葉窗搭配深褐切面盆 | [PNG](cover-windows.png) · [WebP](cover-windows.webp) |
| [唐印](https://yaya-succulent-island-test-1214.vercel.app/?welcome&cover=paddles) | [Kalanchoe luciae](https://hort.extension.wisc.edu/articles/flapjacks-kalanchoe-spp/) | 寬葉成對往外展開，紅暈沿葉緣漸淡 | [PNG](cover-paddles.png) · [WebP](cover-paddles.webp) |
| [佛珠](https://yaya-succulent-island-test-1214.vercel.app/?welcome&cover=pearls) | [Curio rowleyanus](https://plants.ces.ncsu.edu/plants/curio-rowleyanus/) | 細莖垂下，一串串圓葉搭著直紋白瓷盆 | [PNG](cover-pearls.png) · [WebP](cover-pearls.webp) |
| [黑法師](https://yaya-succulent-island-test-1214.vercel.app/?welcome&cover=nightrose) | [Aeonium ‘Zwartkop’](https://www.rhs.org.uk/plants/26342/aeonium-zwartkop/details) | 木質分枝、深紫蓮座和淺色釉盆 | [PNG](cover-nightrose.png) · [WebP](cover-nightrose.webp) |

中文名沿用[遊戲圖鑑](../src/model.js)的叫法。表內連結是這一版選用的形態參考。封面表現的是虛構的盆栽，色澤、老莖、分枝與盆器為美術取捨。圖片無法確認植株品種或健康狀態。每張原圖使用 ChatGPT 內建 ImageGen 獨立生圖，沒有輸入賣場照片。

原始透明 PNG 存在本目錄。以 FFmpeg 的 Lanczos 縮放至 960 × 960，保留透明度，使用 libwebp 畫質 87 與壓縮等級 6。網頁只讀取當下要顯示的 WebP。第一張載入失敗時沿用石蓮插畫。換圖時若新圖讀不到，就先讓上一張留在桌上。

### 六份生圖提示詞

每張完整提示詞依序由共用開頭、相應的主體描述、共用結尾構成。全部使用透明背景選項。

**共用開頭**

```text
Use case: illustration-story. Single square transparent cutout asset for the central artwork of an original cozy Taiwanese succulent greenhouse game, intended to stand on a separate real wooden table graphic. A lovingly illustrated, botanically observant portrait of one potted plant. Painterly natural realism like a high-end hand-painted botanical picture book, incredibly fine gouache brush texture, softly modeled light and dimensional leaves. Fresh, elegant, tactile, with strong memorable silhouette. Golden morning sunlight from the upper left and a slight rim glow from behind; natural rich shadows within the plant and the pot. Subtle earthy color. Camera looks from the front and slightly above, showing foliage and a little rim and grit. Composition feels like a portrait of a favorite plant.
```

**桃美人 · cover-moonstone.png**

```text
The subject is a beautiful clumping moonstone succulent Pachyphytum oviferum. Two or three uneven rosettes, one full-sized and two little side shoots. Soft, very plump, elongated egg-shaped blush-pink, lilac, and pale blue-green leaves. Round tips, rounded sides, the powderiest bloom like sugared almonds. Do not use pointy leaves. Graceful sculptural silhouette with the largest lovely cluster just off centre. Planted in a low, broad, handmade white porcelain bowl with a dusty lake blue rim, tiny cobalt hand-painted brushstrokes of a mountain range in a fine band near the base. A few visible ivory and ochre pebbles. An elegant intimate pastel still life.
```

**熊童子 · cover-paws.png**

```text
One beautifully tended little bear's paw succulent, Cotyledon tomentosa, a compact many-branched miniature shrub, with short stems and opposite pairs of fat flattened oval chartreuse green leaves. Each rounded leaf is covered in velvety fine short silvery down and has 4 to 6 short rusty cranberry red triangular claw-like teeth at its broad rounded outer tip only. These must be part of the leaf margin. The glowing fuzz and the distinct scalloped tips in focus are essential. Leaves held in a variety of natural angles, about 18 to 24 leaves, leave small gaps revealing branches. No literal animal shapes, faces or paws. A warm apricot-orange wheel-thrown terracotta pot, round with quiet clay throwing lines and a thin white slip band under the rim. Pale gritty mineral dressing.
```

**玉露 · cover-windows.png**

```text
The subject is a magnificent compact clump of Haworthia cooperi, a jewel-like window succulent in a beautifully handmade medium shallow round pot. A large dense ground-hugging rosette and two much smaller offsets. Plump fleshy triangular leaves with rounded, bulging, softly tapering tips, a single delicate terminal hair on the tips, dark green bases and luminous translucent jade-green window areas at the swollen upper ends. Several narrow darker green vertical veins of unequal length on each window, like fine painted lines. The morning light illuminates their internal watery structure in pale spring green. Distinctly rooted, not a pile of beads or crystals. Set in a textured dark iron-brown, almost black ceramic pot, gently faceted, with a slim unglazed ochre foot and a very fine bronze-colored line under the rim. Tan stone top dressing. Camera slightly elevated enough to see the rosette.
```

**唐印 · cover-paddles.png**

```text
One sculptural and vigorously growing Kalanchoe luciae, red-edged paddle plant, 臺灣唐印. Its strong silhouette is 8 or 10 enormous smooth FLAT round broad fleshy paddle leaves on a very short central upright stem. Opposite pairs open out toward the sides like large clam shells, the next pair turns a quarter-turn. Wide outward spreading mature leaves, more upright smaller leaves at the centre. Blunt round tips and subtly cupped edges, glaucous soft grey-green centres, powdery lime midtones, a warm shift to glowing coral scarlet along the broad outer edges. Most of the area is green. No pointed tips, no serrations, no spines, no frills, no concentric flower shape, no Echeveria, no cactus pads. Balanced side view with a little of the top visible. Rooted in a low broad sand-white speckled stoneware pot with a pale moss celadon rim and an exposed clay foot, natural fine gravel. The plant is larger than the pot.
```

**佛珠 · cover-pearls.png**

```text
A very lush string-of-pearls succulent (Curio rowleyanus). A dense mound at the top breaks into thin green stems cascading down in graceful asymmetrical arcs over the lip and both sides of a tall rounded muted ivory stoneware planter. The leftmost tendril almost touches the level of the pot base, a few shorter looping tendrils on the right. Leave an opening in front revealing the pot. Many small round pea-shaped fleshy green leaves spaced along subtly visible thin hanging stems. Each leaf is a green sphere with a tiny tapered tip and a slim, dark translucent stripe running down its length. Gentle range from fresh lime to emerald green. Not grapes, no glossy marbles or strings of jewelry, no flowers. Handmade ivory pottery, delicate vertical fluting and a honey-brown unglazed foot. No hanging basket or ropes. Entire plant, trailing tips, pot and bottom are visible within the square.
```

**黑法師 · cover-nightrose.png**

```text
An elegant small branching Aeonium 'Zwartkop', black rose tree houseleek in a small handmade pot. Three rosettes of different size at staggered heights on individually visible, curved, narrow woody light brown stems with old leaf scars, like a miniature tree. The largest rosette faces the viewer at a slight angle. The many slim, flattened, spoon-shaped leaves radiate in a spiral, their broad rounded ends flushed dark plum burgundy to black-purple. Glowing chartreuse and olive-green growth at the centre of each rosette. Rich translucent garnet at the backlit edges of the foliage with burgundy red wine highlights, retain detail within the shadows. The flower-like forms are all leaves. No flowers. Rooted among small warm pebbles in a wide low pale celadon glazed stoneware bowl with honey-colored crazing and a narrow dark brown foot.
```

**共用結尾**

```text
One isolated complete potted plant only. Centre it on a square canvas, roughly as wide as it is tall, fills 93% of the image, keep a clear narrow transparent margin on all four sides. The bottom of the pot is centred just above the bottom edge. No cropping or cut-off leaves. Only the plant rooted in the pot, no tabletop, no floor, no cast shadow on the ground, no greenhouse, no landscape, no background, no colored rectangle or white halo, no props beside it, no lettering or signature, no frame, no interface. Everything outside the natural contour has transparent alpha.
```

## 溫室咖啡

`coffee.png` 是本專案以 OpenAI ImageGen 生成的原始透明插畫，`coffee.webp` 為遊戲顯示用壓縮檔。沒有使用店家照片或品牌圖案。

### 原始提示詞

An original single transparent cutout for a hand-painted Taiwanese succulent greenhouse mobile game, square canvas. A treasured stoneware coffee cup with glossy deep celadon jade glaze that fades into speckled warm white stoneware at the foot, graceful round loop handle on the right, filled with caramel-colored cappuccino. Clear cream-white leaf-shaped latte art in the foam like a symmetrical succulent sprig, not lettering, viewed about 40 degrees from above. It sits on an oval low walnut saucer with a narrow golden-brown polished rim. To its left, also on that same saucer, a tiny distinct glazed ivory nursery pot holding a tiny dusty sage green rosette succulent with warm peach leaf tips, only one, much smaller than the cup. 3 loose roasted coffee beans on the saucer in front complement the setting. Gentle golden morning sunlight from upper left, painterly natural realism like a high-end botanical picture book, breathtaking fine gouache detail and dimensional glazes, balanced organic Zen composition. Natural shadows within objects only. Center the group, all objects visible, fills 92% of canvas width, empty alpha margin on every edge, nothing clipped. Background is fully transparent. No table, no background color, no scene, no white matte, no steam, absolutely no letters, logos or symbols, no faces, no hands, no other objects, no border. The image will be placed on a cream paper card.
