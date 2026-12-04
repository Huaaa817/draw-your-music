'use strict';
const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');
const debug = document.querySelector('#debug');
const finish = document.querySelector('#finish');
const strokes = [];
let active = null, finished = false;
function width(p) { return 1.5 + 12 * p; }
function render() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = ctx.fillStyle = '#253c50';
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const stroke of strokes) {
    const first = stroke[0];
    ctx.beginPath(); ctx.arc(first.x*w, first.y*h, width(first.pressure)/2, 0, Math.PI*2); ctx.fill();
    for (let i=1; i<stroke.length; i++) {
      const a=stroke[i-1], b=stroke[i];
      ctx.lineWidth=width((a.pressure+b.pressure)/2);
      ctx.beginPath(); ctx.moveTo(a.x*w,a.y*h); ctx.lineTo(b.x*w,b.y*h); ctx.stroke();
    }
  }
}
function resize() {
  const dpr=window.devicePixelRatio||1;
  canvas.width=Math.round(canvas.clientWidth*dpr); canvas.height=Math.round(canvas.clientHeight*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0); render();
}
function point(e, previous) {
  const r=canvas.getBoundingClientRect();
  const x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));
  const y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));
  const dt=previous?(e.timeStamp-previous.time)/1000:0;
  return {x,y,pressure:e.pressure,time:e.timeStamp,speed:dt>0?Math.hypot((x-previous.x)*r.width,(y-previous.y)*r.height)/dt:0,type:e.pointerType};
}
let socket;
function connect() {
  socket = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
  socket.onclose = () => setTimeout(connect, 1000);
}
connect();
function send(phase,p={x:0,y:0,pressure:0,speed:0}) {
  if(socket && socket.readyState === WebSocket.OPEN)
    socket.send(JSON.stringify({phase,x:p.x,y:p.y,pressure:p.pressure,speed:p.speed}));
}
function report(phase,p) {
  debug.textContent=`${phase} | ${p.type} | x ${p.x.toFixed(3)} | y ${p.y.toFixed(3)} | pressure ${p.pressure.toFixed(3)} | speed ${p.speed.toFixed(1)} px/s`;
  send(phase === 'pointerup' ? 'up' : phase === 'pointercancel' || phase === 'lostpointercapture' ? 'cancel' : phase,p);
}
canvas.addEventListener('pointerdown',e=>{
  if(finished || active || e.button!==0) return;
  e.preventDefault(); canvas.setPointerCapture(e.pointerId);
  const p=point(e); const stroke=[p]; strokes.push(stroke);
  active={id:e.pointerId,stroke}; report('down',p); render();
});
canvas.addEventListener('pointermove',e=>{
  if(!active || active.id!==e.pointerId) return;
  const p=point(e,active.stroke.at(-1)); active.stroke.push(p); report('move',p); render();
});
function stop(e){
  if(!active || active.id!==e.pointerId) return;
  const p=point(e,active.stroke.at(-1)); active=null; report(e.type,p);
}
for(const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,stop);
finish.addEventListener('click',()=>{active=null;finished=!finished;send(finished?'finish':'resume');finish.textContent=finished?'Resume':'Finish';debug.textContent=finished?'Finished — artwork preserved.':'Ready';});
document.querySelector('#clear').addEventListener('click',()=>{active=null;send('clear');strokes.length=0;render();debug.textContent='Canvas cleared.';});
window.addEventListener('pagehide',()=>send('cancel'));
new ResizeObserver(resize).observe(canvas); resize();
