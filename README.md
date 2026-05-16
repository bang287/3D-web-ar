# Interactive 3D WebAR

這是一個純靜態的 MindAR + A-Frame image tracking 範例。掃描官方 card target 後，頁面會把 3D glTF 模型固定在圖片上方，並支援手機手勢與底部按鈕操作。

現在也包含一個類似 MAKAR / Unity 排版的編輯工作台：

```text
http://localhost:8080/editor.html
```

在工作台調整素材 URL、模型位置、旋轉、比例與手勢參數後按 Save，再開啟 AR 頁面即可套用同一份設定。

工作台現在支援：

- 場景樹選取 Scene / Image Target / 3D Model / Gesture Controls
- 右側 Inspector 依選取項目切換設定區
- 中間 3D 預覽可拖曳旋轉模型、滾輪縮放模型
- Pan / Orbit / Select 工具切換
- 保存專案、重設模型位置、匯出 JSON、匯入 JSON
- 素材工具可快速定位 target、model URL，並檢查素材 URL
- 執行前會先保存設定，再開啟 AR viewer

## Run

相機權限需要 `localhost` 或 HTTPS，請不要直接用 `file://` 開啟。

在專案資料夾啟動任一靜態伺服器：

```powershell
node dev-server.mjs
```

也可以用系統內建或其他靜態伺服器：

```powershell
py -m http.server 8080
```

如果你的環境沒有 `py`，也可以用：

```powershell
npx serve . -l 8080
```

然後開啟：

```text
http://localhost:8080
```

編輯工作台：

```text
http://localhost:8080/editor.html
```

手機要測試時，最穩定的方式是部署到 HTTPS，例如 Netlify、GitHub Pages，或使用支援 HTTPS 的本機 tunnel。

## Test Target

第一版使用 MindAR 官方範例素材：

- Target image: <https://cdn.jsdelivr.net/gh/hiukim/mind-ar-js@1.2.5/examples/image-tracking/assets/card-example/card.png>
- Target data: <https://cdn.jsdelivr.net/gh/hiukim/mind-ar-js@1.2.5/examples/image-tracking/assets/card-example/card.mind>
- 3D model: <https://cdn.jsdelivr.net/gh/hiukim/mind-ar-js@1.2.5/examples/image-tracking/assets/card-example/softmind/scene.gltf>

## Controls

- 單指左右滑動：旋轉模型
- 雙指 pinch：放大或縮小模型
- 雙指 twist：旋轉模型
- 底部按鈕：縮小、左轉、重設、右轉、放大
- 滑鼠拖曳：桌面測試旋轉
- 滑鼠滾輪：桌面測試縮放

所有互動只改 `#model-root` 的 scale 與 rotation，不會改 MindAR 的 `#tracking-target` anchor，所以追蹤定位會保持穩定。

## Replace Assets

要換成自己的圖片與模型時：

1. 用 MindAR compiler 把圖片做成 `.mind`。
2. 把 `.mind`、target image、`.glb/.gltf` 放到可被網頁讀取的位置。
3. 在 `editor.html` 填入素材 URL 並調整 Transform。
4. 按 Save 後開啟 `index.html` 測試 AR。
5. 如果模型太大或太小，先調整工作台裡的 Model scale，再用 AR 頁面的手勢做展示時縮放。

## References

- MindAR Quick Start: <https://hiukim.github.io/mind-ar-js-doc/quick-start/overview/>
- MindAR events: <https://hiukim.github.io/mind-ar-js-doc/examples/events-handling/>
- A-Frame entity transform: <https://aframe.io/docs/1.7.0/core/entity.html>
- ARWT reference: <https://github.com/ToughNutToCrack/ARWT>
