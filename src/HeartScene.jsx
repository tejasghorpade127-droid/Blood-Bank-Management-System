import { useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  Box3,
  DirectionalLight,
  MathUtils,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import heartModelUrl from "./heart.glb?url";

export default function HeartScene() {
  const hostRef = useRef(null);
  const modelRef = useRef(null);
  const dragRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);
  const [sceneError, setSceneError] = useState("");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new WebGLRenderer({ alpha: true, antialias: true });
    } catch (error) {
      console.error("Could not initialize the interactive heart.", error);
      setSceneError("A 3D preview is unavailable in this browser.");
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.className = "heart-scene-canvas";
    renderer.domElement.setAttribute("aria-hidden", "true");
    renderer.domElement.style.touchAction = "none";
    host.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0.15, 13.5);
    scene.add(new AmbientLight("#F6EFE7", 1.75));

    const keyLight = new DirectionalLight("#E8C8BD", 3.3);
    keyLight.position.set(-4, 6, 8);
    scene.add(keyLight);
    const fillLight = new DirectionalLight("#C98F9F", 2.3);
    fillLight.position.set(5, 1, 4);
    scene.add(fillLight);
    const rimLight = new DirectionalLight("#B98278", 2.8);
    rimLight.position.set(-3, -2, -5);
    scene.add(rimLight);

    let model;
    let baseScale = 1;
    let disposed = false;
    new GLTFLoader().load(
      heartModelUrl,
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((object) => {
            object.geometry?.dispose();
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.filter(Boolean).forEach((material) => material.dispose());
          });
          return;
        }
        model = gltf.scene;
        const bounds = new Box3().setFromObject(model);
        const size = bounds.getSize(new Vector3());
        const center = bounds.getCenter(new Vector3());
        const scale = 7.6 / Math.max(size.x, size.y, size.z);
        baseScale = scale;
        model.scale.setScalar(scale);
        model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
        model.rotation.set(0.04, -0.12, -0.08);
        modelRef.current = model;
        scene.add(model);
      },
      undefined,
      (error) => {
        console.error("Could not load the anatomical heart model.", error);
        if (!disposed) setSceneError("The 3D heart model could not be loaded.");
      },
    );

    const resize = () => {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    if (resizeObserver) resizeObserver.observe(host);
    else window.addEventListener("resize", resize);
    resize();

    let frameId;
    let previousFrame = 0;
    let elapsed = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animate = (time) => {
      const delta = Math.min((time - previousFrame) / 1000, 0.05);
      previousFrame = time;
      elapsed += delta;
      if (model && autoRotateRef.current && !dragRef.current) model.rotation.y += delta * 0.24;
      if (model && !reducedMotion) {
        const phase = elapsed % 1.12;
        const beat = Math.exp(-(((phase - 0.12) / 0.055) ** 2))
          + 0.72 * Math.exp(-(((phase - 0.3) / 0.075) ** 2));
        model.scale.setScalar(baseScale * (1 + beat * 0.018));
      }
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);

    const onPointerDown = (event) => {
      const activeModel = modelRef.current;
      if (!activeModel) return;
      dragRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        rotationX: activeModel.rotation.x,
        rotationY: activeModel.rotation.y,
      };
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event) => {
      const drag = dragRef.current;
      const activeModel = modelRef.current;
      if (!drag || !activeModel || drag.pointerId !== event.pointerId) return;
      activeModel.rotation.y = drag.rotationY + (event.clientX - drag.x) * 0.008;
      activeModel.rotation.x = MathUtils.clamp(drag.rotationX + (event.clientY - drag.y) * 0.008, -1.2, 1.2);
    };
    const onPointerUp = (event) => {
      if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      if (resizeObserver) resizeObserver.disconnect();
      else window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      scene.traverse((object) => {
        object.geometry?.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.filter(Boolean).forEach((material) => {
          for (const value of Object.values(material)) {
            if (value?.isTexture) value.dispose();
          }
          material.dispose();
        });
      });
      renderer.dispose();
      renderer.domElement.remove();
      modelRef.current = null;
    };
  }, []);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  function rotateWithKeyboard(event) {
    const model = modelRef.current;
    if (!model) return;
    const step = 0.16;
    if (event.key === "ArrowLeft") model.rotation.y -= step;
    else if (event.key === "ArrowRight") model.rotation.y += step;
    else if (event.key === "ArrowUp") model.rotation.x = Math.max(-1.2, model.rotation.x - step);
    else if (event.key === "ArrowDown") model.rotation.x = Math.min(1.2, model.rotation.x + step);
    else return;
    event.preventDefault();
  }

  return (
    <div
      className={`heart-scene${sceneError ? " has-error" : ""}`}
      role="group"
      aria-label="Interactive 3D heart model. Drag to rotate it; use the arrow keys for more angles."
      onKeyDown={rotateWithKeyboard}
      tabIndex={0}
    >
      <div className="heart-scene-glow" aria-hidden="true" />
      <div className="heart-scene-host" ref={hostRef} />
      {sceneError && <p className="heart-scene-error" role="status">{sceneError}</p>}
      <button
        className="heart-rotate-toggle"
        type="button"
        aria-pressed={autoRotate}
        onClick={() => setAutoRotate((current) => !current)}
      >
        {autoRotate ? "Pause rotation" : "Auto-rotate"}
      </button>
      <p className="heart-scene-hint">
        Drag to explore 360° <span>•</span> 3D model by <a href="https://sketchfab.com/3d-models/realistic-human-heart-3f8072336ce94d18b3d0d055a1ece089" target="_blank" rel="noreferrer">neshallads</a> · CC BY 4.0
      </p>
    </div>
  );
}
