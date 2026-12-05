export { instantiatePrefab } from './prefab-instances.js';
const clone = value => structuredClone(value);
const makeId = () => crypto.randomUUID();
const placement = new Set(['id','x','y','parentId','prefabLink']);

function components(member) {
  return Object.fromEntries(Object.entries(member).filter(([key]) => !placement.has(key)));
}

export function prefabFor(document, object) {
  return document.prefabs?.find(definition => definition.id === object?.prefabLink?.definitionId);
}

export function memberFor(definition, object) {
  return definition?.members.find(member => member.id === object?.prefabLink?.memberId);
}

export function overriddenFields(object, member) {
  if (!member) return [];
  const keys = new Set([...Object.keys(components(member)), ...Object.keys(components(object))]);
  return [...keys].filter(key => JSON.stringify(member[key]) !== JSON.stringify(object[key]));
}

function groupMembers(scene, selected) {
  const included = new Set(selected);
  // Include descendants of selected roots, irrespective of the stored draw order.
  for (const object of scene.objects) {
    const seen = new Set();
    let current = object;
    while (current && !seen.has(current.id)) {
      if (included.has(current.id)) { included.add(object.id); break; }
      seen.add(current.id);
      current = scene.objects.find(candidate => candidate.id === current.parentId);
    }
  }
  return scene.objects.filter(object => included.has(object.id));
}

export function capturePrefab(document, scene, selected, name) {
  const objects = groupMembers(scene, selected);
  if (!objects.length) throw new Error('Select at least one scene object.');
  if (objects.length>256 || (document.prefabs?.length||0)>=256) throw new Error('Each project supports 256 prefabs with at most 256 members each.');
  for (const root of new Set(objects.map(object=>object.prefabLink?.instanceRootId).filter(Boolean))) unpackInstance(scene,root);
  const parent = objects.find(object => !objects.some(candidate => candidate.id === object.parentId)) || objects[0];
  const ids = new Map(objects.map(object => [object.id, makeId()]));
  const definition = {
    id: makeId(), name: name.trim(), rootMemberId: ids.get(parent.id),
    members: objects.map(object => ({
      ...clone(components(object)), id: ids.get(object.id), x: object.x-parent.x, y: object.y-parent.y,
      parentId: ids.get(object.parentId) || null
    }))
  };
  document.prefabs ||= [];
  document.prefabs.push(definition);
  for (const object of objects) {
    object.prefabLink = {definitionId: definition.id, memberId: ids.get(object.id), instanceRootId: parent.id};
  }
  return definition;
}

export function duplicatePrefab(document, definition) {
  if(document.prefabs.length>=256)throw new Error('A project supports up to 256 prefabs.');
  const ids = new Map(definition.members.map(member => [member.id, makeId()]));
  const copy = {...clone(definition), id: makeId(), name: definition.name+' copy', rootMemberId: ids.get(definition.rootMemberId)};
  for (const member of copy.members) {
    member.id = ids.get(member.id);
    member.parentId = ids.get(member.parentId) || null;
  }
  document.prefabs.push(copy);
  return copy;
}

function replaceComponents(target, source, protectedKeys = []) {
  const protect = new Set(protectedKeys);
  for (const key of Object.keys(components(target))) if (!protect.has(key) && !Object.hasOwn(source,key)) delete target[key];
  for (const [key, value] of Object.entries(components(source))) if (!protect.has(key)) target[key]=clone(value);
}

// Store the selected member's authored changes in the definition. Existing instance
// overrides survive propagation. Position and parenting belong to each placement.
export function applyToPrefab(document, source) {
  const definition = prefabFor(document, source), member=memberFor(definition,source);
  if (!member) return;
  const before = clone(member);
  replaceComponents(member,source);
  for (const scene of document.scenes) for (const object of scene.objects) {
    const ref = object.prefabLink;
    if (ref?.definitionId === definition.id && ref.memberId === member.id && object.id !== source.id) {
      replaceComponents(object,member,overriddenFields(object,before));
    }
  }
}

export function revertPrefabMember(document, source) {
  const member = memberFor(prefabFor(document,source),source);
  if (member) replaceComponents(source,member);
}

export function unpackInstance(scene, rootId) {
  for (const object of scene.objects) if (object.prefabLink?.instanceRootId === rootId) delete object.prefabLink;
}

export function prefabUsage(document, id) {
  let objects=0, rules=0;
  for (const scene of document.scenes) {
    objects += scene.objects.filter(object => object.prefabLink?.definitionId === id).length;
    rules += (scene.events||[]).filter(event => (event.actions||[]).some(action => action.type==='spawnPrefab' && action.prefabId===id)).length;
  }
  return {objects,rules};
}

export function removePrefab(document,id) {
  if (prefabUsage(document,id).rules) throw new Error('Remove visual events that spawn this prefab before deleting it.');
  for (const scene of document.scenes) for (const object of scene.objects) {
    if (object.prefabLink?.definitionId===id) delete object.prefabLink;
  }
  document.prefabs=document.prefabs.filter(definition => definition.id!==id);
}


