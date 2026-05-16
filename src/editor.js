(function () {
  const q = (selector) => document.querySelector(selector);
  const qa = (selector) => Array.from(document.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  const fields = qa("[data-field]");
  const menuButtons = qa(".menu-strip button");
  const treeRows = qa(".tree-row");
  const assetTabs = qa(".asset-tabs button");
  const assetTools = qa(".asset-tool");
  const assetTiles = qa(".asset-tile");
  const inspectorTabs = qa(".inspector-tabs button");
  const modeButtons = qa(".viewport-toolbar .tool-group:first-child .icon-button");
  const saveButton = q("#save-config");
  const resetButton = q("#reset-view");
  const exportButton = q("#export-config");
  const addAssetButton = q(".add-asset");
  const openArLink = q("#open-ar");
  const logicButton = q(".run-strip .toolbar-command:nth-child(2)");
  const clearSelectionButton = q("[aria-label='Clear selection']");
  const saveState = q("#save-state");
  const output = q("#config-output");
  const targetImage = q("#preview-target-image");
  const previewPlane = q("#preview-plane");
  const previewModelRoot = q("#preview-model-root");
  const previewModel = q("#preview-model");
  const previewStage = q(".preview-stage");
  const modelSourceName = q("#model-source-name");
  const targetSourceName = q("#target-source-name");
  const targetSourceThumb = q("#target-source-thumb");
  const selectedLabel = q("#selected-object-label");
  const selectedName = q(".selected-object strong");
  const selectedSubtitle = q(".selected-object span");
  const objectIcon = q(".object-icon");
  const memoryValue = q(".memory-row strong");

  const objectMeta = {
    scene: { label: "AR 辨識場景", subtitle: "Image tracking scene", icon: "box", sections: ["assets", "transform", "gestures"] },
    target: { label: "Image Target", subtitle: "card.mind", icon: "scan-line", sections: ["assets"] },
    model: { label: "3D Model", subtitle: "scene.gltf", icon: "cuboid", sections: ["transform", "assets"] },
    gestures: { label: "Gesture Controls", subtitle: "Pinch / rotate / wheel", icon: "hand", sections: ["gestures"] },
    assets: { label: "素材庫", subtitle: "Project assets", icon: "folder", sections: ["assets"] },
  };

  const menuDefs = {
    file: [
      ["save", "保存專案"],
      ["export", "匯出 JSON"],
      ["import", "匯入 JSON"],
      ["reset-project", "重設專案"],
    ],
    window: [
      ["select-scene", "選取場景"],
      ["select-target", "選取辨識圖"],
      ["select-model", "選取 3D 模型"],
      ["select-gestures", "選取手勢"],
      ["toggle-left", "顯示/隱藏左欄"],
      ["toggle-right", "顯示/隱藏右欄"],
    ],
    help: [
      ["component-library", "A-Frame 元件庫"],
      ["open-inspector", "開啟 Inspector"],
      ["validate-assets", "檢查素材"],
      ["open-target", "開啟 Target 圖"],
      ["reset-transform", "重設模型位置"],
    ],
  };

  const importInput = document.createElement("input");
  const commandPalette = document.createElement("div");
  const componentLibrary = document.createElement("aside");
  const toast = document.createElement("div");

  const componentResources = [
    {
      title: "A-Frame Core",
      type: "Official",
      url: "https://github.com/aframevr/aframe",
      description: "A-Frame 主框架，包含 entity-component 架構、gltf-model、animation、light、raycaster 等核心元件。",
    },
    {
      title: "A-Frame Inspector",
      type: "Official",
      url: "https://github.com/aframevr/aframe-inspector",
      description: "官方 3D 視覺檢查器，可調整 position、rotation、scale 與 component 屬性。",
      action: "open-inspector",
    },
    {
      title: "A-Frame Docs",
      type: "Docs",
      url: "https://aframe.io/docs/1.7.0/",
      description: "官方文件，查 primitives、components、entity API 與 inspector 使用方式。",
    },
    {
      title: "MindAR + A-Frame",
      type: "AR",
      url: "https://github.com/hiukim/mind-ar-js",
      description: "目前 image tracking 使用的核心套件，負責 target 辨識與 A-Frame anchor。",
    },
    {
      title: "aframe-extras",
      type: "Component",
      url: "https://github.com/c-frame/aframe-extras",
      description: "常用 A-Frame 擴充套件；本專案目前用它載入 glTF animation-mixer。",
    },
  ];

  let config = window.ARStudio.loadConfig();
  let selectedObject = "model";
  let activeTool = "select";
  let dragState = null;

  const setText = (element, text) => {
    if (element) element.textContent = text;
  };

  const setupGeneratedUi = () => {
    importInput.type = "file";
    importInput.accept = "application/json,.json";
    importInput.hidden = true;

    commandPalette.id = "command-palette";
    commandPalette.hidden = true;

    componentLibrary.id = "component-library";
    componentLibrary.hidden = true;
    componentLibrary.innerHTML = `
      <div class="component-library-header">
        <div>
          <strong>A-Frame 元件庫</strong>
          <span>GitHub / docs / inspector</span>
        </div>
        <button type="button" data-component-close aria-label="Close component library" title="Close">
          <i data-lucide="x"></i>
        </button>
      </div>
      <div class="component-library-list">
        ${componentResources
          .map(
            (resource) => `
              <article class="component-card">
                <div>
                  <span>${resource.type}</span>
                  <strong>${resource.title}</strong>
                </div>
                <p>${resource.description}</p>
                <div class="component-card-actions">
                  ${resource.action ? `<button type="button" data-command="${resource.action}">開啟工具</button>` : ""}
                  <a href="${resource.url}" target="_blank" rel="noreferrer">GitHub / Docs</a>
                </div>
              </article>
            `
          )
          .join("")}
      </div>
    `;

    toast.id = "studio-toast";
    toast.setAttribute("role", "status");

    document.body.append(importInput, commandPalette, componentLibrary, toast);
  };

  const fixLabels = () => {
    setText(q(".brand-name"), "WebAR Studio");
    ["檔案", "視窗", "幫助"].forEach((text, index) => setText(menuButtons[index], text));
    setText(openArLink?.querySelector("span"), "執行");
    setText(logicButton?.querySelector("span"), "邏輯");
    setText(saveButton?.querySelector("span"), "保存專案");
    setText(q(".scene-tree-panel h2"), "場景物件");
    setText(treeRows[0]?.querySelector("span"), "AR 辨識場景");
    setText(treeRows[1]?.querySelector("span"), "Image Target");
    setText(treeRows[2]?.querySelector("span"), "3D Model");
    setText(treeRows[3]?.querySelector("span"), "Gesture Controls");
    setText(q(".memory-row span"), "設定使用量");
    setText(q(".memory-row strong"), "總共 0KB");
    ["素材庫", "模組", "辨識圖"].forEach((text, index) => setText(assetTabs[index], text));
    setText(addAssetButton?.querySelector("span"), "新增素材");
    setText(assetTiles[0]?.querySelector("span:last-child"), "預設素材");
    setText(assetTiles[2]?.querySelector("span:last-child"), "AR 素材包");
    setText(q(".scene-tab span"), "場景");
    setText(q("details:nth-of-type(1) summary"), "素材來源");
    setText(q("details:nth-of-type(3) summary"), "手勢控制");
  };

  const wireStaticDataset = () => {
    ["file", "window", "help"].forEach((menu, index) => {
      if (menuButtons[index]) menuButtons[index].dataset.menu = menu;
    });

    ["scene", "target", "model", "gestures"].forEach((objectId, index) => {
      if (treeRows[index]) treeRows[index].dataset.select = objectId;
    });

    ["default", "target", "folder"].forEach((assetId, index) => {
      if (assetTiles[index]) assetTiles[index].dataset.asset = assetId;
    });

    ["text", "target", "model", "link"].forEach((toolId, index) => {
      if (assetTools[index]) assetTools[index].dataset.tool = toolId;
    });

    ["assets", "modules", "targets"].forEach((tabId, index) => {
      if (assetTabs[index]) assetTabs[index].dataset.assetTab = tabId;
    });

    ["select", "pan", "orbit"].forEach((mode, index) => {
      if (modeButtons[index]) modeButtons[index].dataset.mode = mode;
    });

    ["settings", "gestures"].forEach((tabId, index) => {
      if (inspectorTabs[index]) inspectorTabs[index].dataset.inspectorTab = tabId;
    });

    qa("details").forEach((detail, index) => {
      detail.dataset.section = ["assets", "transform", "gestures", "export"][index] || "extra";
    });
  };

  const showToast = (message, state = "ready") => {
    toast.textContent = message;
    toast.dataset.state = state;
    toast.classList.add("show");
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 1800);
  };

  const setSaveState = (text, state = "draft") => {
    saveState.textContent = text;
    saveState.dataset.state = state;
  };

  const getFileName = (value) => {
    try {
      const url = new URL(value, window.location.href);
      return decodeURIComponent(url.pathname.split("/").filter(Boolean).pop() || value);
    } catch {
      return value.split("/").filter(Boolean).pop() || value;
    }
  };

  const setFieldValue = (field, value) => {
    if (field.type === "checkbox") {
      field.checked = Boolean(value);
      return;
    }

    field.value = value;
  };

  const fillForm = () => {
    fields.forEach((field) => {
      setFieldValue(field, config[field.dataset.field]);
    });
  };

  const readForm = () => {
    const nextConfig = { ...config };

    fields.forEach((field) => {
      const key = field.dataset.field;
      nextConfig[key] = field.type === "checkbox" ? field.checked : field.value;
    });

    config = window.ARStudio.sanitizeConfig(nextConfig);
    return config;
  };

  const updateOutput = () => {
    output.value = JSON.stringify(config, null, 2);
  };

  const updateMemory = () => {
    const bytes = new Blob([JSON.stringify(config)]).size;
    const kb = Math.max(1, Math.ceil(bytes / 1024));
    setText(memoryValue, `總共 ${kb}KB`);
  };

  const applyPreview = () => {
    const position = window.ARStudio.vector(config.modelPositionX, config.modelPositionY, config.modelPositionZ);
    const rotation = window.ARStudio.vector(config.modelRotationX, config.modelRotationY, config.modelRotationZ);
    const scale = window.ARStudio.vector(config.modelScale, config.modelScale, config.modelScale);

    targetImage.setAttribute("src", config.targetImageSrc);
    previewPlane.setAttribute("width", String(config.targetWidth));
    previewPlane.setAttribute("height", String(config.targetHeight));
    previewPlane.setAttribute("material", `transparent: true; opacity: ${config.planeOpacity}`);
    previewModelRoot.setAttribute("position", position);
    previewModelRoot.setAttribute("rotation", rotation);
    previewModel.setAttribute("src", config.modelSrc);
    previewModel.setAttribute("scale", scale);

    if (config.enableAnimation) {
      previewModel.setAttribute("animation-mixer", "");
    } else {
      previewModel.removeAttribute("animation-mixer");
    }

    const modelName = getFileName(config.modelSrc);
    const targetName = getFileName(config.targetImageSrc);
    modelSourceName.textContent = modelName;
    targetSourceName.textContent = targetName;
    targetSourceThumb.style.backgroundImage = `url("${config.targetImageSrc}")`;

    if (selectedObject === "model") selectedSubtitle.textContent = modelName;
    if (selectedObject === "target") selectedSubtitle.textContent = getFileName(config.targetMindSrc);

    updateOutput();
    updateMemory();
  };

  const markDraft = () => {
    setSaveState("未保存", "draft");
    openArLink.href = "index.html";
  };

  const refreshFromForm = () => {
    readForm();
    applyPreview();
    markDraft();
  };

  const saveProject = (notify = true) => {
    config = window.ARStudio.saveConfig(readForm());
    applyPreview();
    fillForm();
    setSaveState("已保存", "saved");
    if (notify) showToast("專案已保存", "saved");
  };

  const resetProject = () => {
    config = window.ARStudio.resetConfig();
    fillForm();
    applyPreview();
    setSaveState("預設值", "default");
    showToast("已重設專案", "ready");
  };

  const resetTransform = () => {
    const defaults = window.ARStudio.DEFAULT_CONFIG;
    config = {
      ...config,
      modelPositionX: defaults.modelPositionX,
      modelPositionY: defaults.modelPositionY,
      modelPositionZ: defaults.modelPositionZ,
      modelRotationX: defaults.modelRotationX,
      modelRotationY: defaults.modelRotationY,
      modelRotationZ: defaults.modelRotationZ,
      modelScale: defaults.modelScale,
    };
    fillForm();
    applyPreview();
    markDraft();
    showToast("模型位置已重設", "ready");
  };

  const openExportPanel = () => {
    const exportDetails = q('[data-section="export"]');
    exportDetails.open = true;
    output.focus();
    output.select();
  };

  const exportConfig = async () => {
    updateOutput();
    openExportPanel();

    try {
      await navigator.clipboard.writeText(output.value);
      setSaveState("已複製", "copied");
      showToast("JSON 已複製", "saved");
    } catch {
      setSaveState("可匯出", "ready");
      showToast("JSON 已顯示在右側", "ready");
    }
  };

  const toggleComponentLibrary = (force) => {
    componentLibrary.hidden = typeof force === "boolean" ? !force : !componentLibrary.hidden;
    if (!componentLibrary.hidden) showToast("A-Frame 元件庫已開啟", "ready");
  };

  const openAFrameInspector = () => {
    const scene = q("a-scene");

    if (scene?.components?.inspector?.openInspector) {
      scene.components.inspector.openInspector();
      showToast("Inspector 已開啟", "saved");
      return;
    }

    const shortcut = new KeyboardEvent("keydown", {
      altKey: true,
      bubbles: true,
      code: "KeyI",
      ctrlKey: true,
      key: "i",
    });

    document.dispatchEvent(shortcut);
    window.dispatchEvent(shortcut);
    showToast("已送出 Ctrl+Alt+I；也可手動按快捷鍵", "ready");
  };

  const importConfigText = (text) => {
    try {
      config = window.ARStudio.sanitizeConfig(JSON.parse(text));
      fillForm();
      applyPreview();
      markDraft();
      showToast("JSON 已匯入", "saved");
    } catch {
      showToast("JSON 格式不正確", "error");
    }
  };

  const openCommandPalette = (menuId, anchor) => {
    const items = menuDefs[menuId] || [];
    const rect = anchor.getBoundingClientRect();

    commandPalette.innerHTML = `
      <div class="command-title">${anchor.textContent}</div>
      ${items.map(([command, label]) => `<button type="button" data-command="${command}">${label}</button>`).join("")}
    `;
    commandPalette.style.left = `${Math.max(8, rect.left)}px`;
    commandPalette.style.top = `${rect.bottom + 8}px`;
    commandPalette.hidden = false;
  };

  const closeCommandPalette = () => {
    commandPalette.hidden = true;
  };

  const setActiveTool = (tool) => {
    activeTool = tool;
    modeButtons.forEach((button) => button.classList.toggle("active", button.dataset.mode === tool));
    previewStage.dataset.tool = tool;
    showToast(tool === "pan" ? "平移模式" : tool === "orbit" ? "旋轉模式" : "選取模式", "ready");
  };

  const setInspectorTab = (tabId) => {
    inspectorTabs.forEach((button) => button.classList.toggle("active", button.dataset.inspectorTab === tabId));

    qa("details").forEach((detail) => {
      if (tabId === "gestures") {
        detail.open = detail.dataset.section === "gestures";
      } else {
        detail.open = detail.dataset.section === "assets" || detail.dataset.section === "transform";
      }
    });
  };

  const selectObject = (objectId) => {
    selectedObject = objectId;
    const meta = objectMeta[objectId] || objectMeta.model;

    treeRows.forEach((row) => row.classList.toggle("active", row.dataset.select === objectId));
    assetTiles.forEach((tile) => tile.classList.toggle("active", tile.dataset.asset === objectId || (objectId === "target" && tile.dataset.asset === "target")));
    selectedLabel.textContent = meta.label;
    selectedName.textContent = meta.label;
    selectedSubtitle.textContent =
      objectId === "model" ? getFileName(config.modelSrc) : objectId === "target" ? getFileName(config.targetMindSrc) : meta.subtitle;
    objectIcon.innerHTML = `<i data-lucide="${meta.icon}"></i>`;

    qa("details").forEach((detail) => {
      detail.open = meta.sections.includes(detail.dataset.section);
    });

    if (window.lucide) window.lucide.createIcons();
  };

  const focusField = (fieldName) => {
    const field = q(`[data-field="${fieldName}"]`);
    if (!field) return;
    field.focus();
    field.select?.();
  };

  const addAssetByUrl = () => {
    const value = window.prompt("貼上圖片、.mind、.glb 或 .gltf URL", config.modelSrc);
    if (!value) return;
    const lowerValue = value.toLowerCase();

    if (lowerValue.endsWith(".mind")) {
      config.targetMindSrc = value;
      selectObject("target");
    } else if (lowerValue.endsWith(".png") || lowerValue.endsWith(".jpg") || lowerValue.endsWith(".jpeg") || lowerValue.endsWith(".webp")) {
      config.targetImageSrc = value;
      selectObject("target");
    } else {
      config.modelSrc = value;
      selectObject("model");
    }

    fillForm();
    applyPreview();
    markDraft();
    showToast("素材已套用", "saved");
  };

  const validateAssets = async () => {
    const imageOk = await new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(true);
      image.onerror = () => resolve(false);
      image.src = config.targetImageSrc;
    });
    const hasMind = /\.mind($|\?)/i.test(config.targetMindSrc);
    const hasModel = /\.(glb|gltf)($|\?)/i.test(config.modelSrc);

    targetSourceThumb.classList.toggle("asset-ok", imageOk);
    targetSourceThumb.classList.toggle("asset-error", !imageOk);
    showToast(imageOk && hasMind && hasModel ? "素材檢查通過" : "請檢查素材 URL", imageOk && hasMind && hasModel ? "saved" : "error");
  };

  const runCommand = (command) => {
    closeCommandPalette();

    const commands = {
      save: () => saveProject(),
      export: () => exportConfig(),
      import: () => importInput.click(),
      "reset-project": () => resetProject(),
      "reset-transform": () => resetTransform(),
      "component-library": () => toggleComponentLibrary(true),
      "open-inspector": () => openAFrameInspector(),
      "toggle-left": () => document.body.classList.toggle("hide-left"),
      "toggle-right": () => document.body.classList.toggle("hide-right"),
      "select-scene": () => selectObject("scene"),
      "select-target": () => selectObject("target"),
      "select-model": () => selectObject("model"),
      "select-gestures": () => selectObject("gestures"),
      "open-target": () => window.open(config.targetImageSrc, "_blank", "noopener"),
      "validate-assets": () => validateAssets(),
    };

    commands[command]?.();
  };

  const handlePreviewPointerDown = (event) => {
    if (event.target.closest("button, a, input, textarea, summary")) return;

    selectObject("model");
    previewStage.setPointerCapture?.(event.pointerId);
    dragState = {
      startX: event.clientX,
      startY: event.clientY,
      startPositionX: config.modelPositionX,
      startPositionY: config.modelPositionY,
      startRotationX: config.modelRotationX,
      startRotationY: config.modelRotationY,
    };
  };

  const handlePreviewPointerMove = (event) => {
    if (!dragState) return;

    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;

    if (activeTool === "pan") {
      config.modelPositionX = Number((dragState.startPositionX + dx * 0.0015).toFixed(3));
      config.modelPositionY = Number((dragState.startPositionY - dy * 0.0015).toFixed(3));
    } else {
      config.modelRotationY = Math.round(dragState.startRotationY + dx * 0.35);
      config.modelRotationX = Math.round(clamp(dragState.startRotationX + dy * 0.35, -90, 90));
    }

    fillForm();
    applyPreview();
    markDraft();
  };

  const handlePreviewWheel = (event) => {
    event.preventDefault();
    selectObject("model");
    config.modelScale = Number(clamp(config.modelScale * (event.deltaY < 0 ? 1.08 : 0.92), 0.0001, 5).toPrecision(5));
    fillForm();
    applyPreview();
    markDraft();
  };

  const bindEvents = () => {
    fields.forEach((field) => {
      field.addEventListener("input", refreshFromForm);
      field.addEventListener("change", refreshFromForm);
    });

    menuButtons.forEach((button) => {
      button.addEventListener("click", (event) => {
        menuButtons.forEach((item) => item.classList.toggle("active", item === button));
        openCommandPalette(button.dataset.menu, button);
        event.stopPropagation();
      });
    });

    commandPalette.addEventListener("click", (event) => {
      const button = event.target.closest("[data-command]");
      if (button) runCommand(button.dataset.command);
    });

    componentLibrary.addEventListener("click", (event) => {
      const closeButton = event.target.closest("[data-component-close]");
      const commandButton = event.target.closest("[data-command]");

      if (closeButton) toggleComponentLibrary(false);
      if (commandButton) runCommand(commandButton.dataset.command);
    });

    document.addEventListener("click", (event) => {
      if (!event.target.closest("#command-palette, .menu-strip")) closeCommandPalette();
    });

    treeRows.forEach((row) => row.addEventListener("click", () => selectObject(row.dataset.select)));
    assetTiles.forEach((tile) => tile.addEventListener("click", () => selectObject(tile.dataset.asset === "target" ? "target" : "assets")));

    assetTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        assetTabs.forEach((item) => item.classList.toggle("active", item === tab));
        showToast(`${tab.textContent} 已選取`, "ready");
      });
    });

    assetTools.forEach((tool) => {
      tool.addEventListener("click", () => {
        const actions = {
          text: () => exportConfig(),
          target: () => {
            selectObject("target");
            focusField("targetImageSrc");
          },
          model: () => {
            selectObject("model");
            focusField("modelSrc");
          },
          link: () => window.open(config.targetImageSrc, "_blank", "noopener"),
        };

        actions[tool.dataset.tool]?.();
      });
    });

    modeButtons.forEach((button) => {
      if (button.dataset.mode) button.addEventListener("click", () => setActiveTool(button.dataset.mode));
    });

    inspectorTabs.forEach((tab) => tab.addEventListener("click", () => setInspectorTab(tab.dataset.inspectorTab)));
    addAssetButton.addEventListener("click", addAssetByUrl);
    saveButton.addEventListener("click", () => saveProject());
    resetButton.addEventListener("click", resetTransform);
    exportButton.addEventListener("click", exportConfig);
    clearSelectionButton.addEventListener("click", () => selectObject("scene"));
    logicButton.addEventListener("click", () => {
      selectObject("gestures");
      setInspectorTab("gestures");
    });

    openArLink.addEventListener("click", () => saveProject(false));

    importInput.addEventListener("change", async () => {
      const file = importInput.files?.[0];
      if (!file) return;
      importConfigText(await file.text());
      importInput.value = "";
    });

    previewStage.addEventListener("pointerdown", handlePreviewPointerDown);
    previewStage.addEventListener("pointermove", handlePreviewPointerMove);
    previewStage.addEventListener("pointerup", () => {
      dragState = null;
    });
    previewStage.addEventListener("pointercancel", () => {
      dragState = null;
    });
    previewStage.addEventListener("wheel", handlePreviewWheel, { passive: false });
    previewStage.addEventListener("dblclick", resetTransform);

    document.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveProject();
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "e") {
        event.preventDefault();
        exportConfig();
      }

      if (event.key === "Escape") closeCommandPalette();
    });
  };

  setupGeneratedUi();
  fixLabels();
  wireStaticDataset();
  bindEvents();

  if (window.lucide) {
    window.lucide.createIcons();
  }

  fillForm();
  applyPreview();
  selectObject("model");
  setActiveTool("select");
  setSaveState("未保存", "draft");
})();
