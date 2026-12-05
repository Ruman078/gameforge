\# GAMEFORGE — COMPLETE PRODUCT DEVELOPMENT AND ENGINEERING SPECIFICATION



\## 1. YOUR ROLE AND PRIMARY OBJECTIVE



Act as a senior full-stack software engineer, professional game engine developer, database architect, UI/UX designer, software security engineer, and quality assurance specialist.



Your task is to design, architect, develop, test, and deliver a complete production-quality web application named \*\*GameForge\*\*.



GameForge is a browser-based 2D game development engine and visual game creation platform inspired by Godot Engine, Unity, GDevelop, Construct, and GameMaker.



The application must allow users to create complete, playable 2D games directly from their web browsers without installing a desktop game engine.



Users must be able to visually design scenes, import assets, create game objects, configure physics, define gameplay behaviors, write JavaScript scripts, create animations, add audio, preview their games, save projects to PostgreSQL, and export standalone playable HTML5 games.



This is not a landing page, dashboard mockup, UI prototype, or CRUD application.



This must be an actual working game creation environment.



Every major component must perform its advertised functionality. Never create buttons, menus, settings, or tools that pretend to work.



The finished product should feel like a professional desktop game engine running inside a browser.



\---



\# 2. NON-NEGOTIABLE TECHNOLOGY REQUIREMENTS



The following requirements are mandatory and must never be violated.



\## Programming language



Use JavaScript ES6+ throughout the entire project.



\- Use `.js` and `.jsx` files.

\- Do not use TypeScript.

\- Do not generate `.ts` or `.tsx` application files.

\- Do not introduce TypeScript configuration.

\- Do not convert JavaScript code into TypeScript.

\- Use JSDoc when additional type documentation is useful.



\## Frontend



Use:



\- React.js

\- Vite

\- JavaScript ES6+

\- Tailwind CSS

\- Zustand

\- React Router

\- Lucide React icons

\- Framer Motion where appropriate

\- Monaco Editor



\## Backend



Use:



\- Node.js

\- Express.js

\- PostgreSQL

\- `pg` PostgreSQL driver

\- JWT-based authentication

\- bcrypt password hashing

\- Zod or Joi for input validation

\- Multer or a suitable secure multipart upload handler



\## Game development technologies



Use:



\- Phaser.js as the primary 2D game runtime.

\- Phaser's integrated Matter physics or Arcade Physics, according to the selected project configuration.

\- Canvas and WebGL rendering through Phaser.

\- Web Audio API or Phaser's audio system.

\- JSZip for project and game exports.

\- Browser File API for asset imports.



Do not create two conflicting physics engines or duplicate Phaser's internal Matter implementation unnecessarily.



\## Database restrictions



PostgreSQL must be the only persistent database.



Strictly prohibited:



\- MongoDB

\- IndexedDB

\- SQLite

\- Firebase database

\- LocalStorage as a replacement for database persistence

\- SessionStorage as a replacement for database persistence

\- Hardcoded JSON files pretending to be a database



Zustand may hold temporary in-memory application state.



All permanent project information, user information, game objects, assets, scenes, animations, scripts, settings, and version information must be persisted through the backend into PostgreSQL.



For the initial implementation, store uploaded binary assets using PostgreSQL BYTEA, with file size limits, metadata, and authenticated asset-serving endpoints.



Do not silently introduce another storage system.



\---



\# 3. PRODUCT IDENTITY



Application name: GameForge



Product category: Browser-Based 2D Game Development Engine



Tagline:



"Imagine. Build. Play."



Alternative supporting tagline:



"Your ideas. Your worlds. Your games."



The application should communicate creativity, engineering, performance, and professionalism.



It must not look like a traditional student management system, generic SaaS dashboard, or AI-generated template.



Design it as a real professional developer tool.



\---



\# 4. DEVELOPMENT BEHAVIOR AND AGENT INSTRUCTIONS



Before writing code:



1\. Inspect the existing repository.

2\. Determine whether the repository is empty or contains existing work.

3\. Preserve valid existing implementations.

4\. Create a detailed implementation plan.

5\. Create a modular project structure.

6\. Identify dependencies and verify compatibility.

7\. Design the database schema.

8\. Define the API contracts.

9\. Define the editor-to-runtime communication architecture.

10\. Establish testing requirements.



Create and maintain these files:



\- README.md

\- ARCHITECTURE.md

\- DATABASE.md

\- API.md

\- IMPLEMENTATION\_PLAN.md

\- PROGRESS.md

\- TESTING.md

\- CHANGELOG.md

\- .env.example



Use these documents as the project's source of truth.



Do not simply explain how to build the application. Actually create the files and implement it.



Work systematically through development phases.



After each phase:



\- Run the application.

\- Check for compilation errors.

\- Test implemented functionality.

\- Fix errors.

\- Update PROGRESS.md.

\- Verify that previous features still work.

\- Record any incomplete functionality honestly.



Do not claim functionality has been implemented unless it genuinely works.



Do not leave important features as TODO comments.



Do not use fake API responses in the finished application.



Do not overwrite working modules unnecessarily.



If an advanced feature is too large for the current implementation phase, document it clearly and complete the core functionality first.



Prioritize a stable, working product over an enormous collection of broken features.



\---



\# 5. APPLICATION ARCHITECTURE



Implement modular Clean Architecture with separation of concerns.



The system must contain four major layers:



\## Presentation layer



Responsible for:



\- React components

\- Pages

\- Editor panels

\- User interactions

\- Forms

\- Application navigation

\- State synchronization



\## Application layer



Responsible for:



\- Use cases

\- Project operations

\- Scene management

\- Asset management

\- Game object manipulation

\- Editor commands

\- Export coordination



\## Domain layer



Responsible for:



\- Game project entities

\- Scene entities

\- Game object definitions

\- Component definitions

\- Event rules

\- Validation

\- Core business logic



The domain layer must not depend directly on Express, React, or PostgreSQL.



\## Infrastructure layer



Responsible for:



\- PostgreSQL repositories

\- Authentication implementation

\- Binary asset storage

\- External library integrations

\- HTTP communication

\- Export generation

\- Logging



Use dependency injection where practical.



Controllers must not directly contain all SQL queries, validation, and business logic.



Separate controllers, use cases, repositories, services, middleware, and domain models.



\---



\# 6. RECOMMENDED PROJECT STRUCTURE



Create a monorepo-style project similar to the following:



```

GameForge/

│

├── client/

│   ├── public/

│   ├── src/

│   │   ├── app/

│   │   ├── assets/

│   │   ├── components/

│   │   │   ├── common/

│   │   │   ├── layout/

│   │   │   ├── dialogs/

│   │   │   └── editor/

│   │   ├── features/

│   │   │   ├── authentication/

│   │   │   ├── dashboard/

│   │   │   ├── projects/

│   │   │   ├── scenes/

│   │   │   ├── game-objects/

│   │   │   ├── assets/

│   │   │   ├── physics/

│   │   │   ├── animation/

│   │   │   ├── scripting/

│   │   │   ├── events/

│   │   │   ├── audio/

│   │   │   ├── tilemaps/

│   │   │   ├── preview/

│   │   │   └── export/

│   │   ├── editor/

│   │   │   ├── core/

│   │   │   ├── viewport/

│   │   │   ├── hierarchy/

│   │   │   ├── inspector/

│   │   │   ├── commands/

│   │   │   ├── selection/

│   │   │   ├── transforms/

│   │   │   └── history/

│   │   ├── engine/

│   │   │   ├── core/

│   │   │   ├── runtime/

│   │   │   ├── rendering/

│   │   │   ├── physics/

│   │   │   ├── input/

│   │   │   ├── events/

│   │   │   ├── animation/

│   │   │   ├── audio/

│   │   │   ├── scripting/

│   │   │   └── serialization/

│   │   ├── hooks/

│   │   ├── pages/

│   │   ├── services/

│   │   ├── store/

│   │   ├── utils/

│   │   └── styles/

│   ├── package.json

│   └── vite.config.js

│

├── server/

│   ├── src/

│   │   ├── config/

│   │   ├── domain/

│   │   │   ├── entities/

│   │   │   └── repositories/

│   │   ├── application/

│   │   │   ├── use-cases/

│   │   │   └── services/

│   │   ├── infrastructure/

│   │   │   ├── database/

│   │   │   ├── repositories/

│   │   │   ├── authentication/

│   │   │   └── storage/

│   │   ├── presentation/

│   │   │   ├── controllers/

│   │   │   ├── routes/

│   │   │   └── middleware/

│   │   ├── validators/

│   │   ├── utils/

│   │   ├── app.js

│   │   └── server.js

│   ├── tests/

│   └── package.json

│

├── shared/

│   ├── schemas/

│   ├── constants/

│   ├── game-format/

│   └── runtime/

│

├── database/

│   ├── migrations/

│   ├── seeds/

│   └── schema.sql

│

├── templates/

├── tests/

├── docs/

├── README.md

├── ARCHITECTURE.md

├── DATABASE.md

├── API.md

├── IMPLEMENTATION\_PLAN.md

├── PROGRESS.md

├── .env.example

└── package.json

```



Adjust this structure where necessary, but maintain modularity and separation of responsibilities.



Never place the entire application inside one React component or one Express server file.



\---



\# 7. UI/UX DESIGN SYSTEM



\## Overall visual direction



Create a premium, modern, desktop-class game development interface.



Take design inspiration from:



\- Godot Engine

\- Unity Editor

\- Unreal Engine

\- Visual Studio Code

\- Figma

\- Linear

\- GDevelop



Do not copy any existing product's branding or interface exactly.



Combine their usability principles into an original GameForge design.



The interface should feel like serious professional software.



Avoid:



\- Excessively rounded cards

\- Generic Bootstrap-style dashboards

\- Unnecessary gradients

\- Oversized headings

\- Excessive padding

\- Giant empty spaces

\- Random emojis

\- Excessive glassmorphism

\- Decorative animations that interfere with editing

\- Huge sidebar navigation items

\- AI-generated-looking placeholder illustrations

\- Inconsistent icon sizes

\- Default browser form styling



\## Color system



Use a dark-first design system.



Suggested colors:



\- Main background: #0D1017

\- Editor background: #11151D

\- Primary panel: #171B24

\- Secondary panel: #1D222D

\- Hover background: #252B38

\- Border: #2B3240

\- Primary text: #E7EAF0

\- Secondary text: #9CA6B7

\- Muted text: #697386

\- Primary accent: #8B5CF6

\- Secondary accent: #6366F1

\- Success: #22C55E

\- Warning: #F59E0B

\- Error: #EF4444

\- Information: #38BDF8



Use CSS variables and centralized design tokens.



Support:



\- Dark theme

\- Light theme

\- High-contrast theme if practical

\- User-configurable accent colors



Save preferences to PostgreSQL.



\## Typography



Use Inter or another suitable modern UI font.



Use a monospace font for:



\- Code

\- Console logs

\- Numeric coordinate fields

\- Debugging information



Maintain compact, consistent typography appropriate for a desktop editor.



\## Interaction design



Include:



\- Hover states

\- Active states

\- Focus indicators

\- Disabled states

\- Context menus

\- Tooltips

\- Keyboard shortcut hints

\- Loading states

\- Toast notifications

\- Confirmation dialogs

\- Empty states

\- Error recovery states

\- Accessible labels



Use subtle animations between 120 and 220 milliseconds where appropriate.



Do not animate game objects in the scene editor unnecessarily.



Keep performance and responsiveness a priority.



\---



\# 8. LANDING PAGE



Create a visually impressive public landing page introducing GameForge.



The landing page must be separate from the authenticated editor.



Include:



\## Navigation



\- GameForge logo

\- Features

\- Documentation

\- Templates

\- About

\- Sign In

\- Get Started



\## Hero section



Headline:



"Build your next game. Right in your browser."



Supporting text explaining that users can design, develop, test, and export complete 2D games without installing additional software.



Primary call to action:



"Start Creating"



Secondary call to action:



"Explore the Editor"



Include a polished visual preview of the actual GameForge editor, preferably using real application screenshots or a functional interactive demo once the editor exists.



Do not pretend a decorative editor mockup is a fully functional demo.



\## Feature sections



Showcase:



\- Visual scene editing

\- Drag-and-drop game creation

\- Visual scripting

\- Real-time physics

\- JavaScript customization

\- Animation tools

\- Instant game previews

\- HTML5 exporting



\## Template showcase



Display actual playable or editable starter templates once available.



\## Footer



Include:



\- Documentation

\- Keyboard shortcuts

\- Privacy information

\- Project information

\- Credits



Avoid fake testimonials, fake user counts, and fake statistics.



\---



\# 9. AUTHENTICATION SYSTEM



Implement a complete secure authentication system.



Pages:



\- Sign In

\- Sign Up

\- Account Settings



Implement:



\- User registration

\- Unique email addresses

\- Username validation

\- Password hashing using bcrypt

\- Login

\- Logout

\- JWT authentication

\- Secure token handling

\- Protected frontend routes

\- Protected backend routes

\- Session expiration

\- Password change

\- Account deletion with confirmation



Use short-lived access tokens and securely managed refresh sessions, preferably with HttpOnly cookies.



Do not expose secrets in frontend environment variables.



Do not store plaintext passwords.



Do not implement a fake password-reset system. If password reset is included, it must use secure, expiring, single-use tokens and an actual configured delivery mechanism.



Every user must only be able to access projects and assets they own or have been explicitly granted access to.



\---



\# 10. PROJECT DASHBOARD



After authentication, display a polished project dashboard.



Include:



\- Welcome message

\- Recent projects

\- All projects

\- Starter templates

\- Project search

\- Sorting options

\- Grid/list view

\- Create project button

\- Import project button

\- User profile menu

\- Settings



Each project card must display:



\- Project thumbnail

\- Project name

\- Game type

\- Last modified date

\- Creation date where appropriate

\- Project status

\- Context menu



Context menu actions:



\- Open

\- Rename

\- Duplicate

\- Export project

\- Delete



Project deletion must require confirmation.



Project duplication must correctly duplicate its scenes, game objects, scripts, animations, events, settings, and asset references with remapped identifiers.



\## New project wizard



Allow users to select:



\- Project name

\- Description

\- Game type

\- Game resolution

\- Orientation

\- Background color

\- Physics engine

\- Starter template



Supported project types:



\- Empty 2D project

\- Platformer

\- Top-down

\- Puzzle

\- Arcade

\- Endless runner



Suggested resolutions:



\- 1280 × 720

\- 1920 × 1080

\- 800 × 600

\- 1080 × 1920

\- Custom resolution



When the project is created, persist it in PostgreSQL and navigate into the actual editor.



\---



\# 11. GAME EDITOR — MAIN WORKSPACE



This is the most important part of the entire application.



The editor must occupy the full browser workspace and behave like a desktop application.



Do not use a conventional webpage layout with a long vertically scrolling interface.



\## Main editor layout



Create a multi-panel interface containing:



\### Top menu bar



\- GameForge logo

\- Project name

\- File

\- Edit

\- View

\- Scene

\- Game Object

\- Project

\- Tools

\- Help



\### Main toolbar



Include:



\- Save

\- Undo

\- Redo

\- Select tool

\- Move tool

\- Rotate tool

\- Scale tool

\- Grid toggle

\- Snap toggle

\- Camera controls

\- Play

\- Pause

\- Stop

\- Restart

\- Export



\### Left panel



Scene hierarchy.



\### Center panel



Interactive 2D scene viewport.



\### Right panel



Object inspector and properties.



\### Bottom panel



Tabbed workspace containing:



\- Asset browser

\- Visual events

\- Animation editor

\- Script editor

\- Console

\- Debugger



\### Status bar



Display:



\- Current scene

\- Mouse world coordinates

\- Zoom percentage

\- Number of scene objects

\- Save status

\- Connection status

\- Runtime status

\- FPS during preview



Panels should be resizable.



Support collapsing and expanding panels.



Provide a distraction-free viewport mode.



Persist editor layout preferences to PostgreSQL.



The desktop experience should be optimized for resolutions from 1280 × 720 upward.



For smaller screens, provide an adapted layout with accessible panels rather than pretending a complex desktop editor works perfectly on a phone.



\---



\# 12. EDITOR MENU FUNCTIONALITY



All implemented menu items must work.



\## File menu



\- New project

\- Open project

\- Save project

\- Duplicate project

\- Import project

\- Export game

\- Export project

\- Project settings

\- Return to dashboard



\## Edit menu



\- Undo

\- Redo

\- Cut

\- Copy

\- Paste

\- Duplicate

\- Delete

\- Select all

\- Preferences



\## View menu



\- Toggle hierarchy

\- Toggle inspector

\- Toggle assets

\- Toggle console

\- Toggle grid

\- Reset layout

\- Zoom in

\- Zoom out

\- Reset zoom

\- Fullscreen editor



\## Scene menu



\- New scene

\- Rename scene

\- Duplicate scene

\- Delete scene

\- Set as startup scene

\- Scene settings



\## Game Object menu



\- Empty object

\- Sprite

\- Animated sprite

\- Rectangle

\- Circle

\- Text

\- Camera

\- Particle emitter

\- Tilemap

\- Audio object

\- UI button

\- Trigger zone



\## Help menu



\- Getting started

\- Keyboard shortcuts

\- API documentation

\- About GameForge



Do not display unsupported menu options as if they work.



Implement features progressively and expose them when ready.



\---



\# 13. SCENE MANAGEMENT



Projects must support multiple scenes.



Example:



\- MainMenu

\- Level1

\- Level2

\- GameOver

\- Victory



Implement:



\- Create scene

\- Rename scene

\- Duplicate scene

\- Delete scene

\- Reorder scenes

\- Switch active scene

\- Set startup scene

\- Configure scene dimensions

\- Configure scene background

\- Configure scene gravity

\- Configure camera settings



Scene transitions must work during preview and in exported games.



Each scene must have a unique identifier and belong to a specific project.



Each scene should maintain independent game objects, tilemaps, events, and configuration.



Do not lose unsaved changes when switching scenes.



\---



\# 14. SCENE HIERARCHY



Implement a professional hierarchical object tree.



Example:



```

Main Scene

├── World

│   ├── Ground

│   ├── Platforms

│   └── Background

├── Player

│   ├── PlayerSprite

│   └── Hitbox

├── Enemies

│   ├── Enemy01

│   └── Enemy02

├── Collectibles

│   ├── Coin01

│   └── Coin02

├── MainCamera

└── UI

&#x20;   ├── ScoreText

&#x20;   └── HealthBar

```



Required functionality:



\- Select object

\- Multi-select objects

\- Rename objects

\- Delete objects

\- Duplicate objects

\- Reorder objects

\- Parent objects

\- Unparent objects

\- Expand and collapse groups

\- Toggle visibility

\- Toggle lock status

\- Search objects

\- Drag-and-drop hierarchy organization

\- Right-click context menu



Prevent circular parenting.



Changes made in the hierarchy must immediately reflect in the viewport and inspector.



Support parent-relative transformations where applicable.



Use stable object identifiers instead of relying on mutable object names.



\---



\# 15. INTERACTIVE SCENE VIEWPORT



Create a genuinely interactive 2D editing viewport.



The viewport must display the actual game scene.



Use a dedicated editor renderer or controlled Phaser editor scene rather than running active gameplay logic while editing.



\## Camera controls



Implement:



\- Mouse wheel zoom

\- Zoom toward cursor

\- Middle mouse button panning

\- Spacebar-assisted panning

\- Fit scene to viewport

\- Focus selected object

\- Reset camera

\- Configurable zoom level



\## Visual guides



Display:



\- Configurable grid

\- World origin

\- Scene boundaries

\- Camera bounds

\- Selection outlines

\- Object labels where useful

\- Transform handles

\- Collision bounds

\- Alignment guides



\## Selection



Support:



\- Click selection

\- Multi-selection with Shift or Ctrl

\- Drag-box selection

\- Deselection by clicking empty space

\- Selection synchronization with hierarchy



\## Transform tools



Implement:



\### Move tool



Drag objects around the scene.



\### Rotate tool



Rotate objects using a visible rotation handle.



\### Scale tool



Resize objects using visible handles.



\### Snap system



Support:



\- Grid snapping

\- Configurable grid size

\- Position snapping

\- Rotation snapping

\- Temporary snap override



\## Asset drag-and-drop



Users must be able to drag an image from the asset browser into the viewport.



Doing so must:



1\. Create a new game object.

2\. Assign the selected sprite.

3\. Determine the world position from the drop coordinates.

4\. Add the object to the hierarchy.

5\. Select the new object.

6\. Display its properties.

7\. Register an undoable editor command.

8\. Schedule autosave.



Implement proper screen-to-world and world-to-screen coordinate conversion.



Correctly account for viewport zoom, camera movement, canvas scaling, and browser device pixel ratio.



\---



\# 16. OBJECT INSPECTOR



The inspector must display the properties of the currently selected object.



Properties must be editable in real time.



\## General properties



\- Object name

\- Object type

\- Active state

\- Visibility

\- Lock status

\- Tags

\- Parent

\- Rendering order



\## Transform component



\- Position X

\- Position Y

\- Rotation

\- Scale X

\- Scale Y

\- Width

\- Height

\- Origin X

\- Origin Y



Provide numeric inputs, reset controls, and optional drag-adjustment behavior.



\## Sprite component



\- Assigned texture

\- Texture preview

\- Tint

\- Opacity

\- Flip horizontal

\- Flip vertical

\- Frame index

\- Blend mode where supported



\## Physics component



\- Physics enabled

\- Static body

\- Dynamic body

\- Sensor or trigger

\- Gravity enabled

\- Mass

\- Friction

\- Bounce or restitution

\- Velocity X

\- Velocity Y

\- Collision category

\- Collision mask



Only show properties supported by the selected physics system.



\## Collider component



\- Rectangle collider

\- Circle collider

\- Collider dimensions

\- Collider offset

\- Trigger mode

\- Collision visualization



\## Animation component



\- Assigned animation

\- Playback speed

\- Loop

\- Autoplay



\## Audio component



\- Audio asset

\- Volume

\- Loop

\- Autoplay

\- Mute



\## Text component



\- Text content

\- Font family

\- Font size

\- Text color

\- Alignment

\- Stroke

\- Shadow

\- Word wrapping



\## Script component



\- Assigned script

\- Enable or disable script

\- Editable exposed variables



\## Add component menu



Allow users to dynamically add supported components.



Prevent duplicate incompatible components.



Component removal must update the inspector and runtime behavior.



\---



\# 17. COMPONENT-BASED GAME OBJECT SYSTEM



Do not hardcode every object as a unique custom React component.



Create a reusable component-based game object model.



Example:



```json

{

&#x20; "id": "object-uuid",

&#x20; "name": "Player",

&#x20; "type": "sprite",

&#x20; "parentId": null,

&#x20; "active": true,

&#x20; "visible": true,

&#x20; "tags": \["player"],

&#x20; "components": {

&#x20;   "transform": {

&#x20;     "x": 200,

&#x20;     "y": 300,

&#x20;     "rotation": 0,

&#x20;     "scaleX": 1,

&#x20;     "scaleY": 1

&#x20;   },

&#x20;   "sprite": {

&#x20;     "assetId": "asset-uuid",

&#x20;     "opacity": 1,

&#x20;     "flipX": false

&#x20;   },

&#x20;   "physics": {

&#x20;     "enabled": true,

&#x20;     "bodyType": "dynamic",

&#x20;     "gravityEnabled": true,

&#x20;     "bounce": 0

&#x20;   },

&#x20;   "collider": {

&#x20;     "shape": "rectangle",

&#x20;     "width": 32,

&#x20;     "height": 48

&#x20;   }

&#x20; }

}

```



This is a data-driven architecture.



Game objects should be serialized into a consistent game format and reconstructed by the game runtime.



Use PostgreSQL JSONB for flexible component properties while maintaining relational ownership, scene associations, and appropriate constraints.



Ensure that project serialization includes a schema version.



Validate component configuration before saving and before runtime execution.



\---



\# 18. ASSET MANAGEMENT SYSTEM



Implement an integrated asset browser.



Support:



\- PNG

\- JPG/JPEG

\- WebP

\- Supported sprite sheets

\- MP3

\- WAV

\- OGG where browser-supported

\- JSON asset definitions where appropriate



Users must be able to:



\- Upload files

\- Import multiple files

\- Drag and drop files

\- Create asset folders

\- Rename assets

\- Search assets

\- Filter by asset type

\- Preview images

\- Preview audio

\- Move assets between folders

\- Delete assets

\- View file information



Display:



\- File name

\- File type

\- File size

\- Image dimensions

\- Upload date

\- Thumbnail

\- References where applicable



Implement a server-side asset storage service.



Store asset bytes and metadata in PostgreSQL for the initial architecture.



Avoid fetching binary contents for every asset list operation. Return lightweight metadata and authenticated asset URLs.



Validate actual file signatures and supported MIME types.



Implement configurable file size limits.



Never serve user-uploaded HTML or executable JavaScript as trusted application-origin content.



When deleting an asset used by a scene, display a warning and either prevent deletion or require an explicit replacement/removal operation.



Do not silently break game objects.



\---



\# 19. BUILT-IN GAME ENGINE RUNTIME



Build a reusable runtime layer using Phaser.js.



The editor and runtime must be separate systems.



The editor modifies serialized scene data.



The runtime reads serialized scene data and creates an actual Phaser game instance.



Implement a runtime loader responsible for:



1\. Loading project configuration.

2\. Loading the startup scene.

3\. Loading assets.

4\. Creating game objects.

5\. Assigning sprite textures.

6\. Initializing physics.

7\. Creating collision bodies.

8\. Initializing animation.

9\. Registering keyboard inputs.

10\. Registering event rules.

11\. Initializing scripts.

12\. Running the game loop.

13\. Managing scene transitions.

14\. Cleaning up resources.



Do not directly share mutable editor objects with the game runtime.



When users press Play, create a snapshot of the current project and run that snapshot.



When users press Stop:



\- Destroy the game instance.

\- Remove input listeners.

\- Dispose of audio resources.

\- Clear timers.

\- Release runtime references.

\- Return to the original editor state.



Gameplay movement and object destruction must not modify the original editor project.



This separation is mandatory.



Use the same runtime implementation for editor previews and exported games wherever possible to minimize behavior differences.



\---



\# 20. PHYSICS ENGINE



Implement functional 2D game physics using Phaser's supported physics systems.



Required capabilities:



\- Gravity

\- Velocity

\- Acceleration

\- Static objects

\- Dynamic objects

\- Collision detection

\- Collision response

\- Bounce

\- Friction where supported

\- Trigger zones

\- Collision layers or categories

\- Ground detection

\- Platform collisions



Support a basic platformer where:



\- The player falls under gravity.

\- The player lands on ground.

\- The player moves left and right.

\- The player jumps only when allowed.

\- The player collides with walls.

\- Coins can be collected.

\- Enemies can damage the player.



Implement visual collider editing and debug outlines.



Physics behavior must be determined from object component configuration.



Do not simulate physics by randomly modifying CSS coordinates.



Do not advertise unsupported physics features.



Expose advanced physics configuration only when it is actually supported and tested.



\---



\# 21. VISUAL EVENT PROGRAMMING SYSTEM



This is one of GameForge's flagship features.



Create a visual, no-code event system inspired by GDevelop and Construct.



Users should be able to implement gameplay logic without writing JavaScript.



Use a condition-and-action architecture.



Each event consists of:



\- Event name

\- Enabled state

\- Trigger

\- Conditions

\- Actions

\- Execution settings



\## Supported triggers



\- On scene start

\- Every frame

\- On key pressed

\- On key released

\- While key is held

\- On mouse click

\- On collision enter

\- On collision exit

\- On trigger overlap

\- On timer elapsed

\- On object destroyed

\- On variable changed where supported



\## Supported conditions



\- Key is held

\- Object exists

\- Objects overlap

\- Object is on ground

\- Variable equals value

\- Variable greater than value

\- Variable less than value

\- Object position comparison

\- Object has tag

\- Timer has finished

\- Random probability



\## Supported actions



\- Set position

\- Move object

\- Set velocity

\- Add velocity

\- Apply force where supported

\- Jump

\- Rotate object

\- Set object visibility

\- Spawn object

\- Destroy object

\- Change animation

\- Play animation

\- Stop animation

\- Play sound

\- Stop sound

\- Set variable

\- Add to variable

\- Subtract from variable

\- Change text

\- Change scene

\- Restart scene

\- Set camera position

\- Follow object with camera

\- Start timer

\- Stop timer



\## Visual event editor interface



Provide:



\- Add event button

\- Add trigger button

\- Add condition button

\- Add action button

\- Event reordering

\- Event duplication

\- Enable/disable controls

\- Event deletion

\- Searchable condition and action selectors

\- Object dropdown selectors

\- Variable selectors

\- Parameter forms



Use descriptive human-readable summaries.



Example:



```

EVENT: Player Movement



WHEN:

&#x20;   Right Arrow is held



IF:

&#x20;   Player exists



DO:

&#x20;   Set Player velocity X to 200

```



Example:



```

EVENT: Collect Coin



WHEN:

&#x20;   Player overlaps Coin



DO:

&#x20;   Add 1 to Score

&#x20;   Destroy the collided Coin instance

&#x20;   Play CollectSound

&#x20;   Update ScoreText

```



Implement runtime instance selection correctly.



If multiple coins exist, collecting one coin must destroy the specific collided coin, not every coin in the scene.



\## Event execution architecture



Create an event interpreter that maps supported condition types and action types to registered runtime handlers.



Do not use unrestricted `eval()` to interpret visual events.



Validate all event definitions.



Support:



\- All conditions required

\- Any condition required

\- Condition negation where appropriate

\- Run once

\- Repeated execution

\- Trigger-once behavior

\- Nested event groups as an advanced feature



Use edge-triggered collision events for actions that should execute once.



Prevent recursive event execution and accidental infinite dispatch cycles.



Add execution limits for safety and debugging.



\---



\# 22. GAME VARIABLES SYSTEM



Implement configurable game variables.



Variable scopes:



\- Global project variables

\- Scene variables

\- Object-instance variables



Supported types:



\- Number

\- String

\- Boolean



Example:



```

Score = 0

Health = 100

Lives = 3

GameStarted = false

```



Users must be able to:



\- Create variables

\- Rename variables

\- Delete variables

\- Configure initial values

\- Select variables in visual events

\- Modify values during runtime

\- Inspect values during debugging



Handle variable references through stable identifiers.



Support text binding or event-driven text updates.



Example:



```

Score: 150

Health: 75

```



Global variables must survive scene transitions during gameplay.



Scene variables must initialize according to the scene lifecycle.



Runtime variables must not permanently overwrite editor-defined default values.



\---



\# 23. JAVASCRIPT SCRIPT EDITOR



Integrate Monaco Editor.



Allow advanced users to write custom JavaScript game logic.



Provide:



\- JavaScript syntax highlighting

\- Code completion for documented GameForge APIs where practical

\- Line numbers

\- Automatic indentation

\- Error highlighting

\- Search and replace

\- Script tabs

\- Script creation

\- Script renaming

\- Script deletion

\- Script attachment to game objects

\- Documentation panel

\- Console output



Define a controlled scripting API.



Example:



```javascript

export function onStart(ctx) {

&#x20; ctx.log("Player initialized");

}



export function onUpdate(ctx, delta) {

&#x20; if (ctx.input.isDown("ArrowRight")) {

&#x20;   ctx.self.setVelocityX(200);

&#x20; }



&#x20; if (ctx.input.isDown("ArrowLeft")) {

&#x20;   ctx.self.setVelocityX(-200);

&#x20; }

}

```



Provide lifecycle hooks such as:



\- onStart

\- onUpdate

\- onCollision

\- onDestroy



Expose documented capabilities through a controlled context object.



Potential API namespaces:



\- ctx.self

\- ctx.input

\- ctx.physics

\- ctx.scene

\- ctx.audio

\- ctx.variables

\- ctx.time

\- ctx.log



\## Critical scripting security



User scripts must never execute inside the authenticated React application's JavaScript context.



Do not use unrestricted `eval()` or `new Function()` in the main application.



Implement script execution through an isolated environment, such as a sandboxed iframe without same-origin privileges, or an appropriately isolated worker/runtime design.



Use a validated message protocol.



Do not expose:



\- Authentication tokens

\- Cookies

\- Database credentials

\- Application DOM

\- Other users' project data

\- Privileged backend operations



Restrict or disable network access for untrusted scripts.



Implement a termination mechanism for scripts that freeze or consume excessive resources.



Never execute uploaded scripts on the backend server.



Treat safe script isolation as a separate advanced milestone. Do not expose arbitrary script execution until isolation and termination behavior have been tested.



If full isolation cannot be achieved safely, retain the visual event system as the primary gameplay programming system and mark custom scripting as unavailable until completed.



\---



\# 24. ANIMATION EDITOR



Create a sprite-based animation editor.



Users must be able to import sprite sheets and define animations.



Support:



\- Frame width

\- Frame height

\- Frame spacing

\- Margin

\- Frame selection

\- Frame duration

\- Animation FPS

\- Looping

\- Animation naming



Example animations:



\- Idle

\- Walk

\- Run

\- Jump

\- Attack

\- Death



\## Animation editor interface



Include:



\- Sprite sheet preview

\- Selectable frame grid

\- Animation timeline

\- Playback controls

\- Frame thumbnails

\- Current frame indicator

\- FPS control

\- Loop toggle

\- Animation preview

\- Save animation button



Users should be able to create multiple animations from one sprite sheet.



Integrate animations into Phaser's runtime animation system.



Allow animation playback through visual events.



Example:



```

When Player velocity X is not zero:

&#x20;   Play Walk animation



When Player velocity X equals zero:

&#x20;   Play Idle animation

```



Prevent restarting the same animation every frame unnecessarily.



Persist animation definitions in PostgreSQL.



\---



\# 25. TILEMAP AND LEVEL EDITOR



Implement a functional tilemap editor for creating game levels.



Users must be able to:



\- Import a tileset image.

\- Define tile width and height.

\- Select tiles from the tileset.

\- Paint tiles on a grid.

\- Erase tiles.

\- Create tile layers.

\- Toggle layer visibility.

\- Reorder layers.

\- Configure collision-enabled tiles.

\- Configure map dimensions.

\- Save tilemap data.



Tools:



\- Pencil

\- Eraser

\- Fill tool

\- Rectangle tool

\- Tile picker



Suggested layers:



\- Background

\- Terrain

\- Decoration

\- Collision

\- Foreground



Implement flood fill with boundary checks.



Support undo and redo for tile painting.



Batch individual strokes into a single history command where practical.



Render tilemaps efficiently through Phaser tilemap functionality or an equivalent optimized runtime representation.



Do not create thousands of separate React DOM elements for every map tile.



Persist tilemap data and collision settings in PostgreSQL.



\---



\# 26. CAMERA SYSTEM



Implement a configurable 2D game camera.



Required functionality:



\- Camera position

\- Camera zoom

\- Follow target

\- Follow smoothing

\- World bounds

\- Background color

\- Camera shake

\- Fade in

\- Fade out

\- Camera preview bounds in the editor



Users should be able to select a player object as the camera follow target.



For platformer games, the camera should smoothly follow the player through the level while respecting configured world boundaries.



Provide a distinction between:



\- Editor viewport camera

\- Actual gameplay camera



Editing the viewport must not modify the gameplay camera unless the user explicitly edits camera properties.



\---



\# 27. AUDIO SYSTEM



Implement an integrated audio manager.



Support:



\- Background music

\- Sound effects

\- Audio preview

\- Volume adjustment

\- Looping

\- Play

\- Pause

\- Stop

\- Mute

\- Master volume



Use browser-supported audio formats.



Handle browser autoplay restrictions.



Audio must initialize appropriately after user interaction.



Examples:



\- Play a sound when collecting coins.

\- Play a jump sound when jumping.

\- Play background music when entering a level.

\- Stop music when changing scenes.



Provide independent music and sound-effect volume controls.



Ensure all audio is stopped when preview ends.



\---



\# 28. PARTICLE SYSTEM



Implement a configurable particle emitter using Phaser's supported particle features.



Properties:



\- Particle texture

\- Emission rate

\- Maximum particles

\- Lifetime

\- Speed

\- Direction

\- Gravity

\- Scale

\- Opacity

\- Tint

\- Emission area



Provide useful presets:



\- Explosion

\- Fire

\- Smoke

\- Sparkles

\- Rain

\- Snow

\- Coin collection



Particle emitters should be editable from the inspector and triggerable through the event system.



Set reasonable particle limits to prevent browser performance problems.



This is an advanced feature and must not delay completion of the main editor and runtime.



\---



\# 29. PREFAB SYSTEM



Implement reusable game object templates.



Users should be able to convert an object or object group into a prefab.



Example prefabs:



\- Player

\- Enemy

\- Coin

\- Platform

\- Projectile

\- Health pickup



Required functionality:



\- Create prefab from selected object.

\- Name prefab.

\- Store prefab in project.

\- Instantiate prefab into scene.

\- Duplicate prefab.

\- Edit prefab definition.

\- Delete prefab.

\- Spawn prefab using visual events.



When a prefab is instantiated, generate new object identifiers.



Do not accidentally share mutable component state between instances.



If linked prefab instances are implemented, distinguish between inherited properties and instance overrides.



A simpler copy-based prefab implementation is acceptable for the initial version if documented clearly.



\---



\# 30. GAME UI AND HUD EDITOR



Allow users to create basic in-game interfaces.



Supported UI elements:



\- Text

\- Button

\- Image

\- Rectangle

\- Health bar

\- Progress bar



Support:



\- Position

\- Size

\- Anchoring

\- Text content

\- Colors

\- Visibility

\- Font size

\- Opacity



Allow UI elements to remain fixed relative to the game camera.



Example:



```

Score: 120

Lives: 3

Health: \[██████░░░░]

```



Users must be able to create:



\- Main menu

\- Pause menu

\- Game over screen

\- Victory screen

\- Level selection

\- HUD



UI buttons must support actions such as:



\- Start game

\- Change scene

\- Restart scene

\- Resume game

\- Play sound



Ensure UI input does not unintentionally trigger unrelated gameplay interactions.



\---



\# 31. LIVE GAME PREVIEW



Implement a complete preview system.



Toolbar controls:



\- Play

\- Pause

\- Resume

\- Stop

\- Restart

\- Fullscreen



Support previewing:



\- Current scene

\- Startup scene

\- Complete game



The preview must run inside a dedicated game container.



Provide an isolated runtime context where appropriate.



\## Runtime debugging overlay



Display:



\- FPS

\- Active object count

\- Physics body count

\- Current scene

\- Collision outlines

\- Runtime variables



Allow users to enable or disable debug rendering.



Ensure pause stops the relevant simulation and audio behavior according to documented semantics.



Stopping the game must restore the original editor state.



Preview must use current editor changes, including unsaved changes, without modifying persistent project data through gameplay.



Do not reload the entire React application every time the user presses Play.



\---



\# 32. UNDO AND REDO SYSTEM



Implement a real editor history system using the Command Pattern or another well-defined reversible-operation architecture.



Every major editor modification should support undo and redo.



Examples:



\- Create object

\- Delete object

\- Move object

\- Rotate object

\- Scale object

\- Rename object

\- Change object properties

\- Add component

\- Remove component

\- Reparent object

\- Paint tiles

\- Create events

\- Edit events



Commands should implement:



\- Execute

\- Undo

\- Redo where necessary



Maintain history and redo stacks.



When the user performs a new modification after undoing an action, clear the invalid redo branch.



Do not create one undo command for every mouse movement during dragging.



A complete drag operation should normally count as one command.



Set a configurable history size limit.



Keep editor history in memory. Persist actual project changes through PostgreSQL.



\---



\# 33. AUTOSAVE AND PROJECT PERSISTENCE



IndexedDB and local persistent databases are prohibited.



Implement server-backed autosave.



Workflow:



1\. User modifies the project.

2\. Zustand updates temporary editor state.

3\. Mark project as dirty.

4\. Debounce save requests.

5\. Serialize changed project information.

6\. Send validated changes to the Express API.

7\. Persist changes in a PostgreSQL transaction.

8\. Update project revision.

9\. Return server acknowledgement.

10\. Display saved status.



Use a debounce delay around 800–1500 milliseconds, configurable if necessary.



Do not send a database update for every mouse movement.



Implement save indicators:



\- Unsaved changes

\- Saving...

\- All changes saved

\- Save failed

\- Connection lost

\- Conflict detected



Prevent older asynchronous save responses from incorrectly marking newer changes as saved.



Use revision numbers or optimistic concurrency control.



Manual Ctrl+S must trigger saving immediately.



If the network connection fails:



\- Keep unsaved changes in memory.

\- Display a visible warning.

\- Allow the user to retry.

\- Retry safely when connectivity returns.

\- Warn before navigating away with unsaved changes.



Do not falsely display "Saved" when a request has failed.



Do not introduce IndexedDB or LocalStorage as an offline fallback.



Offline persistence is explicitly outside the project requirements.



\---



\# 34. PROJECT VERSION HISTORY



Implement optional project snapshots after the core save system is stable.



Users should be able to:



\- Create a named snapshot.

\- View saved snapshots.

\- Inspect snapshot dates.

\- Restore a snapshot.

\- Delete snapshots.



A snapshot should contain validated serialized project state and references to required asset versions.



Restoration must use a database transaction.



Create a backup snapshot before destructive restoration when practical.



Maintain a reasonable snapshot retention limit.



Do not implement full Git internals unnecessarily.



\---



\# 35. GAME EXPORT SYSTEM



The export system is mandatory and must genuinely work.



Users must be able to export completed games as standalone HTML5 games.



\## Export options



\- Game title

\- Canvas resolution

\- Responsive scaling

\- Fullscreen support

\- Background color

\- Debug mode inclusion

\- Include or exclude source project data

\- Export file name



\## Export output



Create a ZIP file containing a structure similar to:



```

MyGame/

├── index.html

├── game.js

├── runtime/

│   ├── phaser.min.js

│   └── gameforge-runtime.js

├── data/

│   └── project.json

├── assets/

│   ├── images/

│   └── audio/

├── LICENSES.txt

└── README.txt

```



Use JSZip or a suitable ZIP generation library.



The exported game must:



\- Contain the required runtime.

\- Contain the required project data.

\- Contain all necessary assets.

\- Initialize the startup scene.

\- Support configured physics.

\- Execute visual events.

\- Play animations and sounds.

\- Support scene transitions.

\- Operate without access to the GameForge backend.

\- Not require GameForge authentication.

\- Not contain user passwords, authentication tokens, or database credentials.



Bundle runtime dependencies locally rather than requiring external CDN access wherever practical.



The game must be playable when served from a standard static web server or static hosting platform.



If the export relies on browser fetch requests, provide instructions explaining why opening index.html directly through file:// may not work.



If practical, also provide a single HTML export mode with embedded assets for smaller games.



Include relevant third-party license notices.



Test the exported game independently from the editor.



A ZIP containing only JSON project data is not a successful game export.



\---



\# 36. PROJECT IMPORT AND EXPORT



Distinguish between:



\- Export playable game

\- Export editable GameForge project



Create a versioned portable project format, such as:



`.gameforge`



The format may internally be a ZIP package containing:



\- Project manifest

\- Scene data

\- Game objects

\- Assets

\- Events

\- Animations

\- Variables

\- Prefabs

\- Settings

\- Supported scripts



Import workflow:



1\. Select project package.

2\. Validate package structure.

3\. Validate schema version.

4\. Validate file sizes.

5\. Validate asset types.

6\. Reject invalid or unsafe paths.

7\. Generate new identifiers.

8\. Remap internal references.

9\. Import using a database transaction.

10\. Open imported project.



Protect against malformed archives, path traversal, excessive decompressed sizes, and unsafe content.



Imported JavaScript must not execute automatically.



\---



\# 37. POSTGRESQL DATABASE DESIGN



Design a normalized relational database with JSONB where flexible component definitions are required.



Use UUID primary keys where appropriate.



Include timestamps.



Use foreign keys, indexes, constraints, and transactions.



Suggested database tables:



\## users



\- id

\- username

\- email

\- password\_hash

\- created\_at

\- updated\_at



\## refresh\_sessions



\- id

\- user\_id

\- token\_hash

\- expires\_at

\- revoked\_at

\- created\_at



\## user\_preferences



\- id

\- user\_id

\- theme

\- accent\_color

\- editor\_layout JSONB

\- keyboard\_preferences JSONB

\- updated\_at



\## projects



\- id

\- user\_id

\- name

\- description

\- game\_type

\- width

\- height

\- physics\_type

\- background\_color

\- startup\_scene\_id

\- revision

\- schema\_version

\- created\_at

\- updated\_at



\## scenes



\- id

\- project\_id

\- name

\- width

\- height

\- background\_color

\- gravity\_x

\- gravity\_y

\- camera\_settings JSONB

\- sort\_order

\- created\_at

\- updated\_at



\## game\_objects



\- id

\- scene\_id

\- parent\_id

\- name

\- object\_type

\- active

\- visible

\- locked

\- sort\_order

\- tags JSONB

\- components JSONB

\- created\_at

\- updated\_at



\## asset\_folders



\- id

\- project\_id

\- parent\_id

\- name

\- created\_at



\## assets



\- id

\- project\_id

\- folder\_id

\- name

\- original\_filename

\- mime\_type

\- asset\_type

\- file\_size

\- file\_data BYTEA

\- width

\- height

\- duration

\- content\_hash

\- created\_at

\- updated\_at



\## animations



\- id

\- project\_id

\- asset\_id

\- name

\- frame\_width

\- frame\_height

\- frames JSONB

\- frame\_rate

\- loop

\- created\_at

\- updated\_at



\## events



\- id

\- scene\_id

\- name

\- trigger JSONB

\- conditions JSONB

\- actions JSONB

\- execution\_config JSONB

\- enabled

\- sort\_order

\- created\_at

\- updated\_at



\## variables



\- id

\- project\_id

\- scene\_id

\- game\_object\_id

\- name

\- variable\_type

\- scope

\- initial\_value JSONB

\- created\_at

\- updated\_at



Use constraints to ensure variable scope matches its owner references.



\## scripts



\- id

\- project\_id

\- name

\- source\_code

\- created\_at

\- updated\_at



\## prefabs



\- id

\- project\_id

\- name

\- definition JSONB

\- created\_at

\- updated\_at



\## tilemaps



\- id

\- scene\_id

\- name

\- tileset\_asset\_id

\- tile\_width

\- tile\_height

\- map\_width

\- map\_height

\- layers JSONB

\- collision\_config JSONB

\- created\_at

\- updated\_at



\## project\_versions



\- id

\- project\_id

\- name

\- revision

\- snapshot\_data JSONB

\- created\_at



This schema is a starting point, not an instruction to introduce unnecessary duplicate data.



Improve it where required.



Ensure that:



\- Users cannot access other users' projects.

\- Assets belong to the correct project.

\- Scene references belong to the correct project.

\- Game object parent references belong to the same scene.

\- Project startup scene belongs to the project.

\- Deletion rules are explicitly defined.

\- Required operations use transactions.

\- Frequently queried foreign keys are indexed.

\- SQL queries are parameterized.

\- Database migrations are repeatable and versioned.



Do not rely solely on frontend checks for ownership or data integrity.



\---



\# 38. REST API DESIGN



Use a consistent versioned API prefix:



```

/api/v1

```



\## Authentication endpoints



```

POST   /auth/register

POST   /auth/login

POST   /auth/refresh

POST   /auth/logout

GET    /auth/me

PATCH  /auth/password

DELETE /auth/account

```



\## Project endpoints



```

GET    /projects

POST   /projects

GET    /projects/:projectId

PATCH  /projects/:projectId

DELETE /projects/:projectId

POST   /projects/:projectId/duplicate

GET    /projects/:projectId/state

PUT    /projects/:projectId/state

```



\## Scene endpoints



```

GET    /projects/:projectId/scenes

POST   /projects/:projectId/scenes

GET    /scenes/:sceneId

PATCH  /scenes/:sceneId

DELETE /scenes/:sceneId

POST   /scenes/:sceneId/duplicate

```



\## Game object endpoints



```

GET    /scenes/:sceneId/objects

POST   /scenes/:sceneId/objects

PATCH  /objects/:objectId

DELETE /objects/:objectId

POST   /scenes/:sceneId/objects/batch

```



\## Asset endpoints



```

GET    /projects/:projectId/assets

POST   /projects/:projectId/assets

GET    /assets/:assetId

GET    /assets/:assetId/content

PATCH  /assets/:assetId

DELETE /assets/:assetId

```



Create equivalent CRUD or project-state operations for:



\- Events

\- Animations

\- Variables

\- Scripts

\- Prefabs

\- Tilemaps

\- User preferences

\- Project versions



Avoid maintaining two inconsistent update pathways.



If project-state saving and individual CRUD endpoints coexist, define clear revision and transactional semantics.



Use consistent success and error responses.



Example success:



```json

{

&#x20; "success": true,

&#x20; "data": {},

&#x20; "message": "Project saved successfully"

}

```



Example error:



```json

{

&#x20; "success": false,

&#x20; "error": {

&#x20;   "code": "PROJECT\_NOT\_FOUND",

&#x20;   "message": "Project was not found"

&#x20; }

}

```



Use appropriate HTTP status codes.



Add request validation and centralized error handling.



Never return database stack traces or password hashes to clients.



\---



\# 39. FRONTEND STATE MANAGEMENT



Use modular Zustand stores.



Suggested stores:



\- authStore

\- projectStore

\- sceneStore

\- selectionStore

\- historyStore

\- assetStore

\- editorStore

\- runtimeStore

\- settingsStore

\- saveStore



Separate:



\- Persistent project data

\- Temporary editor state

\- Runtime-only state

\- UI preferences

\- Authentication state



Do not use Zustand persistence middleware backed by LocalStorage or IndexedDB.



Avoid unnecessary duplication of data.



Use selectors to minimize React rerenders.



Do not update global React state on every Phaser frame.



High-frequency runtime state should remain within the runtime and be sampled for debugging displays at controlled intervals.



\---



\# 40. KEYBOARD SHORTCUTS



Implement professional keyboard shortcuts.



Suggested defaults:



\- Ctrl+S: Save

\- Ctrl+Z: Undo

\- Ctrl+Shift+Z: Redo

\- Ctrl+Y: Redo

\- Ctrl+C: Copy

\- Ctrl+V: Paste

\- Ctrl+X: Cut

\- Ctrl+D: Duplicate

\- Ctrl+A: Select all

\- Delete: Delete selection

\- Escape: Clear selection or close active dialog

\- Q: Select tool

\- W: Move tool

\- E: Rotate tool

\- R: Scale tool

\- F: Focus selected object

\- G: Toggle grid

\- Space + Drag: Pan viewport

\- F5: Play or restart where safely intercepted

\- F6: Pause/resume

\- Shift+F5: Stop



Do not intercept normal typing shortcuts while the user is entering text or editing code.



Browser-reserved shortcuts may not always be interceptable; provide alternative menu actions.



Display shortcut hints in tooltips and menus.



Implement a keyboard shortcut reference dialog.



\---



\# 41. EDITOR CONSOLE AND DEBUGGER



Create a professional console panel.



Support:



\- Information logs

\- Warnings

\- Errors

\- Runtime logs

\- Script logs

\- Save errors

\- Asset loading errors



Console functionality:



\- Timestamp

\- Log level

\- Message

\- Source

\- Search

\- Filter

\- Clear

\- Copy



Avoid flooding the console with repeated per-frame errors.



Implement grouped repeated messages where practical.



Provide a runtime debugger displaying:



\- Current scene

\- Active runtime objects

\- Object positions

\- Object velocities

\- Variables

\- Physics state



Runtime inspection must be read-only initially unless explicit safe editing functionality is implemented.



Show meaningful human-readable errors.



Do not let an invalid object configuration crash the entire editor.



\---



\# 42. STARTER GAME TEMPLATES



Create fully functional starter templates using GameForge's actual project format.



Templates must not be separate hardcoded games that bypass the engine.



They must be editable through the same editor used for normal projects.



\## Template 1 — Platformer



Include:



\- Player movement

\- Jumping

\- Ground

\- Platforms

\- Collectible coins

\- Enemies

\- Health or lives

\- Score

\- Victory condition

\- Game over condition



\## Template 2 — Top-down adventure



Include:



\- Four-direction movement

\- Walls

\- Collision detection

\- Collectibles

\- Camera follow

\- Scene transition



\## Template 3 — Endless runner



Include:



\- Automatic movement or scrolling

\- Jumping

\- Obstacle spawning

\- Increasing difficulty

\- Score tracking

\- Game over

\- Restart



\## Template 4 — Arcade shooter



Include:



\- Player movement

\- Projectile spawning

\- Enemy spawning

\- Collision detection

\- Score tracking

\- Health

\- Game over



\## Template 5 — Empty project



Include:



\- One empty scene

\- Default camera

\- Basic project settings



Complete the platformer template first.



Only add additional templates when their required features are stable.



Use original generated geometric assets, original simple pixel art, or appropriately licensed assets.



Include attribution and license notices when required.



\---



\# 43. OPTIONAL BUILT-IN PIXEL ART EDITOR



After completing core functionality, implement a small pixel art editor.



Support:



\- Configurable canvas size

\- Pencil tool

\- Eraser

\- Fill tool

\- Color palette

\- Color picker

\- Zoom

\- Grid

\- Undo/redo

\- Transparent background

\- PNG export

\- Save as project asset



Suggested canvas sizes:



\- 16 × 16

\- 32 × 32

\- 64 × 64



Users should be able to draw a sprite and immediately insert it into the scene.



Persist saved sprites through the standard PostgreSQL asset management system.



Do not add another database.



\---



\# 44. OPTIONAL GAME SHARING SYSTEM



If all core features are complete, implement public game sharing.



Users can publish a specific version of their game.



Features:



\- Published game page

\- Unique public slug

\- Game title

\- Description

\- Thumbnail

\- Playable embedded game

\- Unpublish option

\- Version selection



Public access must apply only to an explicitly published game version.



Do not expose the private editable project, scripts, authentication details, or unpublished assets.



Run published games in an appropriately isolated browsing context.



Do not make public sharing a dependency for the core game editor.



\---



\# 45. SECURITY REQUIREMENTS



Implement secure software engineering practices throughout the system.



Required:



\- bcrypt password hashing

\- Secure JWT handling

\- Refresh-session revocation

\- Authorization middleware

\- Project ownership checks

\- Parameterized SQL

\- Input validation

\- File upload validation

\- MIME type validation

\- File size restrictions

\- Rate limiting

\- Secure CORS configuration

\- Helmet middleware

\- Appropriate Content Security Policy

\- CSRF protection where cookie-based authentication requires it

\- Safe error handling

\- Environment-based secrets

\- Request size limits

\- Secure script isolation

\- Archive import validation



Prevent:



\- SQL injection

\- Cross-site scripting

\- Broken access control

\- Insecure direct object references

\- Unauthorized asset access

\- Path traversal

\- Unrestricted code execution

\- Archive decompression abuse

\- Cross-user project access



Do not consider a random UUID to be an authorization mechanism.



All project-related endpoints must verify ownership or explicit access permissions.



Use least-privilege database credentials for application access.



Never commit actual secrets to the repository.



\---



\# 46. PERFORMANCE REQUIREMENTS



The application must remain responsive during typical game development workflows.



Target a smooth editing experience for moderate 2D scenes.



Optimize:



\- React rendering

\- Zustand subscriptions

\- Asset loading

\- Scene rendering

\- Thumbnail generation

\- Tilemap rendering

\- Game object selection

\- Database queries

\- Autosave

\- Export generation



Use:



\- React memoization where useful

\- Lazy loading

\- Code splitting

\- Debounced API calls

\- Batched updates

\- Efficient scene serialization

\- Pagination for large project lists

\- Virtualized lists when needed

\- Texture reuse

\- Proper runtime cleanup



Avoid:



\- Recreating the Phaser instance on every React update

\- Loading every project asset's binary data simultaneously

\- Saving every frame to PostgreSQL

\- Rendering thousands of unnecessary DOM elements

\- Unbounded event listeners

\- Unbounded history stacks

\- Repeated timers after preview restarts

\- Keeping destroyed game instances in memory



Measure performance rather than inventing benchmark results.



A reasonable initial performance goal is smooth editing of scenes containing approximately 100–200 ordinary game objects on a typical development computer, subject to asset size and hardware.



Record actual test results.



\---



\# 47. ACCESSIBILITY AND USABILITY



Implement:



\- Keyboard-accessible menus

\- Accessible modal dialogs

\- Focus management

\- Visible focus states

\- Accessible form labels

\- Screen-reader labels for icon-only buttons

\- Sufficient text contrast

\- Reduced-motion preferences

\- Non-color-only error indicators



Provide helpful onboarding.



The first time a user opens the editor, offer an optional guided introduction covering:



1\. Scene hierarchy.

2\. Viewport.

3\. Inspector.

4\. Asset browser.

5\. Visual events.

6\. Play button.

7\. Export button.



Allow the user to skip or restart the tutorial.



Store onboarding preferences in PostgreSQL.



\---



\# 48. TESTING REQUIREMENTS



Implement automated tests and manual end-to-end verification.



Use suitable tools such as:



\- Vitest

\- React Testing Library

\- Supertest

\- Playwright



Use an isolated PostgreSQL test database.



Do not use SQLite as a substitute for PostgreSQL tests.



\## Authentication tests



\- Registration succeeds with valid credentials.

\- Duplicate email is rejected.

\- Invalid credentials are rejected.

\- Protected routes require authentication.

\- Users cannot access another user's projects.



\## Database tests



\- Project creation persists.

\- Scene creation persists.

\- Object creation persists.

\- Project updates are transactional.

\- Deletion rules work.

\- Invalid references are rejected.

\- Stale revisions are handled.

\- Asset uploads and downloads work.



\## Editor tests



\- Object creation.

\- Object selection.

\- Moving objects.

\- Rotation.

\- Scaling.

\- Inspector updates.

\- Hierarchy synchronization.

\- Undo and redo.

\- Scene switching.

\- Asset drag-and-drop.

\- Autosave.



\## Runtime tests



\- Startup scene loads.

\- Player movement works.

\- Gravity works.

\- Ground collision works.

\- Jumping works.

\- Coin collection works.

\- Score changes correctly.

\- The correct collided object is destroyed.

\- Scene transitions work.

\- Audio initializes.

\- Animation playback works.

\- Preview stop restores the editor.

\- Repeated play/stop cycles do not duplicate listeners.



\## Export tests



\- ZIP file is generated.

\- Required files exist.

\- All required assets are included.

\- Exported game runs independently.

\- No backend authentication is required.

\- Exported gameplay matches the editor preview.

\- No secrets are embedded.



\## Security tests



\- Unauthorized access is rejected.

\- Invalid uploads are rejected.

\- Malformed project archives are rejected.

\- SQL injection attempts do not bypass queries.

\- Script isolation prevents access to privileged application state.



Do not mark tests as passing without executing them.



Report actual results.



\---



\# 49. MANDATORY END-TO-END ACCEPTANCE SCENARIO



The project is not considered complete until the following workflow works.



A new user must be able to:



1\. Register an account.

2\. Log in.

3\. Create an empty platformer project.

4\. Create a gameplay scene.

5\. Upload a player sprite.

6\. Upload or create ground assets.

7\. Drag the player into the viewport.

8\. Create ground objects.

9\. Move and resize objects.

10\. Configure player physics.

11\. Configure ground collision.

12\. Create keyboard movement events.

13\. Create a jump event.

14\. Create a coin object.

15\. Duplicate the coin several times.

16\. Add overlap or collision events.

17\. Create a score variable.

18\. Display score using a text object.

19\. Add an enemy.

20\. Configure a basic enemy collision consequence.

21\. Create a victory or game-over scene.

22\. Configure scene transition events.

23\. Preview the game.

24\. Move and jump successfully.

25\. Collect individual coins.

26\. Observe the correct score.

27\. Stop the preview.

28\. Confirm the original editor state is preserved.

29\. Save the project.

30\. Refresh the browser.

31\. Reopen the project.

32\. Confirm that scenes, objects, events, and assets were restored from PostgreSQL.

33\. Export the game as a ZIP.

34\. Extract the game.

35\. Serve it from a static server.

36\. Play the game independently of GameForge.



This is the most important acceptance test.



Every major part of the application must contribute to this workflow.



\---



\# 50. IMPLEMENTATION ROADMAP



Do not implement everything randomly.



Follow this sequence.



\## Phase 0 — Planning and environment



\- Repository inspection

\- Architecture

\- Dependency verification

\- Environment setup

\- Database design

\- API design

\- Documentation

\- Root development scripts



Deliverable: Running frontend, backend, and PostgreSQL connection.



\## Phase 1 — Backend foundation



\- PostgreSQL migrations

\- User authentication

\- Authorization

\- Project CRUD

\- Scene CRUD

\- Game object persistence

\- Asset upload and retrieval

\- Error handling



Deliverable: Secure functional backend with automated tests.



\## Phase 2 — Frontend foundation



\- Design system

\- Landing page

\- Authentication pages

\- Dashboard

\- Project creation wizard

\- Editor shell

\- Resizable panels

\- Settings



Deliverable: User can register, log in, create a project, and enter the editor.



\## Phase 3 — Core scene editor



\- Scene hierarchy

\- Scene viewport

\- Game object creation

\- Sprite rendering

\- Selection

\- Transform tools

\- Object inspector

\- Asset drag-and-drop

\- Undo/redo

\- Autosave



Deliverable: Users can visually construct and persist complete static scenes.



\## Phase 4 — Runtime and physics



\- Runtime project loader

\- Phaser integration

\- Physics configuration

\- Colliders

\- Input

\- Preview controls

\- Runtime cleanup

\- Scene transitions



Deliverable: Users can preview physically simulated scenes.



\## Phase 5 — Visual programming



\- Event data model

\- Event editor interface

\- Event interpreter

\- Triggers

\- Conditions

\- Actions

\- Variables

\- Timers

\- Text updates



Deliverable: Users can create playable games without writing code.



\## Phase 6 — Export and core acceptance



\- Standalone runtime packaging

\- Asset bundling

\- HTML5 export

\- Project import/export

\- Complete platformer template

\- End-to-end acceptance test



Deliverable: A functional end-to-end game development engine.



This phase must be completed before spending significant effort on optional features.



\## Phase 7 — Advanced creative tools



\- Animation editor

\- Audio management improvements

\- Camera effects

\- Tilemap editor

\- Prefabs

\- HUD editor

\- Particles



Deliverable: Expanded game creation capabilities.



\## Phase 8 — Advanced scripting



\- Monaco integration

\- Documented scripting API

\- Isolated runtime execution

\- Script errors and debugging

\- Security testing



Deliverable: Secure JavaScript-based custom gameplay scripting.



\## Phase 9 — Additional features



Only after previous phases are stable:



\- Pixel art editor

\- Project version history

\- Additional templates

\- Public game sharing

\- Additional editor customization



\## Phase 10 — Final quality assurance



\- End-to-end testing

\- Performance testing

\- Security testing

\- Accessibility review

\- Database verification

\- UI polish

\- Documentation

\- Installation guide

\- University demonstration preparation



\---



\# 51. DEVELOPMENT AND INSTALLATION EXPERIENCE



The project must be easy to run on a Windows development computer.



Provide instructions for:



\- Installing Node.js

\- Installing PostgreSQL

\- Creating the database

\- Configuring environment variables

\- Running database migrations

\- Installing dependencies

\- Starting the frontend

\- Starting the backend

\- Running tests

\- Creating demo projects

\- Building production assets



Create root scripts where practical:



```

npm run setup

npm run dev

npm run build

npm run test

npm run db:migrate

npm run db:seed

```



Use cross-platform commands compatible with Windows.



Do not make Docker mandatory.



An optional Docker Compose setup for PostgreSQL is acceptable if it does not introduce additional required databases.



Provide a complete `.env.example` containing placeholders, not actual production secrets.



Example environment variables:



```

NODE\_ENV=development

PORT=5000

DATABASE\_URL=postgresql://username:password@localhost:5432/gameforge

JWT\_ACCESS\_SECRET=replace\_with\_secure\_secret

JWT\_REFRESH\_SECRET=replace\_with\_secure\_secret

CLIENT\_ORIGIN=http://localhost:5173

MAX\_ASSET\_SIZE\_MB=10

```



Validate required environment variables on startup.



Display understandable startup errors if PostgreSQL is unavailable.



\---



\# 52. DEPLOYMENT ARCHITECTURE



Prepare the application for eventual deployment.



Frontend:



\- Static Vite build hosted on an appropriate static hosting service.



Backend:



\- Node.js-compatible application hosting.



Database:



\- PostgreSQL hosted locally during development or on a managed PostgreSQL service during deployment.



Use configurable environment variables.



Do not hardcode localhost URLs throughout the application.



Configure production CORS, cookie security, HTTPS assumptions, and database connection settings appropriately.



Do not assume a hosting service's free tier or capabilities without verification.



Exported HTML5 games must be deployable separately as static websites.



\---



\# 53. DOCUMENTATION REQUIREMENTS



Create professional technical documentation.



Include:



\- Project overview

\- Problem statement

\- Objectives

\- Features

\- Scope

\- Technology stack

\- System architecture

\- Clean Architecture explanation

\- Database schema

\- Entity relationships

\- API documentation

\- Authentication flow

\- Scene serialization format

\- Game object component structure

\- Runtime architecture

\- Event execution system

\- Autosave mechanism

\- Export architecture

\- Security model

\- Installation instructions

\- Testing instructions

\- Known limitations

\- Future improvements



Create Mermaid diagrams where appropriate:



\- System architecture

\- ER diagram

\- Authentication sequence

\- Project saving sequence

\- Game preview sequence

\- Export workflow

\- Event execution flow



Documentation must match actual implementation.



Do not document unimplemented features as completed.



\---



\# 54. UNIVERSITY PROJECT DEMONSTRATION



Prepare a demonstration workflow that proves GameForge is an actual Web Engineering project with meaningful frontend and backend integration.



During the demonstration, a user should be able to:



\- Register and authenticate.

\- Create a project.

\- Upload an asset.

\- Construct a scene visually.

\- Configure physics.

\- Create visual event rules.

\- Play the game.

\- Collect coins.

\- Trigger scene transitions.

\- Save the project.

\- Inspect stored PostgreSQL records.

\- Refresh and restore the project.

\- Export a game.

\- Run the exported game independently.



Prepare a demo account or development seed script.



Do not include hardcoded production credentials.



Include a completed editable platformer project that demonstrates the major features.



Create a short demonstration guide explaining what each feature proves technically.



The application should demonstrate:



\- ES6+ JavaScript

\- React component architecture

\- Node.js backend development

\- REST APIs

\- PostgreSQL relational modeling

\- JSONB data modeling

\- Authentication

\- Authorization

\- File handling

\- Asynchronous programming

\- State management

\- Event-driven architecture

\- Object-oriented and component-based design

\- Clean Architecture

\- Database transactions

\- Security

\- Testing

\- Software engineering best practices



\---



\# 55. STRICT QUALITY RULES



Follow these rules throughout implementation.



1\. Do not generate a static mockup and call it a game engine.

2\. Do not add nonfunctional buttons.

3\. Do not use fake save operations.

4\. Do not use fake authentication.

5\. Do not use fake game physics.

6\. Do not use hardcoded demonstration data in normal project workflows.

7\. Do not introduce TypeScript.

8\. Do not introduce MongoDB.

9\. Do not introduce IndexedDB.

10\. Do not introduce SQLite.

11\. Do not persist project data in LocalStorage.

12\. Do not expose database credentials.

13\. Do not execute untrusted scripts inside the main application context.

14\. Do not mix editor state with runtime simulation state.

15\. Do not allow one user's projects to leak into another user's account.

16\. Do not ignore console errors.

17\. Do not disable validation merely to make tests pass.

18\. Do not introduce unnecessary dependencies.

19\. Do not use huge monolithic files when modular architecture is appropriate.

20\. Do not claim completion without testing.

21\. Do not prioritize visual polish over core functionality.

22\. Do not introduce optional features that destabilize completed features.

23\. Do not remove existing working functionality to implement new functionality.

24\. Do not disguise unfinished functionality using placeholder notifications.

25\. Do not fabricate performance measurements or testing results.



Every important feature must have a real implementation, a documented data flow, and a verifiable behavior.



\---



\# 56. DEFINITION OF DONE



GameForge's core product is considered complete only when:



\- The frontend builds successfully.

\- The backend starts successfully.

\- PostgreSQL migrations run successfully.

\- Registration and login work.

\- Authorization prevents cross-user access.

\- Users can create and manage projects.

\- Users can create and manage scenes.

\- Scene hierarchy works.

\- The viewport supports actual editing.

\- Transform tools work.

\- Asset uploads work.

\- Inspector properties work.

\- Undo and redo work.

\- Autosave persists changes to PostgreSQL.

\- Projects restore correctly after browser refresh.

\- Phaser runtime works.

\- Game physics works.

\- Visual events execute correctly.

\- Game variables work.

\- Multiple scenes work.

\- Game preview works.

\- Preview cleanup works.

\- A complete platformer can be created.

\- Standalone game exporting works.

\- Exported games work independently.

\- Core automated tests pass.

\- Important errors are handled.

\- Documentation is complete.

\- The repository contains no forbidden database implementations or TypeScript application code.



Advanced features must be tracked separately as completed, in progress, or not implemented.



\---



\# 57. FINAL EXECUTION INSTRUCTION



You are now responsible for building GameForge as a serious, modular, professional software product.



Begin by inspecting the repository and establishing the project architecture.



Do not respond with only a conceptual explanation or a collection of isolated code snippets.



Create the actual project files.



Install appropriate dependencies where the environment permits.



Implement the PostgreSQL database schema and migrations.



Implement backend functionality.



Implement the frontend.



Develop the editor.



Develop the runtime.



Develop the visual programming system.



Develop the export system.



Test each major module.



Fix discovered bugs.



Maintain implementation documentation.



Make reasonable technical decisions independently when they do not violate the mandatory requirements.



When encountering a genuine blocker, explain the exact blocker, preserve completed work, and continue with independent tasks where possible.



Do not stop after creating the landing page or editor shell.



Do not stop after creating authentication.



Do not stop after displaying a static Phaser canvas.



Continue until the core acceptance scenario is successfully completed or the environment imposes a genuine limitation.



The ultimate objective is to deliver a platform in which a person can enter the website with nothing more than an idea and leave with a complete, independently playable 2D game.



Build GameForge like it is intended to become a real competitor in the browser-based game development market.



Prioritize correctness, functionality, maintainability, security, performance, and exceptional user experience.



\*\*Begin implementation now.\*\*

