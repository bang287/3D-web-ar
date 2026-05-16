(function () {
  const STORAGE_KEY = "mindar-aframe-studio-config";

  const DEFAULT_CONFIG = {
    targetImageSrc: "https://cdn.jsdelivr.net/gh/hiukim/mind-ar-js@1.2.5/examples/image-tracking/assets/card-example/card.png",
    targetMindSrc: "https://cdn.jsdelivr.net/gh/hiukim/mind-ar-js@1.2.5/examples/image-tracking/assets/card-example/card.mind",
    modelSrc: "https://cdn.jsdelivr.net/gh/hiukim/mind-ar-js@1.2.5/examples/image-tracking/assets/card-example/softmind/scene.gltf",
    targetWidth: 1,
    targetHeight: 0.552,
    planeOpacity: 0.18,
    modelPositionX: 0,
    modelPositionY: -0.05,
    modelPositionZ: 0.08,
    modelRotationX: 0,
    modelRotationY: 0,
    modelRotationZ: 0,
    modelScale: 0.005,
    minScale: 0.45,
    maxScale: 2.8,
    scaleStep: 0.14,
    rotationStep: 18,
    dragRotateSpeed: 0.45,
    warmupTolerance: 3,
    missTolerance: 8,
    enableAnimation: true,
  };

  const numberFields = new Set([
    "targetWidth",
    "targetHeight",
    "planeOpacity",
    "modelPositionX",
    "modelPositionY",
    "modelPositionZ",
    "modelRotationX",
    "modelRotationY",
    "modelRotationZ",
    "modelScale",
    "minScale",
    "maxScale",
    "scaleStep",
    "rotationStep",
    "dragRotateSpeed",
    "warmupTolerance",
    "missTolerance",
  ]);

  const readStoredConfig = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    } catch {
      return null;
    }
  };

  const readQueryConfig = () => {
    const params = new URLSearchParams(window.location.search);
    const config = {};

    Object.keys(DEFAULT_CONFIG).forEach((key) => {
      if (params.has(key)) {
        config[key] = params.get(key);
      }
    });

    return Object.keys(config).length ? config : null;
  };

  const sanitizeConfig = (input) => {
    const config = { ...DEFAULT_CONFIG, ...(input || {}) };

    numberFields.forEach((key) => {
      const value = Number(config[key]);
      config[key] = Number.isFinite(value) ? value : DEFAULT_CONFIG[key];
    });

    config.planeOpacity = Math.min(Math.max(config.planeOpacity, 0), 1);
    config.modelScale = Math.max(config.modelScale, 0.0001);
    config.minScale = Math.max(config.minScale, 0.05);
    config.maxScale = Math.max(config.maxScale, config.minScale + 0.05);
    config.scaleStep = Math.max(config.scaleStep, 0.01);
    config.rotationStep = Math.max(config.rotationStep, 1);
    config.dragRotateSpeed = Math.max(config.dragRotateSpeed, 0.05);
    config.warmupTolerance = Math.max(Math.round(config.warmupTolerance), 1);
    config.missTolerance = Math.max(Math.round(config.missTolerance), 1);
    config.enableAnimation = config.enableAnimation === true || config.enableAnimation === "true";

    return config;
  };

  const loadConfig = () => sanitizeConfig(readQueryConfig() || readStoredConfig() || DEFAULT_CONFIG);

  const saveConfig = (config) => {
    const cleanConfig = sanitizeConfig(config);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanConfig));
    return cleanConfig;
  };

  const resetConfig = () => {
    localStorage.removeItem(STORAGE_KEY);
    return sanitizeConfig(DEFAULT_CONFIG);
  };

  const vector = (x, y, z) => `${x} ${y} ${z}`;

  const createViewerScene = (configInput) => {
    const config = sanitizeConfig(configInput);
    const scene = document.createElement("a-scene");
    scene.setAttribute(
      "mindar-image",
      `imageTargetSrc: ${config.targetMindSrc}; warmupTolerance: ${config.warmupTolerance}; missTolerance: ${config.missTolerance};`
    );
    scene.setAttribute("color-space", "sRGB");
    scene.setAttribute("renderer", "colorManagement: true, physicallyCorrectLights");
    scene.setAttribute("vr-mode-ui", "enabled: false");
    scene.setAttribute("device-orientation-permission-ui", "enabled: false");
    scene.setAttribute("loading-screen", "enabled: false");
    scene.setAttribute("embedded", "");
    scene.dataset.targetMindSrc = config.targetMindSrc;

    const assets = document.createElement("a-assets");
    const targetImage = document.createElement("img");
    targetImage.id = "card-target";
    targetImage.alt = "";
    targetImage.src = config.targetImageSrc;

    const modelAsset = document.createElement("a-asset-item");
    modelAsset.id = "avatar-model";
    modelAsset.setAttribute("src", config.modelSrc);

    assets.append(targetImage, modelAsset);

    const camera = document.createElement("a-camera");
    camera.setAttribute("position", "0 0 0");
    camera.setAttribute("look-controls", "enabled: false");

    const target = document.createElement("a-entity");
    target.id = "tracking-target";
    target.setAttribute("mindar-image-target", "targetIndex: 0");

    const plane = document.createElement("a-plane");
    plane.setAttribute("src", "#card-target");
    plane.setAttribute("width", String(config.targetWidth));
    plane.setAttribute("height", String(config.targetHeight));
    plane.setAttribute("position", "0 0 0");
    plane.setAttribute("rotation", "0 0 0");
    plane.setAttribute("material", `transparent: true; opacity: ${config.planeOpacity}`);

    const modelRoot = document.createElement("a-entity");
    modelRoot.id = "model-root";
    modelRoot.dataset.configPosition = vector(config.modelPositionX, config.modelPositionY, config.modelPositionZ);
    modelRoot.dataset.configRotation = vector(config.modelRotationX, config.modelRotationY, config.modelRotationZ);
    modelRoot.setAttribute("position", vector(config.modelPositionX, config.modelPositionY, config.modelPositionZ));
    modelRoot.setAttribute("rotation", vector(config.modelRotationX, config.modelRotationY, config.modelRotationZ));
    modelRoot.setAttribute("scale", "1 1 1");
    modelRoot.setAttribute(
      "gesture-transform-controls",
      `minScale: ${config.minScale}; maxScale: ${config.maxScale}; scaleStep: ${config.scaleStep}; rotationStep: ${config.rotationStep}; dragRotateSpeed: ${config.dragRotateSpeed}`
    );

    const model = document.createElement("a-gltf-model");
    model.setAttribute("src", "#avatar-model");
    model.dataset.configModelSrc = config.modelSrc;
    model.dataset.configModelScale = String(config.modelScale);
    model.setAttribute("position", "0 0 0");
    model.setAttribute("rotation", "0 0 0");
    model.setAttribute("scale", vector(config.modelScale, config.modelScale, config.modelScale));

    if (config.enableAnimation) {
      model.setAttribute("animation-mixer", "");
    }

    modelRoot.append(model);
    target.append(plane, modelRoot);
    scene.append(assets, camera, target);

    return scene;
  };

  window.ARStudio = {
    DEFAULT_CONFIG,
    STORAGE_KEY,
    createViewerScene,
    loadConfig,
    resetConfig,
    sanitizeConfig,
    saveConfig,
    vector,
  };
})();
