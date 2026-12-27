import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import activeMarkerUrl from "#/assets/activeMarker.glb?url";

let model: Promise<THREE.Object3D> | null = null;

async function load(): Promise<THREE.Object3D> {
	const { scene } = await new GLTFLoader().loadAsync(activeMarkerUrl);
	const box = new THREE.Box3().setFromObject(scene);
	const size = box.getSize(new THREE.Vector3());
	const center = box.getCenter(new THREE.Vector3());

	const scale = 1 / (Math.max(size.x, size.y, size.z) || 1);
	scene.scale.setScalar(scale);
	scene.position.sub(center.multiplyScalar(scale));
	return scene;
}

/**
 * The marker model, at unit size and centred on the origin. It downloads once
 * per visit; each caller gets its own copy to place in a scene.
 */
export async function loadMarkerModel(): Promise<THREE.Object3D> {
	model ??= load().catch((error) => {
		// Let a later caller try again.
		model = null;
		throw error;
	});
	return (await model).clone();
}

/** Adds the marker's lighting to a scene. */
export function addMarkerLights(scene: THREE.Scene): void {
	scene.add(new THREE.AmbientLight(0xffffff, 1.0));
	const light = new THREE.DirectionalLight(0xffffff, 1.4);
	light.position.set(40, 80, 120);
	scene.add(light);
}

/**
 * Frees a scene's GPU resources. Copies of the model share them, and another
 * renderer that still shows the model uploads them again by itself.
 */
export function disposeScene(scene: THREE.Scene): void {
	scene.traverse((obj) => {
		if (!(obj instanceof THREE.Mesh)) return;
		obj.geometry.dispose();
		const materials = Array.isArray(obj.material)
			? obj.material
			: [obj.material];
		for (const material of materials) material.dispose();
	});
}
