// Writes story-retry.json and story-stars.json: two short films of the story's edges (owner, 10 Dec).
//   retry: he lets the first job's minder batter him; the death card's first button is the job again, and its card comes back.
//   stars: he hits somebody who never started on him, in front of people; the job line grows wanted stars.
const fs = require("fs"), path = require("path");
const state = "const j=sc.jobs;const vis=(id)=>{const e=document.getElementById(id);return e&&!e.hidden&&getComputedStyle(e).display!=='none'};return 'job='+(j?j.id:'none')+' plan=['+(vis('plan')?document.getElementById('plan').textContent:'')+'] card=['+(vis('jobCard')?document.getElementById('jobCard').textContent:'')+'] dead=['+(vis('dead')?document.getElementById('deadWord').textContent+': '+[...document.querySelectorAll('#deadWays button')].map(b=>b.textContent).join(' / '):'')+'] heat='+(sc.s.stadium.flags.heatMode||0)+' stars=['+(vis('jobStars')?document.getElementById('jobStars').textContent:'')+'] strip='+vis('custody')+' hint=['+(vis('hint')?document.getElementById('hint').textContent:'')+']'+' retries='+sc.jobsView.retries+' ending='+(sc.s.stadium.ending?sc.s.stadium.ending.kind:'none')";
const mk = (name, about, steps) => fs.writeFileSync(path.join(__dirname, `${name}.json`), JSON.stringify({ name, seed: "story-1", query: "story", about, everyMs: 20000, maxShots: 40, steps }, null, 1));
const st = () => ({ do: "eval", ms: 200, js: state }), shot = (n) => ({ do: "shot", name: n }), wait = (s) => ({ do: "wait", s });
mk("story-retry", "The story: battered on the first job, and back to it from the card.", [
  wait(9), st(), shot("01-on-the-job"),
  { do: "follow", max: 14, r: 1.5 },
  // He never raises a hand: the minder goes on till he stops.
  { do: "eval", ms: 200, js: "return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;const e=sc.s.stadium.ending,pc=sc.pc,m=sc.s.actors.job_minder;if(e||n>480){clearInterval(t);r('ending='+(e&&e.kind)+' after '+n*250+'ms')}else if(Math.hypot(pc.x-m.x,pc.y-m.y)>1.6&&!sc.walkTo)sc.walkTo={x:m.x-1,y:m.y,path:[],pathAt:0}},250)})" },
  wait(4), st(), shot("02-battered-card"),
  { do: "click", sel: "#deadWays button.primary" }, wait(2.5), st(), shot("03-back-on-the-job"),
  wait(4), st(), shot("04-the-job-card-again"),
]);
mk("story-stars", "The story: wanted stars by his money when they are looking for him.", [
  wait(9), st(), shot("01-on-the-job"),
  { do: "eval", ms: 200, js: "const s=sc.s,pc=sc.pc;const cop=Object.values(s.actors).filter(a=>a.npc&&/police|steward/.test(a.npc.job)&&!a.dead&&!a.hiddenIn).sort((a,b)=>Math.hypot(a.x-pc.x,a.y-pc.y)-Math.hypot(b.x-pc.x,b.y-pc.y))[0];pc.x=cop.x-0.9;pc.y=cop.y;window.__cop=cop.id;return 'beside '+cop.name+' ('+cop.npc.job+')'" },
  wait(0.5),
  { do: "eval", ms: 200, js: "return new Promise(r=>{let k=0;const t=setInterval(()=>{k++;const c=sc.s.actors[window.__cop];sc.pc.x=c.x-0.9;sc.pc.y=c.y;window.__dispatch?window.__dispatch({verb:'strike',actor:sc.pc.id,target:{k:'actor',id:c.id}}):sc.hit&&sc.hit(c);if(k>=3){clearInterval(t);r('struck '+k+' heat='+(sc.s.stadium.flags.heatMode||0))}},500)})" },
  wait(1.5), st(), shot("02-wanted"), wait(2), st(), shot("03-wanted-2"), wait(3), st(), shot("04-wanted-3"), wait(7), st(), shot("05-the-card"),
]);
console.log("written");
