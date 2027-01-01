# 車款造型參考與建模備註 — Alpha 1.9

2026-12-31：使用者要求一般乘用車兼顧多樣性，七個品牌各一車款（兩台 SUV、三台 sedan、兩台 hatch）並增列小型商用車。保留原創戰車、客運、泛用中／大型貨車與救援車；計程車使用 Corolla Cross 同款車體。選擇為台灣道路常見代表車，不是銷量排名。

| 車型 / 代表世代 | 遊戲 L × W × H / 軸距 (m) | 個別特徵 | 原廠參考 |
|---|---|---|---|
| Toyota Corolla Cross（2025 小改款） | 4.460 × 1.825 × 1.620 / 2.640 | 小改款護罩、輪拱與燈組 | [Toyota Taiwan](https://www.toyota.com.tw/showroom/COROLLA%20CROSS/fullsepc.aspx) |
| Honda CR-V（2026 第六代小改款 e:HEV Prestige） | 4.690 × 1.865 × 1.680 / 2.700 | 長車頭、蜂巢格柵與高 C 柱尾燈 | [Honda Taiwan](https://www.honda-taiwan.com.tw/2026CR-V/) |
| Mercedes-Benz C-Class（W206 AMG C43） | 4.791 × 1.824 × 1.450 / 2.865 | 長軸房車、直瀑護罩、四出排氣 | [Mercedes-Benz Taiwan](https://www.mercedes-benz.com.tw/passengercars/models/saloon/c-class/overview.html) |
| BMW 3 Series（G20 LCI） | 4.713 × 1.827 × 1.440 / 2.851 | 雙腎護罩、L 形燈、運動房車 | [BMW Taiwan 型錄](https://www.bmw.com.tw/content/dam/bmw/marketTW/bmw_com_tw/download/e-brochure/bmw-3-series-lci-g20-brochure.pdf.asset.1665716944847.pdf#page=28) |
| Tesla Model 3（2024 Highland） | 4.720 × 1.850 × 1.440 / 2.875 | 低車頭、斜背、細長燈具及玻璃車頂 | [Tesla 尺寸](https://www.tesla.com/ownersmanual/model3/zh_tw/GUID-56562137-FC31-4110-A13C-9A9FC6657BF0.html) |
| Mazda3 5D（BP） | 4.460 × 1.795 × 1.435 / 2.725 | 長鼻、寬 C 柱、環形尾燈 | [Mazda Taiwan 規格](https://www.mazda.com.tw/globalassets/cars/mazda3/pdf/MAZDA3_Spec_0727.pdf#page=1) |
| Suzuki Swift（2024 四代） | 3.860 × 1.735 × 1.480 / 2.450 | 短軸掀背、短前後懸、L 型燈 | [Taiwan Suzuki 規格](https://www.taiwansuzuki.com.tw/uploads/car_list/172127387457.pdf#page=2) |
| Suzuki Carry（小貨車） | 4.195 × 1.765 × 1.905 / 2.205 | 短單排座駕駛室、獨立三面開放貨台 | [Taiwan Suzuki 規格](https://www.taiwansuzuki.com.tw/uploads/car_list/169336257999.pdf#page=1) |
| Daihatsu Delta（第一代大發農用貨車風格） | 4.680 × 1.720 × 1.985 / 2.460（遊戲估值） | 四圓燈、直柵、金屬保桿、開放貨斗 | 使用者提供照片及 [Daihatsu 歷史](https://www.daihatsu.com/company/history/products_1907.html) |
| Toyota Town Ace Van（箱型車） | 4.045 × 1.665 × 1.930 / 2.650 | 高屋頂、滑門、貨艙鈑金 | [Toyota Taiwan 規格](https://www.toyota.com.tw/showroom/TOWNACEVAN/fullsepc.aspx) |

## 建模與驗證

- 每款車獨立撰寫在 `dist/models/`；`model-designs.mjs` 提供查詢，`precision-vehicle.mjs` 生成三維曲面、輪拱、車頭／尾燈、側燈、開放貨台或箱型貨艙。一般近距約 11–12k triangles、遠距約 2.3k triangles；可選超精細 LOD 以 193 段縱向採樣、6 倍連續跨截面採樣、細輪拱、曲面端蓋重新生成，乘用車實測約 100,276–106,510 triangles。這不是利用共面三角形灌數字；不過曲面細分不能代替準確的造型來源或真正的掃描/CAD。
- 車長、寬、高與軸距為參考代表性年式的遊戲尺寸，其中部分是近似值，並非所有台灣配備的官方認證規格；速度及動力是遊戲平衡，碰撞外框跟隨車款尺寸。
- Original approximate models only. 未下載或嵌入原廠照片、CAD、實車掃描、商標圖檔；品牌文字僅辨識參考，不表示官方授權或背書。沒有逐一核對實車每一曲面。
- Preview 用同一 mesh、平滑頂點法線、CPU 深度緩衝及反光近似；GPU 用現有 WebGL PBR 近似。選配 Ultra 僅靜態預覽、桌機 GPU 玩家車，手機行駛禁止；快取只留一個超精細模型，首次建立可能延遲。實機 GPU/手機效能仍待測量。
- `node --test` 驗證構型、車輛尺寸、碰撞、控制、NPC 及 raster 深度遮擋；測試不能取代實車視覺比對與手機實機驗收。

## 戰車外觀
- M1A2T 台灣陸軍外觀參考，見國防部 [《裝甲兵季刊》第279期封面說明及公開照片](https://www.mnd.gov.tw/en/File/56399#page=3)。原創 geometry：寬扁稜角砲塔、側裙、履帶、車頂外觀、後部籠架、原創林地迷彩色塊。不是官方模型或技術規格；保持原遊戲的碰撞外框、砲塔旋轉、射線與物理設定。

### Carry 專屬結構（Alpha 1.9.1）
- 對照 [台灣 Suzuki 原廠規格及四視圖](https://www.taiwansuzuki.com.tw/uploads/car_list/169336257999.pdf)、[車頭照片](https://c.8891.com.tw/news/suzuki/carry/9758) 與 [側面照片](https://www.carstuff.com.tw/car-news/item/30240-49-9-suzuki-carry.html)，不將照片嵌入模型。
- 原廠總尺寸 4.195 × 1.765 × 1.905m、軸距 2.205m、貨台 2.565 × 1.660m、165/80 R13 輪胎；遊戲前後輪位置依軸距，前懸與曲面細節為視覺近似。
- `carry-mesh.mjs` 的原創橫截面、鈑金駕駛室、車窗框、貨台底盤及鋼圈取代原 Carry passenger-car loft。四向 raster 驗證及各部件/LOD regression；仍非高精度原廠 CAD。

### Swift 專屬結構（Alpha 1.9.2）
- [台灣 Suzuki 第四代 Swift 原廠型錄](https://www.taiwansuzuki.com.tw/uploads/car_list/172127387457.pdf)、[Suzuki Australia 側面車型](https://www.suzuki.com.au/vehicles/hatch/swift-hybrid/)、[台灣實車車頭與尾部照片](https://auto.ltn.com.tw/news/27534) 作為造型參考。型錄規格 3.860 × 1.735 × 1.480m、軸距 2.450m、前/後輪距 1.480/1.485m、185/55R16 輪胎。
- `swift-mesh.mjs` 是獨立於乘用車 loft 的原創曲面建模，保留原選車、行駛碰撞與 LOD 機制，具備可辨識頭尾燈、圓角護罩、五幅雙色輪圈、車身鈑金、黑色柱與同色車頂。模型是根據可見照片手工建立，非官方 CAD 或掃描；表面和內裝細節仍屬近似。


### CR-V 專屬結構（Alpha 1.9.3）
- [Honda Taiwan 2026 CR-V 原廠車款](https://www.honda-taiwan.com.tw/2026CR-V/index.html)、[原廠型錄規格](https://www.honda-taiwan.com.tw/2026CR-V/file/Honda_CR-V_Catalogue.pdf#page=10)、[2026 台灣實車前側後視角](https://www.carstuff.com.tw/drive-test/item/42919-2026-honda-cr-v-e-hev.html)、[小改款介紹](https://c.8891.com.tw/news/honda/cr-v/21966) 作為造型參照；另以 [第六代三視圖](https://www.auto-online.com.tw/news/38258) 確認未改變的車身比例。原廠尺寸 4.690 × 1.865 × 1.680 m，軸距 2.700 m。
- `crv-mesh.mjs` 為獨立原創 CR-V 曲面組件，與 Swift 共用引擎、材質與 LOD 基礎設施但不共用車殼。修正車頭比例、狹長 LED 頭燈、蜂巢格柵、側窗、輪拱、L 形 D 柱尾燈與黑色輪圈。未嵌入照片、無原廠 CAD；曲面、輪距和內裝為近似。約 1.15 萬面常態模型，視覺驗收由使用者進行。

### Model 3 Highland 專屬結構（Alpha 1.9.4）
- [Tesla Model 3 台灣原廠外觀](https://www.tesla.com/zh_TW/model3)、[原廠車身尺寸](https://www.tesla.com/ownersmanual/model3/zh_tw/GUID-56562137-FC31-4110-A13C-9A9FC6657BF0.html) 參考標準 Highland 後驅／Long Range 車身，非 Performance。4.720 × 1.850 × 1.440 m，軸距 2.875 m，輪距 1.584 m，前懸 .868 m，18 吋 235/45R18；後視鏡展開約 2.089 m。
- `dist/model3-mesh.mjs` 使用獨立米制縱向控制點重建低車頭、曲面翼子板、斜背全景玻璃頂、細長 LED 頭燈、C 型尾燈、低進氣口、平貼把手、深色 Photon 型輪圈。原創曲面與細節近似，不含原廠 CAD、照片貼圖或商標圖檔。一般 11,302、遠距 2,814、Ultra 101,174 三角面；程式回歸測試與使用者外觀驗收分開。

### Corolla Cross 小改款專屬結構（Alpha 1.9.5）
- [Toyota Taiwan 完整規配](https://www.toyota.com.tw/showroom/COROLLA%20CROSS/fullsepc.aspx)、[2025 台灣原廠型錄](https://hotaicdn.azureedge.net/toyotaweb/CAR_2024100119015733244230.pdf)、[原廠車身尺寸示意](https://www.toyota.com.au/-/media/toyota/main-site/vehicle-hubs/corolla-cross/files/20250801_corolla_cross_spec_table_gtp009170.pdf)、[台灣小改款油電旗艦照片](https://autos.udn.com/autos/story/7828/8279905)、[車頭實車照](https://auto.ltn.com.tw/news/27230) 作為參考。車身 4.460 × 1.825 × 1.620 m，軸距 2.640 m，225/50R18；前後懸、輪距參考 [Toyota 歐洲原廠型錄](https://www.toyota.com.cy/content/dam/toyota/nmsc/cyprus/brochures/CorollaCross_Brochure_April2025.pdf#page=19) 的代表值。
- `dist/corolla-cross-mesh.mjs` 獨立曲面及方圓輪拱，車身同色蜂巢漸層開孔、細長頭燈、下氣壩及銀色護板、側窗、橫向紅白尾燈、雙色切削輪圈。近距 11,766、遠距 2,994、Ultra 102,800 面。NPC 與玩家共用車身，黃色計程車保留車頂燈。原創近似建模，不使用原廠 CAD、照片貼圖或商標圖檔。

### 大發 Delta 貨車（Alpha 1.9.6）
- 使用者提供綠色農用貨車照片，與 [1970 第一代 Delta 1500](https://cs.daihatsu-club.net/gallery_detail.php?ddlb_model=44&id=538)、[第一代 Delta 2000 綠色車頭](https://www.webcg.net/articles/-/50552)、[1971 Delta 2000 可見外型](https://en.daihatsu-club.net/sub-model/daihatsu-delta-medium-duty-truck-i-u10-53) 造型相符；[Daihatsu 原廠歷史資料](https://www.daihatsu.com/company/history/products_1907.html) 確認 1970 年推出 Delta 1500/2000。未確認照片車型、完整年式、實際輪距及尺寸，故標示遊戲近似尺寸，不冒稱官方規格。
- 原創獨立曲面、四圓燈、直柵、外凸長支架後視鏡、草綠色鈑金、農用紅字風格、三面開放式低貨斗及梯形底盤。沒有嵌入原照或縮減其他模型。貨車選單包含 Carry 和 Delta，NPC 也會出現 Delta。外觀由使用者驗收。

### Mercedes-AMG C43 W206 專屬結構（Alpha 1.9.7）
- 使用者提供白色直瀑式水箱護罩、黑色玻璃車頂、運動前保桿及多幅輪圈參考圖，選擇 W206 AMG C43 4MATIC 風格。[Mercedes-AMG 2023 原廠補充手冊](https://static.oneweb.mercedes-benz.com/css-oom-assets/en-sa/pdf/mercedes-amg-c-class-owners-manual-supplement-september-2023-1.pdf#page=56) 確認長寬軸距及高度，另參考 [C43 原廠英國型錄三視圖](https://autocatalogarchive.com/wp-content/uploads/2023/04/Mercedes-Clase-C-2023-UK.pdf#page=56) 的前懸 .835 m、後懸 1.091 m、輪距 1.593/1.604 m，以及 [2023 C43 車尾照片](https://www.planetcarsz.com/carros/mercedes-amg-c-43-sedan-2023) 四圓排氣管。車高因地區與輪胎配備不同，此版本採原廠手冊 1.450 m。
- 獨立三廂長車頭、雙隆起引擎蓋、直柵護罩、分離 LED 投射燈，黑色全景頂、細長分體尾燈與實際四組圓形金屬排氣出口，20 吋風格交叉多幅輪圈。近距 12,113／遠距 3,051／Ultra 102,521 三角面；非原廠 CAD、未使用官方商標素材或照片貼圖。只修改 C-Class，玩家與 NPC 同模型；外觀由使用者驗收。
