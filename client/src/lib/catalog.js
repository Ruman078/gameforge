export const templates = [
  {key:'platformer',title:'Mosslight Hollow',genre:'Platformer',image:'/art/cover-platformer.png',background:'/art/hollow.png',description:'Leap through a twilight forest and collect its hidden coins.',color:'#b395ff'},
  {key:'arcade',title:'Orbit Breaker',genre:'Arcade',image:'/art/cover-arcade.png',background:'/art/orbit-sky.png',description:'Take the controls in a star-filled arcade arena.',color:'#77cced'},
  {key:'runner',title:'Ember Run',genre:'Endless runner',image:'/art/cover-runner.png',background:'/art/ember-sky.png',description:'Race across sun-baked terrain in a desert runner.',color:'#eba57f'},
  {key:'top-down',title:'Lantern Vale',genre:'Top-down adventure',image:'/art/cover-top-down.png',background:'/art/vale.png',description:'Gather lanterns and light a path through the valley.',color:'#85d6ba'}
];
export function templateFor(doc) {return templates.find(t=>t.key===doc.template || t.key===doc.gameType || t.genre.toLowerCase()===doc.gameType?.toLowerCase());}
