import { useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  CanvasTexture,
  CatmullRomCurve3,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PointLight,
  Scene,
  SRGBColorSpace,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from "three";

function addVessel(group, points, radius, material) {
  const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)));
  const vessel = new Mesh(new TubeGeometry(curve, 56, radius, 14, false), material);
  vessel.castShadow = true;
  group.add(vessel);
}

function addSurfaceVessel(group, points, radius, material, offset = 0.045) {
  const surfacedPoints = points.map(([x, y]) => {
    const normalizedY = y / 3.05;
    const taper = normalizedY < 0.25
      ? Math.max(0.055, Math.pow(Math.max(0, (normalizedY + 1) / 1.25), 0.36))
      : 1;
    const neck = 1 - 0.15 * Math.exp(-(((normalizedY - 0.55) / 0.22) ** 2));
    const normalizedX = (x - normalizedY * 0.24) / (2.12 * (1 + normalizedY * 0.1) * taper * neck);
    const frontDepth = 1.48 * (1 + normalizedY * 0.07) * Math.sqrt(Math.max(0.03, 1 - normalizedY ** 2 - normalizedX ** 2));
    return [x, y, frontDepth + offset];
  });
  addVessel(group, surfacedPoints, radius, material);
}

function createMuscleTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) return null;
  const pixels = context.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const wave = Math.sin(x * 0.045 + Math.sin(y * 0.025)) * 7 + Math.sin(y * 0.06) * 4;
      const noise = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const grain = (noise - Math.floor(noise) - 0.5) * 28;
      const value = Math.max(150, Math.min(255, Math.round(218 + wave + grain)));
      const offset = (y * canvas.width + x) * 4;
      pixels.data[offset] = value;
      pixels.data[offset + 1] = value;
      pixels.data[offset + 2] = value;
      pixels.data[offset + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

function createHeartModel() {
  const group = new Group();
  const muscleTexture = createMuscleTexture();
  const muscle = new MeshPhysicalMaterial({
    color: "#a34f59",
    roughness: 0.5,
    roughnessMap: muscleTexture,
    bumpMap: muscleTexture,
    bumpScale: 0.028,
    metalness: 0.02,
    clearcoat: 0.42,
    clearcoatRoughness: 0.42,
    sheen: 0.18,
    sheenColor: "#d67d87",
    sheenRoughness: 0.72,
  });
  const atrialMuscle = new MeshPhysicalMaterial({
    color: "#b65d65",
    roughness: 0.52,
    roughnessMap: muscleTexture,
    bumpMap: muscleTexture,
    bumpScale: 0.022,
    clearcoat: 0.28,
    sheen: 0.14,
    sheenColor: "#d67d87",
  });
  const bodyGeometry = new SphereGeometry(1, 128, 96);
  const positions = bodyGeometry.attributes.position;
  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const z = positions.getZ(index);
    const surface = 1 + 0.012 * Math.sin(x * 13 + y * 8) * Math.sin(z * 11);
    const atrialNeck = 1 - 0.15 * Math.exp(-(((y - 0.55) / 0.22) ** 2));
    const ventricularTaper = y < 0.25
      ? Math.max(0.055, Math.pow(Math.max(0, (y + 1) / 1.25), 0.36))
      : 1;
    const ventricleWidth = y < 0.2 ? (x > 0 ? 1.08 : 0.92) : 1;
    const ventricularLobe = 1 + 0.1 * Math.exp(-((((x - 0.28) / 0.42) ** 2) + (((y + 0.28) / 0.48) ** 2)));
    const septalGroove = z > 0
      ? 1 - 0.045 * Math.exp(-((((x - (0.08 - y * 0.18)) / 0.07) ** 2) + (((y + 0.12) / 0.62) ** 2)))
      : 1;
    const atrioventricularGroove = z > 0
      ? 1 - 0.028 * Math.exp(-((((y - 0.25) / 0.055) ** 2) + ((x / 0.78) ** 4)))
      : 1;
    positions.setXYZ(
      index,
      (x * 2.12 * (1 + y * 0.1) * ventricularTaper * ventricleWidth * ventricularLobe + y * 0.24) * surface * atrialNeck,
      y * 3.05,
      z * 1.48 * (1 + y * 0.07) * surface * septalGroove * atrioventricularGroove,
    );
  }
  bodyGeometry.computeVertexNormals();
  const body = new Mesh(bodyGeometry, muscle);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const atriumGeometry = new SphereGeometry(1, 48, 36);
  const rightAtrium = new Mesh(atriumGeometry, muscle);
  rightAtrium.position.set(-0.82, 1.48, 0.55);
  rightAtrium.scale.set(0.72, 0.7, 0.66);
  rightAtrium.castShadow = true;
  group.add(rightAtrium);
  const leftAtrium = new Mesh(atriumGeometry, atrialMuscle);
  leftAtrium.position.set(0.68, 1.56, 0.5);
  leftAtrium.scale.set(0.78, 0.68, 0.65);
  leftAtrium.castShadow = true;
  group.add(leftAtrium);
  const auricleGeometry = new SphereGeometry(1, 40, 28);
  const rightAuricle = new Mesh(auricleGeometry, atrialMuscle);
  rightAuricle.position.set(-1.16, 1.94, 0.58);
  rightAuricle.rotation.z = -0.45;
  rightAuricle.scale.set(0.3, 0.52, 0.3);
  group.add(rightAuricle);
  const leftAuricle = new Mesh(auricleGeometry, atrialMuscle);
  leftAuricle.position.set(1.12, 1.86, 0.48);
  leftAuricle.rotation.z = 0.45;
  leftAuricle.scale.set(0.32, 0.5, 0.3);
  group.add(leftAuricle);

  const aorta = new MeshPhysicalMaterial({
    color: "#bd4f55",
    roughness: 0.35,
    clearcoat: 0.72,
    clearcoatRoughness: 0.28,
  });
  const pulmonaryArtery = new MeshPhysicalMaterial({
    color: "#596d91",
    roughness: 0.4,
    clearcoat: 0.55,
  });
  const venaCava = new MeshPhysicalMaterial({
    color: "#526b91",
    roughness: 0.4,
    clearcoat: 0.5,
  });
  const pulmonaryVein = new MeshPhysicalMaterial({
    color: "#a84d59",
    roughness: 0.4,
    clearcoat: 0.5,
  });
  const coronaryArtery = new MeshStandardMaterial({
    color: "#b74450",
    roughness: 0.46,
    emissive: "#4b1820",
    emissiveIntensity: 0.1,
  });
  const coronaryVein = new MeshStandardMaterial({
    color: "#68799d",
    roughness: 0.42,
  });

  addVessel(group, [
    [0.48, 1.55, 0.55], [0.55, 2.25, 0.55], [0.62, 3.05, 0.42],
    [0.48, 3.65, 0.2], [0.05, 3.98, 0.05], [-0.52, 3.78, -0.08],
    [-0.72, 3.12, -0.12], [-0.7, 2.05, -0.14],
  ], 0.3, aorta);
  addVessel(group, [[0.38, 3.55, 0.2], [0.38, 4.05, 0.12], [0.35, 4.62, 0.05]], 0.13, aorta);
  addVessel(group, [[0.02, 3.85, 0.05], [0.02, 4.3, 0], [0.0, 4.7, -0.05]], 0.12, aorta);
  addVessel(group, [[-0.38, 3.82, -0.05], [-0.42, 4.28, -0.08], [-0.48, 4.63, -0.1]], 0.12, aorta);

  addVessel(group, [
    [-0.18, 1.35, 1.1], [-0.12, 2.12, 1.18], [-0.28, 2.78, 1.05],
    [-0.86, 3.08, 0.78], [-1.58, 2.92, 0.53],
  ], 0.24, pulmonaryArtery);
  addVessel(group, [
    [-0.75, 3.05, 0.8], [0.05, 3.28, 0.56], [0.8, 3.14, 0.38],
    [1.5, 2.78, 0.18],
  ], 0.2, pulmonaryArtery);

  addVessel(group, [
    [-1.08, 4.4, -0.05], [-1.12, 3.45, -0.02], [-1.05, 2.36, 0.18],
    [-0.92, 1.42, 0.36],
  ], 0.25, venaCava);
  addVessel(group, [
    [-0.86, -3.95, 0.05], [-0.95, -2.78, 0.14], [-1.02, -1.4, 0.23],
    [-0.92, 0.15, 0.3], [-0.92, 1.24, 0.35],
  ], 0.23, venaCava);

  addVessel(group, [[0.75, 1.58, -0.45], [1.25, 1.72, -0.48], [1.86, 1.8, -0.5]], 0.14, pulmonaryVein);
  addVessel(group, [[0.78, 1.08, -0.45], [1.26, 1.02, -0.48], [1.82, 0.86, -0.5]], 0.13, pulmonaryVein);
  addVessel(group, [[-0.76, 1.58, -0.43], [-1.25, 1.72, -0.46], [-1.78, 1.78, -0.48]], 0.14, pulmonaryVein);
  addVessel(group, [[-0.78, 1.06, -0.43], [-1.25, 0.98, -0.46], [-1.72, 0.82, -0.48]], 0.13, pulmonaryVein);

  addSurfaceVessel(group, [
    [0.24, 1.62, 1.3], [0.5, 1.02, 1.34], [0.35, 0.32, 1.42],
    [0.2, -0.7, 1.43], [0.02, -1.62, 1.22], [-0.28, -2.42, 0.82],
  ], 0.078, coronaryArtery);
  addSurfaceVessel(group, [
    [0.35, 0.32, 1.42], [0.98, 0.56, 1.23], [1.4, 0.35, 0.98],
    [1.48, -0.22, 0.78],
  ], 0.065, coronaryArtery);
  addSurfaceVessel(group, [
    [-0.4, 1.42, 1.28], [-0.94, 0.94, 1.22], [-1.22, 0.25, 1.05],
    [-1.18, -0.62, 0.9], [-0.87, -1.5, 0.8],
  ], 0.07, coronaryArtery);
  addSurfaceVessel(group, [[0.02, -0.65, 1.43], [0.42, -0.92, 1.32], [0.6, -1.38, 1.14]], 0.046, coronaryArtery);
  addSurfaceVessel(group, [[-0.65, 0.9, 1.3], [-0.3, 0.72, 1.42], [0.1, 0.68, 1.44]], 0.045, coronaryArtery);
  addSurfaceVessel(group, [[-0.25, 1.3, 1.34], [-0.55, 0.45, 1.38], [-0.48, -0.15, 1.4]], 0.046, coronaryVein, 0.045);

  group.position.y = -0.25;
  group.rotation.set(0.04, -0.08, -0.12);
  return group;
}

export default function HeartScene() {
  const hostRef = useRef(null);
  const modelRef = useRef(null);
  const dragRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(
    () => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const autoRotateRef = useRef(autoRotate);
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
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.className = "heart-scene-canvas";
    renderer.domElement.setAttribute("role", "presentation");
    renderer.domElement.setAttribute("tabindex", "-1");
    renderer.domElement.style.touchAction = "none";
    host.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0.3, 16.8);
    scene.add(new HemisphereLight("#fff1ee", "#311724", 1.65));

    const keyLight = new DirectionalLight("#fff0df", 3.2);
    keyLight.position.set(-4, 6, 9);
    scene.add(keyLight);

    const rimLight = new PointLight("#e97784", 13, 17);
    rimLight.position.set(4, 2, -3);
    scene.add(rimLight);

    const fillLight = new PointLight("#8bb8d1", 7, 15);
    fillLight.position.set(-4, -2, 5);
    scene.add(fillLight);

    const model = createHeartModel();
    modelRef.current = model;
    scene.add(model);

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

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frameId;
    let elapsed = 0;
    let previousFrame = 0;
    const animate = (time) => {
      const delta = Math.min((time - previousFrame) / 1000, 0.05);
      previousFrame = time;
      elapsed += delta;
      if (autoRotateRef.current && !dragRef.current) model.rotation.y += delta * 0.25;
      if (!reducedMotion) {
        const beatPhase = elapsed % 1.12;
        const firstBeat = Math.exp(-(((beatPhase - 0.12) / 0.055) ** 2));
        const secondBeat = 0.72 * Math.exp(-(((beatPhase - 0.3) / 0.075) ** 2));
        const pulse = 1 + (firstBeat + secondBeat) * 0.045;
        model.scale.setScalar(pulse);
      }
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    frameId = requestAnimationFrame(animate);

    const onPointerDown = (event) => {
      dragRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        rotationX: model.rotation.x,
        rotationY: model.rotation.y,
      };
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      model.rotation.y = drag.rotationY + (event.clientX - drag.x) * 0.008;
      model.rotation.x =       MathUtils.clamp(
        drag.rotationX + (event.clientY - drag.y) * 0.008,
        -1.25,
        1.25,
      );
    };
    const onPointerUp = (event) => {
      if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);

    return () => {
      cancelAnimationFrame(frameId);
      if (resizeObserver) resizeObserver.disconnect();
      else window.removeEventListener("resize", resize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (Array.isArray(object.material)) object.material.forEach((material) => {
          material.map?.dispose();
          material.roughnessMap?.dispose();
          material.bumpMap?.dispose();
          material.dispose();
        });
        else if (object.material) {
          object.material.map?.dispose();
          object.material.roughnessMap?.dispose();
          object.material.bumpMap?.dispose();
          object.material.dispose();
        }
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
    else if (event.key === "ArrowUp") model.rotation.x = Math.max(-1.25, model.rotation.x - step);
    else if (event.key === "ArrowDown") model.rotation.x = Math.min(1.25, model.rotation.x + step);
    else return;
    event.preventDefault();
  }

  return (
    <div
      className={`heart-scene${sceneError ? " has-error" : ""}`}
      role="group"
      aria-label="Interactive anatomical 3D heart model. Drag to rotate it; use the arrow keys for more angles."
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
      <p className="heart-scene-hint">Drag to explore 360° <span>•</span> Heartbeat active</p>
    </div>
  );
}
