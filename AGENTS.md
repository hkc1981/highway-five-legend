# AGENTS.md — 雪隧傳說（Xueshan Tunnel Legend）

## 1. 專案目標與基準

原創瀏覽器遊戲，以台灣國道五號、雪山隧道北返車流為靈感。重點是好玩、可信的交通行為、真實感、多樣性，以及手機也能順暢操作；不是複製其他遊戲，也不是駕訓或交通工程模擬器。

- 當前版本：**Alpha 1.9.7**（2027-01-01，精修 Mercedes-AMG C43 W206）。
- 線上遊戲：<https://highway-five-legend-kc.cuppedcarnation256.chatgpt.site/>
- Alpha 1.5 原始碼基準：`8d8116eb815f6dc3ec129be83ad6ba313f5b6099`（原 Sites Git repo）；GitHub 移植後的 commit ID 可能不同。
- 協作 Repo：<https://github.com/hkc1981/highway-five-legend>，主支 `main`。
- `README.md` 保存全部版本演進、原創素材與資料來源，舊版 changelog 的功能可能在新版已改變。
- 產品名稱已改為「雪隧傳說」，維持 highway-five-legend repo 與既有網站 URL。
- 偏好 AI-native 快速驗證：小步修改、可執行驗收、主動提出反例，保持簡單工具鏈；不要求 Loop Engineering、Docker 或 WSL。

## 2. 5 分鐘接手

```sh
git clone https://github.com/hkc1981/highway-five-legend.git
cd highway-five-legend
node --test
python -m http.server 4173 --directory dist
```

開啟 <http://localhost:4173/>。Windows 可改用 `py -m http.server 4173 --directory dist`。建議 Node.js 22+（原環境 v24.24.0）、Python 3。**沒有 npm 相依、bundler、後端或 build step；dist/ 就是可部署的原始碼**。不要用 file:// 直接開 HTML，以免 ES Modules 或音訊不能載入。其他 Agent 先完整讀本檔、README 與相關測試，再開始開發。

## 3. 模組地圖

| 檔案 | 責任 |
| --- | --- |
| `dist/index.html`, `style.css` | 選單、HUD、暫停、結果與響應式觸控介面 |
| `dist/game.mjs` | UI orchestration、輸入、RAF、固定 60 Hz 步進、音訊、HUD、render quality、本機記錄 |
| `dist/engine.mjs` | `createGame()`、`step(g,input,dt)`、`result()`；車輛、IDM 類跟車、碰撞、車損、側撞/翻覆、倒車、NPC 反應與砲彈 |
| `dist/traffic-events.mjs` | Seeded 動態事件、駕駛個性、連環碰撞、救援狀態機、警車/救護車/消防車、事件紀錄及 NPC 變道 |
| `dist/pedestrians.mjs` | 行人圓形 footprint vs 車體 OBB、可用車門空間、下車/行走/避障/回車、車輛煞停及 overlap 修正 |
| `dist/panic.mjs` | 目擊爆炸、個人恐懼、恐慌急煞、速度限制、鄰近 NPC 傳播、衰退及恢復 |
| `dist/turret-camera.mjs` | 360° 砲塔相機 pose、world-to-camera projection、near/frustum clipping |
| `dist/render.mjs` | Canvas 主 renderer、模型/行人/effects、瞄準線、WebGL 與 Canvas fallback 的合成 |
| `dist/webgl-world.mjs` | WebGL 2 PBR 近似材質/光照、roadChunk、GLSL shader、mesh cache、depth buffer |
| `dist/turret-road.mjs` | 2D 模式任意砲塔角度的道路/地形；共享 WebGL 世界 mesh，使用原創植被/材質 |
| `dist/road-scene.mjs` | 一般 Canvas 路景、山景、植被、隧道細節與程序材質 |
| `dist/vehicle-mesh.mjs` | 程序建模、車燈、輪胎、玻璃、客運與可旋轉砲塔、LOD、車損形變 |
| `dist/catalog.mjs` | 品牌、車型、顏色、模型尺寸與物理外框 |
| `dist/model-designs.mjs`, `dist/models/*.mjs`, `dist/precision-vehicle.mjs` | 十款獨立車身曲面控制點、玻璃輪廓、軸距、前後燈與護罩幾何；共用 tessellation 而非共用車殼；遠距、一般、選配超精細 LOD |
| `dist/daihatsu-delta-mesh.mjs` | 第一代大發 Delta 獨立老式 cab-over、四圓燈直柵、鋼保桿、長桿鏡、開放貨斗、鋼輪與梯架；近距 11,504／遠距 3,424／Ultra 99,488。貨車系列可選、NPC 共用；尺寸為近似。 |
| `dist/c43-mesh.mjs` | W206 AMG C43 專屬長車頭、直瀑格柵、運動前保桿、全景玻璃頂、四出圓形排氣及交叉多幅輪圈；近距 12,113／遠距 3,051／Ultra 102,521 面。玩家/NPC 同模型。 |
| `dist/corolla-cross-mesh.mjs` | 2025 Corolla Cross 小改款獨立 SUV 曲面、同色蜂巢、黑色方圓輪拱、銀護板、水平尾燈、雙色輪圈；近距 11,766／遠距 2,994／Ultra 102,800 三角面。玩家、NPC、計程車共用車身。 |
| `dist/model3-mesh.mjs` | 2024 Tesla Model 3 Highland 獨立低車頭、溜背玻璃頂、C 型尾燈、隱藏把手及 Photon 型輪圈；近距 11,302／遠距 2,814／Ultra 101,174 三角面。 |
| `dist/crv-mesh.mjs` | 2026 Honda CR-V e:HEV Prestige 獨立 SUV 曲面、長車頭、細燈、六角護罩、D 柱 L 型燈組及三片側窗、黑色輪圈，近距約 1.15 萬三角面。 |
| `dist/swift-mesh.mjs` | 第四代 Swift 專屬曲面、前後燈組、貝殼引擎蓋、懸浮車頂、五幅雙色輪圈；低／高／Ultra 共 3,056／12,116／99,222 面；軟體深度渲染燈組可見性 regression。 |
| `dist/carry-mesh.mjs` | Carry 專屬 cab-over 鈑金、車窗、輪拱、鋼輪、梯形底盤及開放貨台，不使用乘用車 loft；近距 13,156、遠距 3,972、Ultra 100,036 三角面。 |
| `dist/vehicle-surface.mjs`, `dist/vehicle-raster.mjs` | 焊接法線、連續曲面著色、車輛深度緩衝，選車靜態預覽及有限近距 Canvas fallback |
| `dist/vehicle-preview.mjs` | 選單按需渲染實際車頭／車側／車尾 3D 預覽；可選約十萬三角面 |
| `VEHICLE_REFERENCES.md` | 原廠參考連結、代表性尺寸與模型限制；非官方授權 CAD |
| `dist/geodata.mjs`, `map.mjs` | 地理座標、壓縮路線、OSM raster 模式、DTM 匯入、小地圖及事件/恐懼標記 |
| `dist/controls.mjs` | 多路輸入 ownership、觸控釋放、mobile layout、render profiles |
| `dist/collision-audio.mjs` | 依撞擊類型、速度、距離、視角選擇 audio cue、音量、pan |
| `dist/assets/`, `dist/audio/` | 原創 WebP 圖集及遊戲 MP3，必須跟著部署 |
| `tests/*.test.mjs` | 無外部相依套件的確定性 regression tests |
| `.openai/hosting.json` | 原 Sites 靜態部署配置（dist），不是憑證。一般靜態 hosting 不依賴它 |

### 世界與模擬

- `g = createGame(scenario, vehicle, spec)`；`step(g,input,1/60)`。共享狀態 `g.player`、`g.cars`、`g.world`；事件以 `g.time` 秒數為準，不綁渲染 FPS。使用 seeded RNG 及固定 dt 重現 bug。核心模擬不得依賴 DOM/GPU/網路。
- s 表示沿道路里程（m），x 相對道路中央（m），y 高度；絕對 world X = `roadCenter(s)+x`。速度 m/s、角度 rad；HUD km/h。yaw 與砲塔旋轉獨立。
- `ROAD.length=2600`，入口 140m、出口 2470m，為約 13km 真實路線的遊戲壓縮。車道中心 -1.75/+1.75m，隧道雙實線，遊戲沙盒可駛上 raised shoulder。
- `camera` cockpit/chase，`rearView` 手動後視。坦克視角與砲塔世界 heading/射線共用 basis；手動後視暫時 override，砲塔旋轉/回正後恢復。
- 行人從有空間的車門外出現（半徑 0.43m），走路、手勢、回車須避開車輛 OBB 及其他行人。車輛遇行人煞停。無路可下車就等待，不讓人穿車；移動殘骸造成的重疊由 physics 修正。
- 乘用車與小型商用車均採獨立模型與匹配物理尺寸。Ultra LOD 重新取樣樣條曲線，七款乘用車約 100k–107k 三角面；只在明確選取超精細預覽，或桌機 WebGL 的玩家車啟用。近距一般 mesh 約 11k、遠距約 2.3k；手機行駛禁止 Ultra。每次最多保留一個 ultra CPU/GPU 模型。Canvas 展示採深度緩衝，行駛中以低 LOD depth raster 玩家車、一般 polygon NPC 控制 CPU 負載。
- NPC 有 attention/patience/caution/assertiveness。恐懼是有衰退的連續狀態，直接目擊及鄰近車急煞反應可傳播，影響速度、跟車距離、避讓、回車和急煞，不只是畫面動畫。
- 坦克砲彈為直線 swept segment（無 homing，最近交點），命中留下獨立不可再被擊毀的燒毀碰撞體、碎片、火焰與黑煙。Dynamic mode 會啟動救援事件。車損視覺與碰撞 state 不可脫節。
- 地理來源見 README：國道控制點近似資料、OSM contributors · ODbL（只在玩家選擇 OSM 模式時取 tile，非遊戲 geometry）、內政部 2024 DTM 20m（實際官方格網未附，玩家可匯入 TWD97 TM2 zone 121 ASCII / XYZ / JSON；僅地表，非隧道）。

## 4. 使用者明確要求（不要回退）

車款採逐台精修，包含玩家車與所有 NPC；相同車款共用各 LOD，約一萬面即可，先對準原廠比例及辨識特徵。每台改好即上線，由使用者逐台做視覺驗收，不自行宣稱外觀已驗收。

1. 車輛、道路、人與隧道要提高真實感；七品牌各一款乘用車（Corolla Cross、CR-V、C-Class、3 Series、Model 3、Mazda3 5D、Swift），另外保留小型商用車 Carry、大發 Delta 與 Town Ace Van，多種顏色、保留客運（原創台灣客運風格塗裝）、M1A2T 外型參考戰車與救援車。模型與素材必須原創，不複製別的遊戲資產或精確商標美術。
2. 前後車流持續供給，中央堵塞應同時擋住兩車道；NPC 會排隊、按喇叭、等待、下車抗議、走路避障並回車，發生事故後會有連鎖反應。
3. M1A2T 外型參考戰車，遊戲內虛構尺寸與動作參數，360° 獨立砲塔與連動視角、直線砲彈、低沉音效、爆炸後碎片火煙與殘骸、恐懼行為。撞擊有速度相關車損及歪轉/翻滾/飛起，不使用左右平移假轉向。
4. 手機友善：油門旁為倒退/煞停，反向踏板先減速至零再換檔；同時按兩踏板只煞車。獨立多指輸入、轉向/砲塔/發射可並行，不遮住核心場景。Alpha 1.6 手機隱藏手動 D/R，方向狀態及踏板提示隨物理更新；踩踏板時按實際行進方向自動切換相機（砲塔主動旋轉可暫時獨立瞄準）。
5. 保持 2.6km 短局、前後視角、倒車、小地圖（附近/全路線/OSM）、音效可開關、道路與實線細節。若加全長約13km，應做可選模式而不是取消短局。
6. 事件模式可選 classic/dynamic/dense。影響遊戲性而非只有隨機動畫。任何新功能都要保持已有操作與七款乘用車、三款小型商用車、客運及戰車可用。

### 操作

桌面：W/↑ 油門；S/↓ 煞車；A/D 或 ←/→ 轉向；G 停車切 D/R；C ACC；V cockpit/chase；R 後視；Q/E 坦克砲塔旋轉、Space 發砲、HUD 回正；P/Esc 暫停，M 聲音。手機：螢幕轉向按鈕、正向及反向踏板、視角及砲塔/發砲按鈕。

## 5. 測試及 Definition of Done

```sh
node --test
node tests/turret-pedestrian-panic.test.mjs
node tests/traffic-events.test.mjs
git diff --check
```

| 測試檔 | 驗收內容 |
| --- | --- |
| directional-pedals.test.mjs | 觸控方向轉換、煞停後換檔、ACC、雙踏板 |
| engine.test.mjs | 三場景 × 五類可駕車種、IDM、堵塞、碰撞、倒車、砲彈、車型、音效 |
| featured-vehicles.test.mjs | 七款乘用車、三款小型商用車、坦克與客運可選、可玩與 NPC 出現 |
| model-designs.test.mjs | 十款個別曲面、燈具及車輪細節、近遠距 mesh/LOD、物理尺寸及快取 |
| geodata.test.mjs | 路線與 TWD97、DTM、WebGL 幾何 |
| mobile.test.mjs | Multitouch ownership、 release、viewport、render profiles |
| traffic-events.test.mjs | 六類動態事件、連環撞擊、救援、失效與 classic 模式 |
| turret-pedestrian-panic.test.mjs | OBB、行人下車空間與無重疊行走，360° 相機/直線砲彈對齊，燒毀殘骸、恐懼傳播與恢復 |

每個 bug 先用實際反例重現，再修正並新增最小回歸測試；八組測試全過、`git diff --check` 通過。不得為通過測試而移除 assertion。以 deterministic 驗證為主，不用任意修改 seed 避開錯誤。

手動 smoke：房車及坦克各開一局，油門/煞車/轉向/倒車/視角/暫停，小地圖。停在中央觀察兩側排隊、下車抗議及不重疊，坦克旋轉 0/90/180/270°、檢查瞄準與爆炸、恐懼連鎖、救援清場。比較 Canvas / WebGL 2；測 390×844/844×390、多指與音效。記錄錯誤 console、FPS 和真實裝置。

Alpha 1.5 已部署基準：上述七組測試全部通過，且雲端瀏覽器 Canvas fallback 實際試過砲塔側轉。該環境沒有 WebGL 2；新 shader 的真實 GPU 表現、iPhone/Android 多指與最後材質修改仍待實機驗證。不要把自動測試等同完整實機體驗驗收。

## 6. 建議後續（不是已完成的需求）

- **P0 實機修正**：車體/行人 occlusion 和 OBB，撞飛/翻滾車體與行人避碰；隧道內貼壁、旋轉到側向/後向的相機；GPU 與 Canvas 一致、frame time 與恐懼傳播是否自然。現有行人是 sprite，不是 rigged 3D；2D 任意視角 texture 是近似。
- **P1 NPC 多樣性**：個性、憤怒/恐懼/恢復差異、避障路徑、車流事件與救援的連鎖。避免所有 NPC 同步或永遠塞死。
- **P1 視覺與效能**：車身材質、光照、行人動畫、LOD、instancing/物件池與行動端 GPU profiling；以實際截圖和效能衡量，不宣稱未量測的百分比提升。
- **P2 地理與可玩性**：可選長路線/短局、地形真實資料、隨機事件及重玩價值。真實 DTM 原始格網須合法取得再匯入；OSM attribution 保留。商業化、雲端存檔、多人同步與 CI 尚未實作。
- **P2 工程品質**：可加入 GitHub Actions Node tests、瀏覽器 smoke/視覺回歸及 profiling；優先保留低相依工具鏈。

## 7. Agent 工作方式與交付

1. 檢查 `git status -sb`、branch、remote、歷史與 README；repo 有使用者改動時先合併或確認，**不 force push**。
2. 選定最小且可驗證的修改範圍，提出可重現反例；完成修改、全套測試、試玩，更新 README 版本與本檔相關內容。
3. 提交 source、tests 和新增素材。不要提交 token、憑證、使用者私人資料、暫存檔、調試截圖或大型原始素材。
4. 以 GitHub repo 為外部協作端。GitHub push 不會自動更新原 Sites 網站；要發佈既有 Site，須有該 Site 權限，沿用原 .openai/hosting.json 與 audience，不另建 Site、不改 access policy。也可將 dist 放於其他靜態 host。
5. 回報版本、commit SHA、已執行的測試、實際驗證和限制。使用者希望逐車款獨立建模，將一般模型維持約一萬面，以原廠造型辨識度而不是面數衡量品質；使用者親自進行車款視覺驗收，不需 Agent 自行做瀏覽器多視角驗收。確認遠端 refs/部署結果，不假稱已 push 或已 deploy。
