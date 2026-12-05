# Editor implementation plan

1. Use a per-workspace Zustand store for document commands, bounded snapshots, selection and undo/redo. Keep camera and runtime separate from serialized data.
2. Render scene entities from the same center-based coordinates, textures and background as the Phaser runtime. Convert pointer coordinates through the viewport camera for selection, dragging, resizing and rotation.
3. Wire hierarchy, inspector, scene management, local asset catalog and authenticated uploads to shared operations. Provide numeric alternatives to drag operations.
4. Build an event rule editor and global variable controls matching the interpreter. Keep advanced tools absent until their runtime support exists.
5. Debounce serialized saves, queue in-flight edits, surface conflicts and recovery. Gate durable saves on authentication. Use project snapshots for play and export.
6. Test history, transforms and scene edits, then exercise the editor via the browser and inspect its responsive layout.
