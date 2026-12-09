'use strict';
const canvas = document.querySelector('#canvas');
const ctx = canvas.getContext('2d');
const debug = document.querySelector('#debug');
const finish = document.querySelector('#finish');
const strokes = [];
let active = null, finished = false, brush = 'galaxy';
const brushSelect = document.querySelector('#brush');
brushSelect.addEventListener('change', () => { brush = brushSelect.value; });
function width(p) { return 1.5 + 12 * p; }
// Galaxy ink: deterministic colors and sparkles, so old strokes never flicker.
const galaxy = ['#2448a8', '#3579dc', '#669df5', '#a29af5', '#4879dc'];
function inkColor(distance) {
  const t = (distance / 95) % galaxy.length;
  const i = Math.floor(t), f = t - i;
  const a = parseInt(galaxy[i].slice(1), 16);
  const b = parseInt(galaxy[(i+1)%galaxy.length].slice(1), 16);
  const rgb = [16,8,0].map(k => Math.round(((a>>k)&255)*(1-f)+((b>>k)&255)*f));
  return 'rgb('+rgb.join(',')+')';
}
function sparkle(x,y,r) {
  ctx.fillStyle = '#e9f6ff';
  ctx.strokeStyle = '#7d9eea';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(x,y-r);
  ctx.quadraticCurveTo(x+r*.23,y-r*.23,x+r,y);
  ctx.quadraticCurveTo(x+r*.23,y+r*.23,x,y+r);
  ctx.quadraticCurveTo(x-r*.23,y+r*.23,x-r,y);
  ctx.quadraticCurveTo(x-r*.23,y-r*.23,x,y-r);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
// Watercolor is painted as soft, translucent pigment washes on an isolated
// layer, then composited once per stroke to avoid dark event-density bands.
const washCanvas = document.createElement('canvas');
const washCtx = washCanvas.getContext('2d');
function renderWash(stroke,w,h) {
  const dpr=canvas.width/w;
  if(washCanvas.width!==canvas.width || washCanvas.height!==canvas.height) {
    washCanvas.width=canvas.width; washCanvas.height=canvas.height;
  }
  washCtx.setTransform(dpr,0,0,dpr,0,0);
  washCtx.clearRect(0,0,w,h);
  washCtx.globalCompositeOperation='source-over';
  washCtx.lineCap=washCtx.lineJoin='round';
  // Several feathered, opaque masks make each wash evenly translucent.
  for(const [scale,color] of [[1.18,'#e9f5fa'],[1,'#cce9f6'],[.78,'#a9d8ed'],[.52,'#8fc5e5']]) {
    washCtx.strokeStyle=washCtx.fillStyle=color;
    const p=stroke[0];
    washCtx.beginPath(); washCtx.arc(p.x*w,p.y*h,(24+54*p.pressure)*scale/2,0,Math.PI*2); washCtx.fill();
    for(let i=1;i<stroke.length;i++) {
      const a=stroke[i-1],b=stroke[i];
      washCtx.lineWidth=(24+54*(a.pressure+b.pressure)/2)*scale;
      washCtx.beginPath(); washCtx.moveTo(a.x*w,a.y*h); washCtx.lineTo(b.x*w,b.y*h); washCtx.stroke();
    }
  }
  ctx.save(); ctx.globalAlpha=.48;
  ctx.drawImage(washCanvas,0,0,w,h); ctx.restore();
}
function render() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const stroke of strokes) {
    if (!stroke.length) continue;
    if (stroke.brush === 'watercolor') { renderWash(stroke,w,h); continue; }
    const first = stroke[0];
    const fx=first.x*w, fy=first.y*h;
    const points=[];
    let distance=0, nextSpark=18;
    ctx.fillStyle=inkColor(0);
    ctx.beginPath(); ctx.arc(fx,fy,width(first.pressure)/2,0,Math.PI*2); ctx.fill();
    for (let i=1; i<stroke.length; i++) {
      const a=stroke[i-1], b=stroke[i];
      const ax=a.x*w, ay=a.y*h, bx=b.x*w, by=b.y*h;
      const len=Math.hypot(bx-ax,by-ay);
      if (!len) continue;
      const lineW=width((a.pressure+b.pressure)/2);
      const gradient=ctx.createLinearGradient(ax,ay,bx,by);
      gradient.addColorStop(0,inkColor(distance));
      gradient.addColorStop(1,inkColor(distance+len));
      ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(bx,by);
      // A lightweight halo, rather than an expensive blur on every segment.
      ctx.strokeStyle='rgba(104,151,249,0.13)';
      ctx.lineWidth=lineW+5; ctx.stroke();
      ctx.strokeStyle=gradient; ctx.lineWidth=lineW; ctx.stroke();
      ctx.strokeStyle='rgba(225,243,255,0.40)';
      ctx.lineWidth=Math.max(0.65,lineW*0.24); ctx.stroke();
      while (nextSpark<=distance+len) {
        const t=(nextSpark-distance)/len;
        const k=Math.round(nextSpark/18);
        const offset=Math.sin(k*2.399)*lineW*.42;
        points.push([ax+(bx-ax)*t-(by-ay)/len*offset,
                     ay+(by-ay)*t+(bx-ax)/len*offset,
                     Math.max(1.2,lineW*(k%3===0?.35:.20))]);
        nextSpark+=18;
      }
      distance+=len;
    }
    // Draw glitter on top of the ink; placement depends on distance, not randomness.
    for (const p of points) sparkle(...p);
  }
  ctx.restore();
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
function send(phase,p={x:0,y:0,pressure:0,speed:0},tool=active?.stroke.brush || brush) {
  if(socket && socket.readyState === WebSocket.OPEN)
    socket.send(JSON.stringify({phase,brush:tool,x:p.x,y:p.y,pressure:p.pressure,speed:p.speed}));
}
function report(phase,p,tool=active?.stroke.brush || brush) {
  debug.textContent=`${tool} | ${phase} | ${p.type} | x ${p.x.toFixed(3)} | y ${p.y.toFixed(3)} | pressure ${p.pressure.toFixed(3)} | speed ${p.speed.toFixed(1)} px/s`;
  send(phase === 'pointerup' ? 'up' : phase === 'pointercancel' || phase === 'lostpointercapture' ? 'cancel' : phase,p,tool);
}
canvas.addEventListener('pointerdown',e=>{
  if(finished || active || e.button!==0) return;
  e.preventDefault(); canvas.setPointerCapture(e.pointerId);
  const p=point(e); const stroke=[p]; stroke.brush=brush; strokes.push(stroke);
  active={id:e.pointerId,stroke}; report('down',p); render();
});
canvas.addEventListener('pointermove',e=>{
  if(!active || active.id!==e.pointerId) return;
  const p=point(e,active.stroke.at(-1)); active.stroke.push(p); report('move',p); render();
});
function stop(e){
  if(!active || active.id!==e.pointerId) return;
  const p=point(e,active.stroke.at(-1)); const tool=active.stroke.brush; active=null; report(e.type,p,tool);
}
for(const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,stop);
finish.addEventListener('click',()=>{active=null;finished=!finished;send(finished?'finish':'resume');finish.textContent=finished?'Resume':'Finish';debug.textContent=finished?'Finished — artwork preserved.':'Ready';});
document.querySelector('#clear').addEventListener('click',()=>{active=null;send('clear');strokes.length=0;render();debug.textContent='Canvas cleared.';});
window.addEventListener('pagehide',()=>send('cancel'));
new ResizeObserver(resize).observe(canvas); resize();
