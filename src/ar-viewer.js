(function () {
  const config = window.ARStudio.loadConfig();
  const mount = document.querySelector("#ar-scene-mount");
  const targetLink = document.querySelector("#target-link");
  const editorLink = document.querySelector("#editor-link");

  if (targetLink) {
    targetLink.href = config.targetImageSrc;
  }

  if (editorLink) {
    editorLink.href = "editor.html";
  }

  if (mount) {
    mount.replaceWith(window.ARStudio.createViewerScene(config));
    document.dispatchEvent(new CustomEvent("ar-scene-ready"));
  }
})();
