import * as THREE from "three";
import {
	addMarkerLights,
	disposeScene,
	loadMarkerModel,
} from "#/features/calendar/utils/markerModel";
import { createMarkerMotion } from "#/features/calendar/utils/markerMotion";

const SIZE = 80;
const METRICS = {
	ballDiameter: 56,
	rightMargin: 0,
	topMargin: 0,
	arcHeight: 0,
	idleAmplitude: 6,
};
/** Radians per millisecond: a slow turn every five seconds or so. */
const SPIN_SPEED = 0.0012;

/** Resolves once the model is in memory, so a scene can start at once. */
export async function prepareMarkerScene(): Promise<void> {
	await loadMarkerModel();
}

/**
 * Shows the marker bobbing in `container` and returns a function that removes
 * it and frees its WebGL context. Throws when WebGL is unavailable.
 */
export function mountMarkerScene(
	container: HTMLElement,
	{ onShow, onLost }: { onShow: () => void; onLost: () => void },
): () => void {
	const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
	renderer.setSize(SIZE, SIZE);
	const canvas = renderer.domElement;
	canvas.addEventListener("webglcontextlost", onLost);
	container.appendChild(canvas);

	const scene = new THREE.Scene();
	const camera = new THREE.OrthographicCamera(0, SIZE, SIZE, 0, 0.1, 1000);
	camera.position.z = 100;
	addMarkerLights(scene);
	const marker = new THREE.Group();
	scene.add(marker);

	const motion = createMarkerMotion();
	motion.snap({ x: SIZE / 2, y: SIZE / 2 });

	let frameId = 0;
	let stopped = false;
	const animate = (now: number) => {
		frameId = requestAnimationFrame(animate);
		const frame = motion.frame(now, METRICS, SIZE);
		if (!frame) return;
		marker.position.set(frame.x, frame.y, 0);
		marker.scale.setScalar(frame.scale);
		marker.rotation.y = now * SPIN_SPEED;
		renderer.render(scene, camera);
	};

	loadMarkerModel()
		.then((model) => {
			if (stopped) return;
			marker.add(model);
			animate(performance.now());
			onShow();
		})
		.catch(onLost);

	return () => {
		stopped = true;
		cancelAnimationFrame(frameId);
		canvas.removeEventListener("webglcontextlost", onLost);
		disposeScene(scene);
		renderer.dispose();
		// Browsers allow few contexts, so give this one back straight away.
		renderer.forceContextLoss();
		canvas.remove();
	};
}
