# 《我的開心多肉園》的觀察依據與模擬邊界

查閱與整理於 2026 年 12 月 16 日。物種外型與先前逐項紀錄另見 [臺灣賣場選集](TW-sources.md)。遊戲實作位於 [生長模型](src/model.js)、[病蟲形狀](src/clinic-shapes.js)、[巡診流程](src/clinic.js) 和 [砍頭紀錄](src/cuts.js)。

## 給水工具與盆土

2026 年 12 月 17 日補查。[操作](src/watering.js)、[三維場景](src/waterworks.js)和[判定](src/model.js)分開實作。

| 依據 | 遊戲怎麼用 | 邊界 |
| --- | --- | --- |
| 農業部農業知識入口網[〈多肉植物〉的栽培介質和給水](https://kmweb.moa.gov.tw/ws.php?id=18) | 先看乾濕，花灑跳過濕盆。微濕的盆可用細嘴壺補水。釉陶、素燒、不同介質與架區環境會影響遊戲回乾時間 | 此頁為多肉通則，沒有把真實栽培寫成所有類群固定間隔的日程。各項係數為教學設定 |
| Virginia Cooperative Extension 的 [Properly Watering Container Houseplants，SPES-804P](https://ext.vt.edu/content/pubs_ext_vt_edu/en/SPES/spes-804.html)，上方給水、盆底吸水與圖 3 | 細嘴壺瞄準葉下土面。泡盆先提起，放進淺盤從底部吸水，再提起瀝去多餘的水 | 這是盆栽通則，其中提到部分仙人掌和多肉。遊戲的兩類盆器都假設有排水孔，吸水動畫只表現方向和動作，未設定通用的真實浸盆分鐘數 |
| Iowa State University Extension and Outreach 的 [Watering Tips for the Garden, Lawn, and Landscape](https://yardandgarden.extension.iastate.edu/how-to/watering-tips-garden-lawn-and-landscape)，2024 年 3 月檢閱，給水器具段 | 水管接花灑，按住移動選盆，不同盆之間能收水 | 依通用器具原理繪製。手勢範圍、自動跳過與一次只澆一輪皆是遊戲輔助，未模擬水壓或流量 |

[愛荷華州立大學的室內多肉照護說明](https://yardandgarden.extension.iastate.edu/how-to/growing-succulents-indoors)在澆水與介質段落提醒要讓根團充分吸水，排出多餘水分，留意介質保水過多的根腐風險。適合的給水間隔會隨介質、光照、濕度和盆器改變。本文沒有提供本遊戲的數值。

**遊戲如何呈現**　花灑、細嘴壺依每盆接觸的時間計量，泡盆依伺服器記下的入水和提起時間計算。使用畫面內的返回或換工具會先提盆。斷線或關頁後仍會計時，重新進園以原本的入水時刻繼續，超過處置期限則先結算一次結果。只提起未放入水中，介質不會變濕。

**模擬假設**　刻度為 1 至 200 格。乾盆初次給水少於 70 格僅潤表土，這輪回乾後沒有生長獎勵，可趁微濕補水。70 至 100 格顯示濕透，超過 100 格回乾較慢。積水線隨盆器與介質設為 106 至 148 格。積水後有約 4 至 11 現實分鐘能排水，逾時可能自然退水或出現疑似根腐。實際參數在 [pourPlan、poolLimit、floodRisk 與 settlePool](src/model.js)，皆為遊戲平衡設定。格數沒有毫升換算，時間、機率也不能用來決定現實泡盆多久或診斷病因。生石花的乾式換葉情境不給水。

整盆仍濕時，從單盆選單再澆一次，會以該次水量和距離回乾的時間比例估出剩餘量。未留刻度的一鍵澆透與排水後的濕盆，以 85 格為初值。再次澆水只能延後回乾或引起積水，不能縮短原有倒數或重複取得該輪獎勵。這個估算只用於遊戲。

## 玉露的葉窗

2026 年 12 月 17 日補查。圖鑑第 3 款以 *Haworthia cooperi* var. *pilifera* 為本次造型參照。[World Flora Online 的分類頁與形態描述](https://www.worldfloraonline.org/taxon/wfo-0000650023)記錄這一變種的葉片近頂端飽滿、透光區與下部綠色組織有分界，正反面的縱紋密度不同，葉端具有芒。另列 [SANBI 分類紀錄](https://nssl.sanbi.org.za/species/haworthia-cooperi-var-pilifera)供查核名稱。[農業知識入口網的玉露照顧問答](https://kmweb.moa.gov.tw/knowledge_view.php?id=10453)中專家答覆與一般使用者留言分開看，沒有用留言當作此變種的鑑定特徵。

在 [葉片幾何](src/geometry.js)和[材質](src/ceramics.js)中為此款另建葉窗與葉尖。正面較疏、背面較密的縱紋沿著每片葉子轉動。細芒、葉形比例、顏色、圖樣與反射光由遊戲繪製，未按真實公分或光學透射率校正。盆面濕度與積水也只對應遊戲狀態，無法據此推論家中植株的根部狀態或澆水量。

## 在圖鑑轉動示意株

2026 年 12 月 17 日核對。下表的號碼從圖鑑第 1 款開始。學名用來指明參考對象，中文名是遊戲中的檢索名稱。資料描述可能涵蓋多個地區、個體或不同的分類觀點。圖鑑示意株採一種代表造型，沒有提供真實品種鑑定，也無法證明進口批次、交易行情或保育等級。

| 款號和參考對象 | 轉到哪裡看 | 依據 |
| --- | --- | --- |
| 35 玉綴 *Sedum morganianum* | 從側面看密集而厚、略尖的短葉沿莖下垂 | [威斯康辛大學推廣部](https://hort.extension.wisc.edu/articles/burros-tail-sedum-morganianum/) |
| 36 熊童子 *Cotyledon tomentosa* subsp. *tomentosa* | 從斜上方看相對的厚葉與末端齒突。齒數和著色由造型設定 | [World Flora Online](https://www.worldfloraonline.org/taxon/wfo-0000624029) 與 [英國皇家園藝學會](https://www.rhs.org.uk/plants/327513/cotyledon-tomentosa-subsp-tomentosa/details) |
| 37 月兔耳 *Kalanchoe tomentosa* | 近看葉面絨毛與葉緣褐斑 | [北卡州立大學推廣部](https://plants.ces.ncsu.edu/plants/kalanchoe-tomentosa/) |
| 39 玉扇 *Haworthia truncata* | 俯視兩列相向的葉與截平的頂端透光區。取二列型的例子 | [World Flora Online 所引南非電子植物誌](https://www.worldfloraonline.org/taxon/wfo-0000653565) |
| 40 萬象 *H. truncata* var. *maughanii* | 俯視葉基的螺旋排列，再看接近直立的柱形葉與截頂。葉窗較圓 | [南非國家生物多樣性研究所的物種紀錄](https://biodiversityadvisor.sanbi.org/search/detail/8559a73b-33b6-4c81-a51b-666fe401e9b7) 與 [Bayer 的屬內比較](https://haworthiaupdates.org/1999/02/06/haworthia-revisited-36-haworthia-truncata/) |
| 41 壽 *H. retusa* 與 42 寶草 *H. cymbiformis* | 觀察前者三角形回折葉端上的淺色縱線，對照後者較飽滿的舟形葉尖 | [World Flora Online 的壽](https://worldfloraonline.org/taxon/wfo-0000652998) 與 [南非國家生物多樣性研究所的寶草](https://pza.sanbi.org/haworthia-cymbiformis) |
| 43 橄欖窗 *H. bayeri*、44 星窗 *H. mirabilis*、45 繪卷 *H. emelyae* | 比較暗色窗與細線、回折的三角葉端、葉窗細小突點 | World Flora Online 的 [*H. bayeri*](https://www.worldfloraonline.org/taxon/wfo-0000649285)、[*H. mirabilis*](https://www.worldfloraonline.org/taxon/wfo-0000651903) 及 [*H. emelyae*](https://www.worldfloraonline.org/taxon/wfo-0000650461) |
| 46 蛛絲窗 *H. bolusii* | 看內彎的葉和白色毛狀邊刺。野外有邊刺很少的個體 | [World Flora Online](https://www.worldfloraonline.org/taxon/wfo-0000649425) |
| 47 紫窗 *H. magnifica* | 看深色至帶紫的頂面和葉脈。學名採 Kew 的種級處理，Bayer 的相關描述採 *H. mirabilis* var. *magnifica* | [邱園植物名錄](https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:536116-1) 與 [Bayer 的分類補篇](https://haworthiaupdates.org/2021/10/17/haworthia-species-mystery-supplement/) |
| 56 佛珠 *Curio rowleyanus*、57 愛之蔓 *Ceropegia woodii*、68 串錢藤 *Dischidia nummularia* | 沿垂莖看圓珠上的深色葉窗、心形銀紋葉的紫背、成對圓形葉 | 北卡州立大學的[佛珠](https://plants.ces.ncsu.edu/plants/curio-rowleyanus/)和[愛之蔓](https://plants.ces.ncsu.edu/plants/ceropegia-woodii/)，以及[新加坡國家公園局的串錢藤](https://www.nparks.gov.sg/florafaunaweb/flora/1/3/1385) |
| 62 生石花 *Lithops* spp. | 俯視兩瓣之間的單道裂縫。換葉期內側顯出新葉對，斑紋只是屬級示意 | [威斯康辛大學推廣部](https://hort.extension.wisc.edu/articles/living-stones-lithops/) |

在「收藏圖鑑」點圖卡，再點「360° 賞株」。用同一個視角比較幼苗與成株，或依序翻看篩選結果。唐印的「轉色」是選定的顏色情境，並未假設家裡到某個月份必然通紅。開花按鈕只為已有花期紀錄的款式顯示。階段切換只換展示模型，沒有經過遊戲天數，也不新增任何植株或獎勵。

葉片幾何、組織紋理和垂枝分別見 [geometry.js](src/geometry.js)、[ceramics.js](src/ceramics.js)、[botany.js](src/botany.js)。玉扇與萬象沿用存檔中的生長位置，分別約每三個、兩個位置合併畫一片葉。受傷、消耗中或乾枯的位置另外保留。舊版的觀察記號若落在合併範圍內，移到同一頭鄰近的可見葉。兩款仍以分株為遊戲操作。葉數、尺寸和紋理都沒有按野外個體或真實比例尺校正。這輪沒有重新逐一鑑定全部 74 款。

## 三項能自己比較的規則

| 進入情境 | 觀察重點 | 查閱資料與適用條件 |
| --- | --- | --- |
| [C 和 D 盆](https://yaya-succulent-island-test-1214.vercel.app/?clinic) | 兩盆都有螞蟻。C 翻葉與看根後沒有其他證據，只記錄。D 的根團外側還能看到粉蠟和小蟲，才會出現隔離換材選項。 | [加州大學整合病蟲害管理，溫室花卉根粉介殼蟲，2022 年 1 月](https://ipm.ucanr.edu/agriculture/floriculture/ground-root-mealybugs/) 說明根團邊緣的蟲體與蠟質及螞蟻活動。螞蟻是巡查線索，無法單憑螞蟻確診。 |
| [E 盆](https://yaya-succulent-island-test-1214.vercel.app/?clinic&case=root) | 點根團再碰 1、2 兩處。比較變褐發軟和仍硬實的根。另看 F 盆的中心葉。 | [馬里蘭大學室內植物根腐，2023 年 3 月 13 日](https://extension.umd.edu/resource/root-rots-indoor-plants) 與 [愛荷華州立大學多肉常見問題](https://yardandgarden.extension.iastate.edu/how-to/common-problems-and-issues-succulents) 支持觀察腐敗組織與過濕環境。[維吉尼亞園藝推廣志工的多肉照護資料](https://www.piedmontmastergardeners.org/article/succeeding-with-succulents/) 提醒留意蓮座積水。葉心受損與根腐分開呈現。 |
| [七福神切點對照](https://yaya-succulent-island-test-1214.vercel.app/?cuts) | A 嘗試 85% 的高切點。B、C 各從 50% 切下，分別選排水盤與積水盤。比較切口受損、正常發根、切端軟化三種結果。留母樁仍可觀察側芽。 | [愛荷華州立大學，2023 年 8 月](https://yardandgarden.extension.iastate.edu/how-to/how-propagate-succulents) 整理蓮座頂芽插穗、母樁發芽、葉插與分株。[加州大學 Marin 園藝推廣](https://www.ucanr.edu/site/uc-marin-master-gardeners/propagating-succulents) 說明插穗和介質條件。[英國皇家園藝學會的 Echeveria secunda 資料](https://www.rhs.org.uk/plants/377739/echeveria-secunda-f-secunda/details) 供物種核對。 |

### 反例

排水盤和積水盤都可能沒發根。只有同一個抽樣值在排水盤會成活、換成積水盤才失敗，才會顯示積水改變本局結果。其他未成活紀錄保留已知的處理條件，不推斷病原。未用營養液不會觸發腐爛。病害與生長的時間、機率和結果均為遊戲設定。這些資料不保證實株成活。

### 其他症狀和求助

- A 盆看葉腋的白蠟絮與分節蟲體，對照 [加州大學粉介殼蟲資料，2016 年 3 月](https://ipm.ucanr.edu/home-and-landscape/mealybugs/)。B 盆看葉背褐色隆起，對照 [加州大學介殼蟲資料，2014 年 9 月](https://ipm.ucanr.edu/home-and-landscape/scales/)。
- [威斯康辛大學介殼蟲資料](https://hort.extension.wisc.edu/articles/scale-insects/) 供巡檢與清除可見蟲體情境參考。外觀和軟硬是線索。遊戲的三個點選位置、把盆分開、換盆扣材、複查日和前後畫面都是示例。回放以該盆資料重建，無法當成照片或實測結果。
- 實物可拍攝全株、葉背、根際和周圍環境，保存澆水與受損日期，再向[臺灣植物診療單位](https://www.aphia.gov.tw/ws.php?id=11933)詢問，並查看[在地病蟲害資訊](https://ipm.acri.gov.tw/Info.aspx)。遊戲不提供診斷、農藥或配方。

## 種類、變異與花

- 七福神、朧月、玉露的學名及臺灣栽培參考見[說明](README.md)。葉插保留完整葉基，先觀察傷口，再分辨發根和出芽。玉露以帶根側芽為入門。圖鑑僅開放有參考的繁殖路線，未開放的路線不代表實際上不可行。手勢操作僅用於遊戲。
- [佛羅里達大學嵌合與斑葉](https://propg.ifas.ufl.edu/03-genetic-selection/04-genetic-chimera.html) 供理解不同組織和繁殖後性狀可能變化。[斑錦朧月的外觀示例](https://worldofsucculents.com/graptopetalum-paraguayense-variegatum/) 用於葉面色塊。
- [威斯康辛大學綴化資料，2026 年 11 月修訂](https://hort.extension.wisc.edu/articles/fascinating-fasciation/) 說明生長點呈帶狀。遊戲有 [E. agavoides](https://worldofsucculents.com/echeveria-agavoides-cristata/)、[E. setosa](https://www.llifle.com/Encyclopedia/SUCCULENTS/Family/Crassulaceae/12359/Echeveria_setosa_f._cristata)、[E. minima](https://worldofsucculents.com/echeveria-minima-cristata/) 三種扇形示例。網址中的園藝稱呼只供外觀參照。
- [The Genus Haworthia 的分株觀察](https://www.haworthia.com/offset-propagation/) 提供完全缺綠的側芽與母株分離的示例。這是屬級園藝觀察。遊戲選玉露做例子，沒有查得該變種的發生率。不能將完全缺綠的結果套到仍有綠色組織的斑錦株。
- 唐印採 [Kalanchoe luciae](https://hort.extension.wisc.edu/articles/flapjacks-kalanchoe-spp/)。保留成對交錯的闊葉，設計冷涼、光線足時加深紅色及開花後蓮座衰退的情境。子持白蓮採 [Echeveria prolifica](https://worldofsucculents.com/echeveria-prolifica-prolific-echeveria/)，示範花梗苞片育苗。其他花梗和單朵花不套用這條規則。15 款花期外型的逐款來源在模型的 flowers 表和花期圖鑑。

## 天氣、盆架和雜草

- [臺中區農改場的盆花防風和排水措施](https://kmweb.moa.gov.tw/files/document/252242/3573ba512a34691c4105426569dcbbab_v1.html) 與 [農業知識庫遮雨通風資料](https://kmweb.moa.gov.tw/redirect_files.php?id=502409&theme=knowledgebase) 供遮雨、移盆和固定托盤的概念參考。遊戲小島不代表臺灣任何觀測站。預報只用在遊戲中，不會接收現實颱風警報。
- [明尼蘇達大學室內植物光照資料](https://extension.umn.edu/garden-and-home/yard-and-garden/gardening-in-minnesota/lighting-for-indoor-plants) 供時數、強度和窗向分開設定。[愛荷華州立大學多肉室內照護](https://yardandgarden.extension.iastate.edu/how-to/growing-succulents-indoors) 供盆材、通風與光線概念參考。
- [加州大學容器苗圃巡查與手拔](https://ipm.ucanr.edu/agriculture/floriculture-and-ornamental-nurseries/container-nurseries/) 及 [佛羅里達大學容器雜草競爭](https://ask.ifas.ufl.edu/publication/EP644) 提供情境依據。雜草數量、成熟速度、鬆根手勢和代工價格是遊戲規則。

## 模型設定

以下數字只用來重現遊戲。可在 [model.js](src/model.js) 內查到 cutRisk、chanceOfRoot、caseAction、checkStock、outdoorSigns、seedlingForm、growIvory、delay 以及各自的測試。

| 項目 | 遊戲內設定 |
| --- | --- |
| 時鐘 | 正式每 6 現實秒過 1 遊戲分鐘。啟動照護後離開也計時。到需要玩家做選擇處等待。新手村另存，100 倍的入門任務和可手動切換的情境分開。 |
| 巡診 | 商店新苗等 3 現實分鐘初查，受其他照護影響時順延。初查有 12% 產生一種觀察案例。正式隔離後複查等 12 現實分鐘。 |
| 蟲害與天氣 | 設定戶外條件的架區有額外巡查機會。連雨、葉心易積水類型、無雨棚、未開風扇等條件合併時才可能出現葉心案例。暫停上市、繁殖或生長的規則用來提示先檢查。 |
| 育苗 | 多選取葉逐片判定葉基完整與發根。高、低切點和短莖種類有不同切口風險。積水盤將完整切口的發根機率降低 25 個百分點。各盆手選頂芽保留原株葉紋。 |
| 收藏 | 朧月新苗出現斑錦的遊戲值為 8%，指定三款綴化為 4%。原株具有相應特徵時分別為 32%、12%。玉露符合條件的新一輪側芽有 10% 為完全缺綠。一般顏色星等另算。 |
| 經營 | 收藏星級、售價、回收比例、人工酬勞和成本以遊戲幣呈現。沒有實際投資、保育或市場價值。 |

正式園和好友房在伺服器結算。新園起始一株，品種池、幼苗大小、150 金幣、園名、花園色調和初始位置均為遊戲設定。40 種入門品種取自 [starterPool](src/model.js)，只代表遊戲中的可取得性。連線房間優先抽取發出較少的品種。好友房和正式園各自存檔，起始容量 50 盆，每次擴建再加 50 個位置。新手村另有風雨情境。來訪須另發邀請。

## 切口、掉葉與長期個體紀錄

以下為 2026 年 12 月 17 日版本的對應規則。遊戲給的識別碼、斑紋種子及收據都僅用於本作。

- [石蓮花屬頂芽與母樁的觀察](https://yardandgarden.extension.iastate.edu/how-to/how-propagate-succulents)來自愛荷華州立大學園藝推廣。遊戲讓玩家選切點，當下完成分離，此後母樁、離體頂芽分別觀察，並保留原本的缺葉與葉紋。若切口受損或變軟，遊戲可嘗試重新切取健康區段。存活、發根、側芽數與切點百分比為模型設定。
- [密西根州立大學多肉繁殖資料](https://www.canr.msu.edu/news/secrets_to_success_when_propagating_succulent_plants)用於核對健康葉、完整葉基和繁殖條件。遊戲中乾癟枯葉只能移除，健康落葉須依類型、葉基及當下狀態才可能繼續發育。意外的貓狗、鳥襲、風落和防護費用、觸發頻率均為遊戲情節。
- [愛荷華州立大學多肉常見問題](https://yardandgarden.extension.iastate.edu/how-to/common-problems-and-issues-succulents)用於對照正常老葉乾枯與異常腐敗。[馬里蘭大學室內植物根腐資料](https://extension.umd.edu/resource/root-rots-indoor-plants)用於對照根色與觸感。乾葉、黃色葉片或螞蟻單獨出現，都不能替實物確診。

**模型反例**　同一株七福神的頂芽發根後可以入盆，母樁仍可能變軟。另一局若切下頂芽變軟而母樁健康，可先觀察保留的母樁。不能把一次切口狀況推論成整株同時受損。實作與重現步驟見 [切口測試](qa/surgery.test.cjs)。

### 如何對照遊戲裡的切點

- 莖段和葉間使用不同刻度。莖高 5% 到 95% 沿用舊檔，葉間 1% 到 99% 從葉叢底部往上，以保留至少兩個有活力的葉基為模型邊界。兩段刻度都不能換算成真實長度或當成栽培建議。
- 使用各植株的三維葉基、個體傾斜、受傷及缺葉紀錄分配葉片。切線預覽含仍附著的枯葉，取葉選單只允許狀態符合遊戲條件的葉片。綴化扇面暫時只開放下方莖段。葉間、看莖與放大都只改變預覽。 刻度最小 0.1 格。雙段預覽依同一植株的葉序建立，左右對照使用相同縮放，點開放大時各自適應畫面。看切口是幾何示意，並未模擬維管束構造或真實患病組織。
- 同一個切位套到七福神與唐印，葉數可能不同。對生的模型葉層成對保留。同一輪新芽再切會保留老樁與先前的葉片。詳見[葉片分配測試](qa/dense.test.cjs)與[觸控對照](qa/dense-shapes.json)。

## 經營設定

定價級距、好友市場、三次上限、回收價五倍起標與五次流拍銷毀是遊戲規則。每輪 24 現實小時、最低加 1 金幣、預扣出價與空位、批發送拍和得標合計一次、流拍次數跟著同一株跨主人累計、原頂芽沿用母樁已用次數與既有流拍次數，是本次設計採用的具體選擇。歷史批發市場資料不含這些遊戲個體的實際成交，沒有拿蔬果或進口售價代填。十倍株齡是遊戲值，簽到日界與憑證時間對應臺灣時間。團隊或玩家不應把遊戲品級視為物種保育等級。

## 組盆、水苔和鄰居的陽台

組盆是將各自有盆的植株放進同一個展示托盤。每株保留原來的管理紀錄、給水與介質狀態。遊戲不模擬共土、根系交纏、共用水分或相鄰植株的真實相容性。

外圈水苔的纖維、淺色乾材與濕潤後的色差是美術示意。辨識參考為農業部知識庫收錄的[《栽培介質的種類與特性》PDF 第 10 頁](https://kmweb.moa.gov.tw/files/knowledge_discuss/42373/A02_1.pdf#page=10)和[介質比較教材第 3 頁](https://kmweb.moa.gov.tw/redirect_files.php?id=674054&theme=knowledgebase#page=3)。資料沒有提供本遊戲各種多肉搭配濕水苔的適用性。噴霧只改變裝飾外圈，遊戲沒有把常濕當成多肉栽培指引。

托盤容納 1 至 5 株、水苔分成 16 格、五片木條、護欄阻擋率和價格、草出現的頻率、模擬鄰居給付及日光加速器全為遊戲設定。鄰居的陽台使用獨立虛擬盆，不會變動其他玩家的盆栽或金幣。
