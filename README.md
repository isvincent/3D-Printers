# 3D 印表機原理館

用瀏覽器走進一座 3D 工坊，看懂 3D 印表機怎麼把檔案變成實物。場景裡的機器都會動，可以拖曳旋轉、點人物對話，也能親手改參數。

![首頁畫面](icons/cover.jpg)

## 內容

工坊正中央是一臺放大二十倍的 CoreXY 印表機，照著網頁裡即時算出的切片路徑一層一層列印。導覽共 20 個單元、89 個步驟，每個單元最後有一題小測驗。

| 層 | 單元 | 可以動手做的事 |
| --- | --- | --- |
| 1 | 什麼是 3D 列印 | 看完整流程與發展年表 |
| 2 | 建模與網格 | 改三角形數量、修補破洞 |
| 3 | 切片 | 換模型、層高、填充樣式與密度，即時重新切片 |
| 4 | G-code 與主機板 | 送出指令，看小印表機照做 |
| 5 | 線材與擠出機 | 調整壓力與速度、試回抽 |
| 6 | 熱端剖面 | 改溫度與流量、關掉風扇看熱蠕變 |
| 7 | 運動機構 | 換圖形、轉皮帶輪、讓馬達唱歌 |
| 8 | 熱床與第一層 | 調噴嘴高度、自動調平、彎鋼板取件 |
| 9 | 一層一層堆疊 | 換模型與線材、逐層檢視 |
| 10 | 感測與控制 | 換 PID 參數、開關輸入整形 |
| 11 | 材料試驗 | 六種材料拉伸比較 |
| 12 | 填充與強度 | 鐵球落下試驗、抓起零件丟丟看 |
| 13 | 光固化列印 | 調曝光時間、看分子連成網 |
| 14 | 粉末燒結 | 把粉末變透明，看裡面的零件 |
| 15 | 金屬列印 | 調雷射功率與速度，找緻密區 |
| 16 | 七大製程 | 看另外四種製程運作 |
| 17 | 後處理 | 拆支撐、換砂紙號數 |
| 18 | 故障診斷 | 八種失敗，附隨機考題 |
| 19 | 列印一棟房子 | 調整混凝土牆的高度 |
| 20 | 安全與環保 | 開關排風，看微粒濃度變化 |

## 操作

| 動作 | 電腦 | 手機、平板 |
| --- | --- | --- |
| 旋轉 | 按住左鍵拖曳 | 單指拖曳 |
| 縮放 | 滾輪 | 雙指開合 |
| 平移 | 按住右鍵拖曳 | 雙指拖曳 |
| 回到全景 | 左上角按鈕或 <kbd>Home</kbd> | 左上角按鈕 |
| 上一步、下一步 | <kbd>←</kbd> <kbd>→</kbd> | 下方箭頭 |
| 開始或暫停自動導覽 | <kbd>空白鍵</kbd> | 下方黃色按鈕 |
| 和人物說話、看零件說明 | 點一下 | 點一下 |
| 跳到任一單元 | 右側層滑桿或目錄 | 右側層滑桿或目錄 |

設定裡可以選完整或精華導覽，也能調整語音、語速、白天傍晚夜間與畫質。

## 上傳到 GitHub Pages

1. 在 GitHub 建立新的儲存庫。
2. 把這個資料夾裡的檔案全部上傳，`index.html` 要在最上層。`dist/` 不用上傳。
3. 進入儲存庫的 **Settings → Pages**，Source 選 **Deploy from a branch**，分支選 `main`、資料夾選 `/ (root)`，按 **Save**。
4. 等一兩分鐘，網址會是 `https://帳號.github.io/儲存庫名稱/`。

網站不需要編譯，所有路徑都是相對路徑，放在子目錄也能執行。`.nojekyll` 請一起上傳。

## 在自己的電腦預覽

直接雙擊 `index.html` 無法執行，因為瀏覽器不允許從檔案載入模組。請用本機伺服器：

```bash
node tools/serve.mjs
```

再打開 <http://localhost:5400>。沒有 Node.js 時，可改用 `python -m http.server 5400`。

## 檔案架構

```
├── index.html               首頁
├── manifest.webmanifest     PWA 設定
├── sw.js                    離線快取（清單由 release.py 產生）
├── css/style.css            版面與 RWD
├── fonts/                   標題字型與授權
├── icons/                   圖示、分享封面
├── js/
│   ├── main.js              啟動、導覽、介面
│   ├── stage.js             鏡頭、光源、標註、畫質調整
│   ├── slicer.js            網頁內的切片引擎與線材網格
│   ├── kit.js               建模工具與螢幕儀表
│   ├── people.js            人物與動作
│   ├── speech.js            語音導覽
│   ├── audio.js             音效
│   ├── world.js             展區位置
│   ├── data/units.js        導覽文字、鏡頭、測驗
│   └── stations/            各展區的模型與互動
├── vendor/                  第三方函式庫與授權
├── tools/                   預覽、字型裁切、打包工具
├── LICENSE
└── THIRD-PARTY-NOTICES.md
```

## 修改內容

- 導覽文字、鏡頭位置與測驗題都在 `js/data/units.js`。
- 標題字型只包含用到的字。加了新字後，下載 [Chiron GoRound TC](https://github.com/chiron-fonts/chiron-go-round-tc) 的可變字型，執行 `python tools/font.py 字型路徑`（需要 `pip install fonttools brotli`）。
- **每次修改後都要執行 `python tools/release.py`**。它會更新離線快取的版本，並重新打包 `dist/3d-printer-principles.zip`。沒有執行的話，看過網站的人會一直看到舊版。

## 使用的技術

| 技術 | 用途 |
| --- | --- |
| Three.js | 幾何模型、光源、陰影與鏡頭 |
| Rapier | 落球試驗與零件抓取 |
| Tone.js | 馬達、風扇與操作音效 |
| GSAP | 鏡頭移動 |
| Web Speech API | 臺灣華語語音導覽 |
| Service Worker、Web App Manifest | 安裝與離線使用 |

沒有使用 Babylon.js、CesiumJS 與 MapLibre：Babylon.js 和 Three.js 功能重疊，後兩者是地圖工具，這個主題用不到。

## 語音

語音由裝置提供，網站只使用臺灣華語（zh-TW）。裝置沒有這種語音時，導覽會改用字幕自動前進。Windows 可在「設定 → 時間與語言 → 語音」加入「中文（台灣）」。

## 哪些是示意

- 切片路徑、三角形數量是網頁實際計算的結果。時間與材料用量是依常見線寬與速度估算，不等於切片軟體的報價。
- 列印層高、熱床起伏、熔池與馬達都放大過，發光的熱線是為了讓人看見溫度，實際塑膠不會發光。
- 材料強度與溫度是常見範圍，會因廠牌與列印參數改變。落球試驗與微粒濃度是教學示意，不是實測數據。

## 參考資料

- 金屬列印燃油噴嘴：[3DPrint.com](https://3dprint.com/284243/ge-aviation-announces-100000th-3d-printed-fuel-nozzle-shipped-from-auburn-plant/)
- 列印社區 Wolf Ranch：[NBC News](https://www.nbcnews.com/business/real-estate/take-look-worlds-largest-3d-printed-housing-development-rcna196302)
- 列印微粒排放：[美國環保署](https://epa.gov/sciencematters/epa-researchers-continue-study-emissions-3d-printers)、[PubMed 26741485](https://pubmed.ncbi.nlm.nih.gov/26741485/)
- 發展年表：[Wikibooks 3D Printing/History](https://en.wikibooks.org/wiki/3D_Printing/History)。各來源對專利申請與取得的年份寫法不一，本站以申請或取得分別註明。
- 七大製程分類：ISO/ASTM 52900

## 授權

程式碼採 MIT 授權。第三方元件見 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
