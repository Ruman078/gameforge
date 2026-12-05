const validId = value => typeof value==='string' && value.length>0 && value.length<=160;
function requirePrefab(check,message) {
  if (!check) throw new Error(message);
}

export function validatePrefabs(document) {
  const list=document.prefabs??[];
  requirePrefab(Array.isArray(list) && list.length<=256,'A project supports up to 256 prefab definitions.');
  const definitions=new Map(),unique=new Set(document.scenes.flatMap(scene=>[scene.id,...scene.objects.map(o=>o.id)]));
  const scripts=new Set((document.scripts||[]).map(script=>script.id));
  let total=0;
  for (const def of list) {
    requirePrefab(def && validId(def.id) && !unique.has(def.id) && typeof def.name==='string' && def.name.trim().length>0 && def.name.length<=160,'Invalid or duplicate prefab identity.');
    unique.add(def.id);
    requirePrefab(Array.isArray(def.members) && def.members.length>0 && def.members.length<=256,'A prefab must contain 1–256 members.');
    total+=def.members.length;
    requirePrefab(total<=4000,'A project supports up to 4,000 prefab members.');
    const members=new Map();
    for (const m of def.members) {
      requirePrefab(m && validId(m.id) && !unique.has(m.id) && validId(m.type) && validId(m.name) && !m.prefabLink && Number.isFinite(m.x) && Number.isFinite(m.y),'Invalid or duplicate prefab member.');
      requirePrefab(!m.scriptId || scripts.has(m.scriptId),'A prefab references a missing script.');
      unique.add(m.id);members.set(m.id,m);
    }
    requirePrefab(members.has(def.rootMemberId),'Prefab root member is missing.');
    for (const member of members.values()) {
      const seen=new Set();
      let cursor=member;
      while (cursor.parentId) {
        requirePrefab(!seen.has(cursor.id) && members.has(cursor.parentId),'Invalid prefab hierarchy.');
        seen.add(cursor.id);cursor=members.get(cursor.parentId);
      }
    }
    definitions.set(def.id,{members,root:def.rootMemberId});
  }
  for (const scene of document.scenes) {
    const objects=new Map(scene.objects.map(object=>[object.id,object]));
    for (const object of scene.objects) {
      const link=object.prefabLink;
      if (!link)continue;
      const def=definitions.get(link.definitionId);
      const root=objects.get(link.instanceRootId)?.prefabLink;
      requirePrefab(def?.members.has(link.memberId) && root?.definitionId===link.definitionId && root.memberId===def.root && root.instanceRootId===link.instanceRootId,'Invalid prefab instance link.');
    }
    for (const event of scene.events||[]) for (const action of event.actions||[]) {
      if(action.type==='spawnPrefab') requirePrefab(definitions.has(action.prefabId),'A spawn event references a missing prefab.');
    }
  }
}
