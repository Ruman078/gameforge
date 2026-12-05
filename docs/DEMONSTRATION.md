# Demonstrating GameForge

1. Open the homepage. Play **Mosslight Hollow** and use the arrow keys and Space. Open **Explore the editor** to inspect the authored world. The starter level consists of ordinary editable objects and rules.
2. Register an account, then create an empty platformer in the project library. Add a gameplay scene and select it as the startup scene under scene management.
3. In Assets, import a PNG, drag it into the viewport, name it Player and set the tag to `player`. Give it a dynamic physics body. Add a rectangle below it with a static body. Change the width in the inspector, drag the object, then undo and redo.
4. Add a sun coin from the asset library. Duplicate it and move the copies apart. Inspect the sprite’s `coin` tag and sensor body. Add a text object containing `Score {Score}`.
5. In Events, create a numeric `Score` variable. Configure a held Right key to set horizontal player velocity, and a released Right key to reset it. Configure a pressed Space key to jump, conditioned on the player being grounded.
6. Add an overlap rule for the `player` and `coin` tags. Add one to Score, then destroy **Other collided object**. Add an enemy with a sensor, create a Game Over scene and transition to it on contact.
7. Play. Jump and collect a coin. Check the score and the remaining coins. Stop. The coin and original position are present in the editor. Save, refresh, and reopen the project.
8. Inspect data in the development database. These read-only queries demonstrate the relationship between the editor, PostgreSQL records and asset storage.

   ```sql
   SELECT id, metadata->>'name' AS name, revision FROM projects;
   SELECT project_id, count(*) FROM scenes GROUP BY project_id;
   SELECT project_id, scene_id, count(*) FROM game_objects GROUP BY project_id, scene_id;
   SELECT name, mime_type, octet_length(file_data) AS stored_bytes FROM assets;
   ```

9. Export an HTML5 game ZIP, extract it and host the directory on a static server. Open the static URL in a fresh browser session and play without signing in. For another editing session, export a separate editable archive and import it from the library.

The automated acceptance test covers this workflow using a temporary account and the isolated test database. It removes its account and test exports on exit.
