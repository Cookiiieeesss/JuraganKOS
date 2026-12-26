export function disposeOwnedSceneResources(roots, sharedMaterials = new Set(), sharedGeometries = new Set()) {
  const visitedObjects = new Set();
  const ownedGeometries = new Set();
  const ownedMaterials = new Set();
  const ownedTextures = new Set();

  const collectTextureValues = (value, visitedValues = new Set()) => {
    if (!value || typeof value !== 'object' || visitedValues.has(value)) return;
    visitedValues.add(value);
    if (value.isTexture) {
      ownedTextures.add(value);
      return;
    }
    for (const child of Object.values(value)) collectTextureValues(child, visitedValues);
  };

  const visit = (object) => {
    if (!object || visitedObjects.has(object)) return;
    visitedObjects.add(object);
    if (object.geometry && !sharedGeometries.has(object.geometry)) ownedGeometries.add(object.geometry);
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material || sharedMaterials.has(material)) continue;
      ownedMaterials.add(material);
      collectTextureValues(material);
    }
    for (const child of object.children || []) visit(child);
  };

  for (const root of Array.isArray(roots) ? roots : [roots]) visit(root);
  for (const geometry of ownedGeometries) geometry.dispose?.();
  for (const texture of ownedTextures) texture.dispose?.();
  for (const material of ownedMaterials) material.dispose?.();
}
