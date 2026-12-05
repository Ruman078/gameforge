# Runtime implementation plan

1. Define a serializable scene, object and event model with original, reusable platformer artwork. Keep user input and generated IDs independent of the renderer.
2. Build the platformer, victory, and defeat scenes entirely with ordinary scene objects and event rules.
3. Build a Phaser adapter that loads an immutable snapshot, resolves textures, creates physics bodies, registers edges for collision and keyboard input, executes event actions and updates bound text.
4. Use the same adapter in the preview and the static export. Keep renderer code free of API credentials, editor state and framework dependencies.
5. Bundle Phaser, its license, serialized data and media into playable archives. Validate editable archives before extraction and remap object, scene, rule and asset references.
6. Verify the normal play, pause, restart, destroy and export workflows in a browser. Test serialization, instance selection and archive boundaries independently.

Game object coordinates refer to their centers. Width and height are design pixels. Rotation is degrees. Scene identifiers, object identifiers, asset identifiers and rule identifiers are strings. Objects use immutable identifiers for direct targeting and editable tags for groups. In pair events, `$self` and `$other` identify the two bodies that triggered the event.
