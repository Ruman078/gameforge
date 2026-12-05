export function instantiatePrefab(definition, x, y, link = true) {
  if (!definition?.members?.length) return [];
  const ids = new Map(definition.members.map(member => [member.id, crypto.randomUUID()]));
  return definition.members.map(member => {
    const object = {...structuredClone(member), id: ids.get(member.id), parentId: ids.get(member.parentId) || null,
      x: x+member.x, y: y+member.y};
    if (link) object.prefabLink = {definitionId: definition.id, memberId: member.id, instanceRootId: ids.get(definition.rootMemberId)};
    return object;
  });
}


