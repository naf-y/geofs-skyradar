import { Box3, Group, Mesh, Object3D, Vector3 } from "three";

/** Assimp preserves 3DS keyframe hierarchy and instanced mirrored components. */
export function prepareAircraft(source: Object3D) {
  const aircraft = new Group();
  const model = source.clone(true);
  model.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(model);
  const size = bounds.getSize(new Vector3());
  const center = bounds.getCenter(new Vector3());
  model.position.set(-center.x, -140, -center.z);
  aircraft.add(model);
  aircraft.rotation.y = -Math.PI / 2; // Source nose is -X; normalized nose is -Z.
  aircraft.scale.setScalar(40 / Math.max(size.x, 1));
  const gear: { node: Object3D; y: number }[] = [];
  model.traverse((node) => {
    if (node instanceof Mesh) {
      node.castShadow = true;
      if (node.name === "45_1" || node.name === "45_2" || node.name === "Group_003") gear.push({ node, y: node.position.y });
    }
  });
  return { aircraft, gear };
}

export function updateAircraftGear(parts: ReturnType<typeof prepareAircraft>["gear"], extension: number | null) {
  for (const part of parts) {
    // Missing telemetry never guesses gear state from altitude.
    part.node.visible = extension === null || extension > 0.02;
    part.node.position.y = part.y + (extension === null ? 0 : (1 - extension) * 70);
  }
}