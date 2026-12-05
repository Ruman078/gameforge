export const templates = [
  {key:'platformer',title:'Mosslight Hollow',genre:'Platformer',image:'/art/cover-platformer.png',webp:'/art/cover-platformer.webp',background:'/art/hollow.png',backgroundWebp:'/art/hollow.webp',description:'Leap through a twilight forest and collect its hidden coins.',color:'#b395ff'},
  {key:'arcade',title:'Orbit Breaker',genre:'Arcade',image:'/art/cover-arcade.png',webp:'/art/cover-arcade.webp',background:'/art/orbit-sky.png',backgroundWebp:'/art/orbit-sky.webp',description:'Take the controls in a star-filled arcade arena.',color:'#77cced'},
  {key:'runner',title:'Ember Run',genre:'Endless runner',image:'/art/cover-runner.png',webp:'/art/cover-runner.webp',background:'/art/ember-sky.png',backgroundWebp:'/art/ember-sky.webp',description:'Race across sun-baked terrain in a desert runner.',color:'#eba57f'},
  {key:'top-down',title:'Lantern Vale',genre:'Top-down adventure',image:'/art/cover-top-down.png',webp:'/art/cover-top-down.webp',background:'/art/vale.png',backgroundWebp:'/art/vale.webp',description:'Gather lanterns and light a path through the valley.',color:'#85d6ba'}
];
export function templateFor(doc) {return templates.find(t=>t.key===doc.template || t.key===doc.gameType || t.genre.toLowerCase()===doc.gameType?.toLowerCase());}
