# 車款造型參考與建模備註 — Alpha 1.8

2026-12-31：依使用者要求將 50 款道路車型縮為六個品牌、每品牌一款台灣常見的代表車。這是以近年市場銷售與既有道路能見度選定的組合，而非宣稱每一品牌的全車系絕對銷量第一。因台灣休旅車普及而優先選擇 SUV；客運、貨車、救援車與原創戰車保留，計程車仍使用 Toyota 同款車體，沒有再引入其他乘用車品牌。

| 車型 / 代表世代 | 遊戲 L × W × H / 軸距 (m) | 個別特徵 | 原廠參考 |
|---|---|---|---|
| Toyota Corolla Cross（2025 小改款） | 4.460 × 1.825 × 1.620 / 2.640 | 蜂巢護罩、小改款雙光源燈、車頂與輪拱 | [Toyota Taiwan](https://www.toyota.com.tw/showroom/COROLLA%20CROSS/fullsepc.aspx) |
| Honda CR-V（2026 第六代） | 4.690 × 1.866 × 1.681 / 2.700 | 長車頭、蜂巢格柵、C 柱延伸尾燈 | [Honda Taiwan](https://www.honda-taiwan.com.tw/2026CR-V/) |
| Mercedes-Benz GLC（X254） | 4.716 × 1.890 × 1.640 / 2.888 | 寬盾形護罩、細長連接式尾燈、較長軸距 | [Mercedes-Benz Taiwan](https://www.mercedes-benz.com.tw/passengercars/models/compare.html/mercedes-benz-glc-vs-mercedes-benz-gle) |
| BMW X1（U11） | 4.500 × 1.845 × 1.642 / 2.692 | 雙腎型格柵、L 型燈、方正肩線 | [BMW Taiwan 規格表](https://www.bmw.com.tw/content/dam/bmw/marketTW/bmw_com_tw/technicaldata/x-series/221101-bmw-x1-u11-ix1-u11e-technical-data.pdf.asset.1667285454476.pdf#page=6) |
| Tesla Model Y（2025 Juniper） | 4.790 × 1.920 × 1.624 / 2.890 | 低車頭、貫穿燈、玻璃車頂、斜背 | [Tesla 規格](https://www.tesla.com/ownersmanual/modely/zh_tw/GUID-1E76B638-7B12-4D9A-8767-94B7F1E92A0E.html) · [新款造型](https://www.tesla.com/learn/introducing-new-model-y) |
| Mazda CX-5（KF 世代） | 4.575 × 1.845 × 1.680 / 2.700 | 盾形網格護罩、長鼻、環形尾燈 | [Mazda Taiwan 2025 年式](https://www.mazda.com.tw/news/news/20240801/) |

## 建模與驗證

- 每款車獨立撰寫在 `dist/models/`；`model-designs.mjs` 提供查詢，`precision-vehicle.mjs` 生成三維曲面、輪拱和車頭／尾燈組等幾何。不是套用同一個 SUV 外殼。近 11,036–11,562 triangles，遠 2,288–2,340 triangles；Canvas 與 WebGL 使用同一套 mesh。材質和車身光照依渲染器近似。
- 車長、寬、高與軸距是參考代表性世代的遊戲尺寸；部分為近似值，非所有台灣年式或配備的精確官方規格。實際車速及動力為遊戲平衡，碰撞外框則跟隨車款尺寸。
- 原創近似建模，未下載或嵌入原廠照片、CAD、實車掃描、商標圖檔；品牌文字僅辨識參考，不表示官方授權或背書。尚未逐一驗證實車每一曲面。
- `node --test tests/model-designs.test.mjs` 檢查獨立 mesh、燈具、LOD、邊界與軸距對齊，完整遊戲回歸用 `node --test`。實機 GPU 效能待驗證。
