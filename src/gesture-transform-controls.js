(function () {
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  const pointFromTouch = (touch) => ({
    x: touch.clientX,
    y: touch.clientY,
  });

  const distance = (first, second) => {
    const dx = second.x - first.x;
    const dy = second.y - first.y;
    return Math.hypot(dx, dy);
  };

  const angle = (first, second) => Math.atan2(second.y - first.y, second.x - first.x) * (180 / Math.PI);

  const shortestAngleDelta = (value) => {
    let delta = value;

    while (delta > 180) delta -= 360;
    while (delta < -180) delta += 360;

    return delta;
  };

  const isUiEvent = (event) => Boolean(event.target.closest("[data-ar-ui]"));

  AFRAME.registerComponent("gesture-transform-controls", {
    schema: {
      minScale: { type: "number", default: 0.45 },
      maxScale: { type: "number", default: 2.8 },
      scaleStep: { type: "number", default: 0.14 },
      rotationStep: { type: "number", default: 18 },
      dragRotateSpeed: { type: "number", default: 0.45 },
    },

    init: function () {
      this.baseScale = this.el.object3D.scale.x || 1;
      this.baseRotationY = THREE.MathUtils.radToDeg(this.el.object3D.rotation.y);
      this.currentScale = this.baseScale;
      this.currentRotationY = this.baseRotationY;
      this.touchGesture = null;
      this.mouseGesture = null;

      this.onTouchStart = this.onTouchStart.bind(this);
      this.onTouchMove = this.onTouchMove.bind(this);
      this.onTouchEnd = this.onTouchEnd.bind(this);
      this.onMouseDown = this.onMouseDown.bind(this);
      this.onMouseMove = this.onMouseMove.bind(this);
      this.onMouseUp = this.onMouseUp.bind(this);
      this.onWheel = this.onWheel.bind(this);
      this.onPointerDown = this.onPointerDown.bind(this);
      this.onPointerMove = this.onPointerMove.bind(this);
      this.onPointerUp = this.onPointerUp.bind(this);

      document.addEventListener("touchstart", this.onTouchStart, { passive: false });
      document.addEventListener("touchmove", this.onTouchMove, { passive: false });
      document.addEventListener("touchend", this.onTouchEnd, { passive: false });
      document.addEventListener("touchcancel", this.onTouchEnd, { passive: false });
      document.addEventListener("mousedown", this.onMouseDown);
      document.addEventListener("mousemove", this.onMouseMove);
      document.addEventListener("mouseup", this.onMouseUp);
      document.addEventListener("wheel", this.onWheel, { passive: false });
      document.addEventListener("pointerdown", this.onPointerDown, { passive: false });
      document.addEventListener("pointermove", this.onPointerMove, { passive: false });
      document.addEventListener("pointerup", this.onPointerUp, { passive: false });
      document.addEventListener("pointercancel", this.onPointerUp, { passive: false });

      this.applyTransform();
    },

    remove: function () {
      document.removeEventListener("touchstart", this.onTouchStart);
      document.removeEventListener("touchmove", this.onTouchMove);
      document.removeEventListener("touchend", this.onTouchEnd);
      document.removeEventListener("touchcancel", this.onTouchEnd);
      document.removeEventListener("mousedown", this.onMouseDown);
      document.removeEventListener("mousemove", this.onMouseMove);
      document.removeEventListener("mouseup", this.onMouseUp);
      document.removeEventListener("wheel", this.onWheel);
      document.removeEventListener("pointerdown", this.onPointerDown);
      document.removeEventListener("pointermove", this.onPointerMove);
      document.removeEventListener("pointerup", this.onPointerUp);
      document.removeEventListener("pointercancel", this.onPointerUp);
    },

    zoomIn: function () {
      this.setScale(this.currentScale * (1 + this.data.scaleStep));
    },

    zoomOut: function () {
      this.setScale(this.currentScale / (1 + this.data.scaleStep));
    },

    rotateLeft: function () {
      this.rotateBy(-this.data.rotationStep);
    },

    rotateRight: function () {
      this.rotateBy(this.data.rotationStep);
    },

    rotateBy: function (degrees) {
      this.setRotationY(this.currentRotationY + degrees);
    },

    resetTransform: function () {
      this.currentScale = this.baseScale;
      this.currentRotationY = this.baseRotationY;
      this.applyTransform();
    },

    setScale: function (scale) {
      this.currentScale = clamp(scale, this.data.minScale, this.data.maxScale);
      this.applyTransform();
    },

    setRotationY: function (degrees) {
      this.currentRotationY = degrees;
      this.applyTransform();
    },

    applyTransform: function () {
      this.el.object3D.scale.setScalar(this.currentScale);
      this.el.object3D.rotation.y = THREE.MathUtils.degToRad(this.currentRotationY);
    },

    onTouchStart: function (event) {
      if (isUiEvent(event)) return;

      if (event.touches.length === 1) {
        const touch = pointFromTouch(event.touches[0]);
        this.touchGesture = {
          type: "drag",
          startX: touch.x,
          startRotationY: this.currentRotationY,
        };
        event.preventDefault();
        return;
      }

      if (event.touches.length >= 2) {
        const first = pointFromTouch(event.touches[0]);
        const second = pointFromTouch(event.touches[1]);

        this.touchGesture = {
          type: "pinch",
          startDistance: Math.max(distance(first, second), 1),
          startAngle: angle(first, second),
          startScale: this.currentScale,
          startRotationY: this.currentRotationY,
        };

        event.preventDefault();
      }
    },

    onTouchMove: function (event) {
      if (!this.touchGesture || isUiEvent(event)) return;

      if (this.touchGesture.type === "drag" && event.touches.length === 1) {
        const touch = pointFromTouch(event.touches[0]);
        const deltaX = touch.x - this.touchGesture.startX;

        this.setRotationY(this.touchGesture.startRotationY + deltaX * this.data.dragRotateSpeed);
        event.preventDefault();
        return;
      }

      if (event.touches.length >= 2) {
        const first = pointFromTouch(event.touches[0]);
        const second = pointFromTouch(event.touches[1]);
        const nextDistance = Math.max(distance(first, second), 1);
        const nextAngle = angle(first, second);
        const scaleRatio = nextDistance / this.touchGesture.startDistance;
        const rotationDelta = shortestAngleDelta(nextAngle - this.touchGesture.startAngle);

        this.currentScale = clamp(this.touchGesture.startScale * scaleRatio, this.data.minScale, this.data.maxScale);
        this.currentRotationY = this.touchGesture.startRotationY + rotationDelta;
        this.applyTransform();
        event.preventDefault();
      }
    },

    onTouchEnd: function (event) {
      if (event.touches.length === 0) {
        this.touchGesture = null;
        return;
      }

      if (event.touches.length === 1) {
        const touch = pointFromTouch(event.touches[0]);
        this.touchGesture = {
          type: "drag",
          startX: touch.x,
          startRotationY: this.currentRotationY,
        };
      }
    },

    onMouseDown: function (event) {
      if (event.button !== 0 || isUiEvent(event)) return;

      this.mouseGesture = {
        startX: event.clientX,
        startRotationY: this.currentRotationY,
      };
    },

    onMouseMove: function (event) {
      if (!this.mouseGesture) return;

      const deltaX = event.clientX - this.mouseGesture.startX;
      this.setRotationY(this.mouseGesture.startRotationY + deltaX * this.data.dragRotateSpeed);
    },

    onMouseUp: function () {
      this.mouseGesture = null;
    },

    onWheel: function (event) {
      if (isUiEvent(event)) return;

      event.preventDefault();

      if (event.deltaY < 0) {
        this.zoomIn();
      } else {
        this.zoomOut();
      }
    },

    onPointerDown: function (event) {
      if (event.pointerType === "mouse" || isUiEvent(event)) return;

      this.pointerGesture = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startRotationY: this.currentRotationY,
      };
      event.preventDefault();
    },

    onPointerMove: function (event) {
      if (!this.pointerGesture || event.pointerId !== this.pointerGesture.pointerId || isUiEvent(event)) return;

      const deltaX = event.clientX - this.pointerGesture.startX;
      this.setRotationY(this.pointerGesture.startRotationY + deltaX * this.data.dragRotateSpeed);
      event.preventDefault();
    },

    onPointerUp: function (event) {
      if (this.pointerGesture && event.pointerId === this.pointerGesture.pointerId) {
        this.pointerGesture = null;
      }
    },
  });

  const setupButtons = () => {
    const getControls = () => {
      const modelRoot = document.querySelector("#model-root");
      return modelRoot && modelRoot.components["gesture-transform-controls"];
    };
    const actions = {
      "zoom-in": (controls) => controls.zoomIn(),
      "zoom-out": (controls) => controls.zoomOut(),
      "rotate-left": (controls) => controls.rotateLeft(),
      "rotate-right": (controls) => controls.rotateRight(),
      reset: (controls) => controls.resetTransform(),
    };

    document.querySelectorAll("[data-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const controls = getControls();
        const action = actions[button.dataset.action];

        if (controls && action) {
          action(controls);
        }

        button.blur();
      });
    });
  };

  const setupTrackingStatus = () => {
    const sceneEl = document.querySelector("a-scene");
    const targetEl = document.querySelector("#tracking-target");
    const statusEl = document.querySelector("#tracking-status");

    if (!sceneEl || !targetEl || !statusEl) return;

    sceneEl.addEventListener("arReady", () => {
      statusEl.textContent = "Ready";
    });

    sceneEl.addEventListener("arError", () => {
      statusEl.textContent = "Camera error";
    });

    targetEl.addEventListener("targetFound", () => {
      statusEl.textContent = "Tracking";
    });

    targetEl.addEventListener("targetLost", () => {
      statusEl.textContent = "Searching";
    });
  };

  const setup = () => {
    setupButtons();
    setupTrackingStatus();
  };

  document.addEventListener("ar-scene-ready", setup);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup);
  } else {
    setup();
  }
})();
