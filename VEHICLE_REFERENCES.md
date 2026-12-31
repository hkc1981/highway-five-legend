# 車款造型參考與建模備註 — Alpha 1.7

2026-12-31：依據各製造商官網、型錄、規格資料重新建立 50 個道路車輛的獨立原創 3D 外型；同一台車的計程車、快捷選車與不同車色重用其正確車體。Mazda3 sedan/hatch 為兩套外型。戰車為虛構原創模型，不在原廠來源範圍。

- 本表是**造型及比例參考**，不是官方授權 CAD 或精確逆向工程。沒有下載或嵌入原廠照片、商標圖檔或模型。
- 原廠有不同市場、年份、車身長度及配備；車型用代表性世代，數字為遊戲採用的代表性或近似數值，並非逐一認證的台灣規格。商用底盤的車廂、總長及塗裝尤其因車身廠不同而異。
- 參考來源為查到的公開原廠資料；部分只提供產品頁或型錄節錄。Yaris 是 APAC 舊款掀背，Sienta 參考日本第三代，Delica 參考台灣舊款；大型客運底盤參考 Volvo 9700、Scania Touring、Hino RM 的形體，保留原創台灣客運風格。
- 建模：dist/model-designs.mjs 存尺寸、軸距、車身輪廓及前後燈型；dist/model-fascia.mjs 存原創幾何外觀；dist/vehicle-mesh.mjs 組合兩級 LOD，Canvas/WebGL 共享模型。新增改款應使用新的 design key 而非舊 variant hash。
- 碰撞車體長寬與同款模型一致；遊戲轉向、加速仍然依車種平衡，非官方駕駛物理。車牌及品牌文字、車色為遊戲示意，品牌和型號不表示原廠背書。

| 車型 | 遊戲 L × W × H / 軸距 (m) | 前燈 / 尾燈 / 水箱護罩 | 原廠參考 |
|---|---|---|---|
| TOYOTA COROLLA ALTIS | 4.630 × 1.780 × 1.435 / 2.700 | sweep / sweep / lowerTrap | [官網／型錄](https://www.toyota.com.tw/showroom/ALTIS/fullsepc.aspx) |
| HONDA CIVIC | 4.555 × 1.802 × 1.415 / 2.735 | thin / civic / honeycomb | [官網／型錄](https://www.honda-taiwan.com.tw/2025CIVIC/index/file/CIVIC.pdf#page=10) |
| NISSAN SENTRA | 4.648 × 1.815 × 1.447 / 2.712 | sweep / angular / vMotion | [官網／型錄](https://new.nissan.com.tw/nissan/cars/spec/sentra) |
| MAZDA MAZDA3 | 4.660 × 1.795 × 1.440 / 2.725 | narrow / circles / shield | [官網／型錄](https://mazda.com.tw/globalassets/cars/mazda3/pdf/2026_mazda3_spec_202603.pdf#page=1) |
| BMW 3 SERIES | 4.713 × 1.827 × 1.440 / 2.851 | double / lshape / kidney | [官網／型錄](https://www.bmw.com.tw/content/dam/bmw/marketTW/bmw_com_tw/technicaldata/3-series/260130-bmw-3-series-sedan-g20-technical-data.pdf.asset.1769768981509.pdf?logActivity=true#page=6) |
| MERCEDES C-CLASS | 4.751 × 1.820 × 1.438 / 2.865 | sweep / triangular / diamond | [官網／型錄](https://www.mercedes-benz.com.tw/passengercars/models/saloon/c-class/overview.html) |
| LEXUS ES | 4.975 × 1.865 × 1.445 / 2.870 | arrow / arrow / spindle | [官網／型錄](https://lexuscdn.lexus.com.tw/lexusweb/upload/car/2025010915061944815302.pdf#page=5) |
| TESLA MODEL 3 | 4.720 × 1.850 × 1.440 / 2.875 | narrow / cshape / closed | [官網／型錄](https://www.tesla.com/ownersmanual/model3/zh_tw/GUID-56562137-FC31-4110-A13C-9A9FC6657BF0.html) |
| HYUNDAI ELANTRA | 4.710 × 1.825 × 1.430 / 2.720 | angular / bar / parametric | [官網／型錄](https://www.hyundai.com/worldwide/en/newsroom/detail/0000001306?category=product&topic=product-cars) |
| TOYOTA RAV4 | 4.600 × 1.855 × 1.680 / 2.690 | split / angular / rugged | [官網／型錄](https://www.toyota.com.tw/showroom/RAV4/fullsepc.aspx) |
| HONDA CR-V | 4.690 × 1.866 × 1.681 / 2.700 | thin / pillar / honeycomb | [官網／型錄](https://www.honda-taiwan.com.tw/2026CR-V/) |
| NISSAN X-TRAIL | 4.690 × 1.840 × 1.730 / 2.705 | split / angular / vMotion | [官網／型錄](https://new.nissan.com.tw/nissan/cars/spec/x-trail) |
| MAZDA CX-5 | 4.690 × 1.860 × 1.690 / 2.815 | narrow / circles / shield | [官網／型錄](https://www.mazda.com.tw/globalassets/cars/cx-5/pdf/2026_mazda-cx-5_brochure_2.pdf#page=46) |
| VOLKSWAGEN TIGUAN | 4.539 × 1.842 × 1.658 / 2.680 | bar / bar / vw | [官網／型錄](https://www.volkswagen.com.tw/idhub/content/dam/onehub_pkw/importers/tw/brochure/20250612/MY25_The%20all-new%20Tiguan%20Brochure_250612.pdf#page=21) |
| LEXUS NX | 4.660 × 1.865 × 1.660 / 2.690 | arrow / bar / spindle | [官網／型錄](https://lexuscdn.lexus.com.tw/lexusweb/upload/car/20250110144305B451L2LI.pdf#page=35) |
| TESLA MODEL Y | 4.790 × 1.920 × 1.624 / 2.890 | bar / glowbar / closed | [官網／型錄](https://www.tesla.com/ownersmanual/modely/zh_tw/) |
| BMW X3 | 4.755 × 1.920 × 1.660 / 2.865 | double / lshape / kidneyTall | [官網／型錄](https://www.bmw.com.tw/content/dam/bmw/marketTW/bmw_com_tw/technicaldata/x-series/20260112%20-bmw-x3-g45-x3m50-technical-data.pdf#page=6) |
| HYUNDAI TUCSON | 4.640 × 1.865 × 1.665 / 2.755 | pixels / fang / parametric | [官網／型錄](https://www1.hyundai.com/eu/en/models/new-tucson/technical-data.html) |
| TOYOTA COROLLA CROSS | 4.460 × 1.825 × 1.620 / 2.640 | arrow / sweep / rugged | [官網／型錄](https://www.toyota.com.tw/showroom/COROLLA_CROSS/fullsepc.aspx) |
| HONDA FIT | 4.090 × 1.695 × 1.525 / 2.530 | round / cshape / small | [官網／型錄](https://www.honda-taiwan.com.tw/Auto/Cars/FIT) |
| MAZDA MAZDA3/HATCH | 4.460 × 1.795 × 1.435 / 2.725 | narrow / circles / shield | [官網／型錄](https://mazda.com.tw/globalassets/cars/mazda3/pdf/2026_mazda3_spec_202603.pdf#page=1) |
| VOLKSWAGEN GOLF | 4.282 × 1.789 × 1.483 / 2.619 | bar / lshape / vw | [官網／型錄](https://www.volkswagen.com.tw/idhub/content/dam/onehub_pkw/importers/tw/brochure/20250512/The%20new%20Golf%20%E5%9E%8B%E9%8C%84%200512.pdf#page=33) |
| SUZUKI SWIFT | 3.860 × 1.735 × 1.500 / 2.450 | angular / vertical / smallHex | [官網／型錄](https://www.taiwansuzuki.com.tw/cars/swift) |
| TOYOTA YARIS | 4.140 × 1.730 × 1.500 / 2.550 | sweep / vertical / lowerTrap | [官網／型錄](https://content.toyota.com.ph/uploads/vehicles/3/001_3_1632878032940_000.pdf#page=5) |
| FORD FOCUS WAGON | 4.693 × 1.844 × 1.504 / 2.700 | sweep / sweep / honeycomb | [官網／型錄](https://media.ford.com/content/dam/fordmedia/Europe/documents/en/2021/FordFocus2021_TechSpecs.pdf#page=4) |
| VOLVO V60 | 4.778 × 1.850 × 1.432 / 2.872 | hammer / pillar / volvo | [官網／型錄](https://www.volvocars.com/tw/cars/v60/specifications/) |
| SKODA OCTAVIA | 4.698 × 1.829 × 1.468 / 2.686 | angular / arrow / upright | [官網／型錄](https://www.skoda.com.tw/_doc/af580a2e-a806-4ea6-8f22-8a86462f3e24#page=2) |
| SUBARU LEVORG | 4.755 × 1.795 × 1.500 / 2.670 | arrow / cshape / upright | [官網／型錄](https://www.subaru.asia/tw/en/news/15/subaru-launches-brand-new-model-in-singapore-the-subaru-levorg) |
| TOYOTA SIENTA | 4.260 × 1.695 × 1.695 / 2.750 | round / vertical / small | [官網／型錄](https://toyota.jp/pages/contents/sienta/003_p_001/pdf/sienta_spec_202501.pdf#page=1) |
| TOYOTA ALPHARD | 4.995 × 1.850 × 1.935 / 3.000 | split / bar / luxury | [官網／型錄](https://www.toyota.com.tw/showroom/ALPHARD/fullsepc.aspx) |
| MERCEDES V-CLASS | 5.140 × 1.928 × 1.901 / 3.200 | sweep / pillar / diamond | [官網／型錄](https://www.mercedes-benz.com.tw/passengercars/models/van/v-class/overview.html) |
| MITSUBISHI DELICA | 4.800 × 1.795 × 1.960 / 2.895 | vertical / vertical / rugged | [官網／型錄](https://www.mitsubishi-motors.com.tw/cmcpublished/download/DELICA.pdf#page=75) |
| VOLKSWAGEN CADDY | 4.500 × 1.855 × 1.832 / 2.755 | thin / pillar / vw | [官網／型錄](https://www.volkswagen-vans.co.uk/en/new-vehicles/caddy.html/__layer/layers/showrooms/caddy/caddy-dimensions-and-tech-specs/master.layer) |
| TOYOTA GR86 | 4.265 × 1.775 × 1.310 / 2.575 | sweep / cshape / lowerTrap | [官網／型錄](https://www.toyota.com.tw/showroom/GR86/fullsepc.aspx) |
| BMW 2 SERIES | 4.537 × 1.838 × 1.390 / 2.741 | double / angular / kidney | [官網／型錄](https://www.bmw.com.tw/content/dam/bmw/marketTW/bmw_com_tw/download/e-brochure/bmw-2%20coupe-g42-brochure.pdf.asset.1664274728285.pdf#page=22) |
| MAZDA MX-5 | 3.915 × 1.735 × 1.230 / 2.310 | narrow / circles / small | [官網／型錄](https://mazda.com.tw/globalassets/cars/mx-5/pdf/2026_mazda-mx-5_spec_12.pdf#page=1) |
| FORD MUSTANG | 4.810 × 1.916 × 1.400 / 2.720 | triple / triple / honeycomb | [官網／型錄](https://media.ford.com/content/dam/fordmedia/Europe/de/Produkte/PKW/Mustang/TechSpec_Mustang_MY24.50_DE_05.09.2024.pdf#page=2) |
| NISSAN Z | 4.380 × 1.845 × 1.315 / 2.550 | round / doubleBar / rectangle | [官網／型錄](https://www.nissanusa.com/content/dam/Nissan/us/vehicle-brochures/2025/2025-nissan-z-brochure-en.pdf#page=10) |
| FORD RANGER | 5.370 × 1.918 × 1.884 / 3.270 | cshape / vertical / rugged | [官網／型錄](https://www.ford.com.au/trucks-and-vans/ranger/?gclsrc=aw.ds&searchid=aw_22235465728_175589115595_771418447883_b__g__ford+ranger+hybrid) |
| TOYOTA HILUX | 5.325 × 1.855 × 1.815 / 3.085 | sweep / vertical / upright | [官網／型錄](https://www.toyota.com.tw/showroom/HILUX/fullsepc.aspx) |
| ISUZU D-MAX | 5.265 × 1.870 × 1.790 / 3.125 | arrow / vertical / vMotion | [官網／型錄](https://www.isuzu.co.uk/vehicles/isuzu-d-max-dl40/) |
| TOYOTA TOWN ACE | 4.275 × 1.675 × 2.100 / 2.650 | round / vertical / small | [官網／型錄](https://www.toyota.com.tw/showroom/TOWNACE/fullsepc.aspx) |
| ISUZU N-SERIES | 6.200 × 2.040 × 2.720 / 3.365 | vertical / rectangle / vMotion | [官網／型錄](https://isuzucv.com/en/nseries/nseries_diesel_gallery) |
| HINO 300 | 6.160 × 1.995 × 2.740 / 3.430 | angular / rectangle / upright | [官網／型錄](https://www.hino.com.tw/upload/carpage/cars/202604/20260416142305GABPAAA8.pdf#page=2) |
| HINO 500 | 9.900 × 2.490 × 3.400 / 5.800 | angular / rectangle / upright | [官網／型錄](https://www.hino.com.tw/upload/carpage/cars/202111/20211113020603Q1BA45RQ.pdf#page=1) |
| ISUZU F-SERIES | 9.600 × 2.490 × 3.360 / 5.500 | vertical / rectangle / vMotion | [官網／型錄](https://www.isuzucv.com/en/app/site/pdf?file=2026F-SeriesBrochure_Final.pdf#page=8) |
| FUSO FIGHTER | 10.500 × 2.490 × 3.450 / 6.050 | double / rectangle / rectangle | [官網／型錄](https://assets.mitsubishi-fuso.com/fusoassets/2019/07/19FIGHTER_CARGO_BR_5SF3A2A195.pdf#page=1) |
| VOLVO COACH | 12.400 × 2.550 × 3.650 / 6.900 | hammer / pillar / volvo | [官網／型錄](https://www.volvobuses.com/en/coaches/coaches/volvo-9700/specifications.html) |
| SCANIA COACH | 12.100 × 2.550 × 3.650 / 6.000 | angular / vertical / upright | [官網／型錄](https://www.scania.com/content/dam/www/market/uk/bus---coach/new-generation-scania-touring/New%20Generation%20Scania%20Touring%20Product%20Brochure.pdf#page=10) |
| HINO RM | 11.900 × 2.490 × 3.500 / 6.000 | rectangle / rectangle / lowerTrap | [官網／型錄](https://www.hino.com.tw/car.aspx?16=) |
