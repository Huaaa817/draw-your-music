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
// Cache completed strokes. Only the current stroke is updated during drawing.
const makeLayer = () => {
  const c = document.createElement('canvas');
  return { canvas:c, ctx:c.getContext('2d') };
};
const completed = makeLayer(), ink = makeLayer(), glitter = makeLayer(), wash = makeLayer();
const pigments = [[1.18,'#e9f5fa'],[1,'#cce9f6'],[.78,'#a9d8ed'],[.52,'#8fc5e5']];
const masks = pigments.map(makeLayer);
const layers = [completed,ink,glitter,wash,...masks];
let w=0,h=0,paintedStroke=null,paintedCount=0,distance=0,nextSpark=18,frame=0;
function clearLayer(layer) { layer.ctx.clearRect(0,0,w,h); }
function composite(target,layer) { target.drawImage(layer.canvas,0,0,w,h); }
function dot(c,x,y,r,color) {
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function beginStroke(stroke) {
  for(const layer of [ink,glitter,wash,...masks]) clearLayer(layer);
  paintedStroke=stroke; paintedCount=0;distance=0;nextSpark=18;
}
function drawSparkle(c,x,y,r) {
  c.fillStyle='#e9f6ff';c.strokeStyle='#7d9eea';c.lineWidth=.6;
  c.beginPath();c.moveTo(x,y-r);
  c.quadraticCurveTo(x+r*.23,y-r*.23,x+r,y);
  c.quadraticCurveTo(x+r*.23,y+r*.23,x,y+r);
  c.quadraticCurveTo(x-r*.23,y+r*.23,x-r,y);
  c.quadraticCurveTo(x-r*.23,y-r*.23,x,y-r);
  c.closePath();c.fill();c.stroke();
}
function extendStroke(stroke) {
  if(paintedStroke!==stroke) beginStroke(stroke);
  if(!stroke.length) return;
  const watercolor=stroke.brush==='watercolor';
  if(paintedCount===0) {
    const p=stroke[0];
    if(watercolor) pigments.forEach(([s,color],i)=>dot(masks[i].ctx,p.x*w,p.y*h,(24+54*p.pressure)*s/2,color));
    else dot(ink.ctx,p.x*w,p.y*h,width(p.pressure)/2,inkColor(0));
    paintedCount=1;
  }
  for(let i=paintedCount;i<stroke.length;i++) {
    const a=stroke[i-1],b=stroke[i],ax=a.x*w,ay=a.y*h,bx=b.x*w,by=b.y*h;
    if(watercolor) {
      pigments.forEach(([s,color],k)=>{
        const c=masks[k].ctx;c.strokeStyle=color;c.lineWidth=(24+54*(a.pressure+b.pressure)/2)*s;
        c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();
      });
    } else {
      const len=Math.hypot(bx-ax,by-ay);if(!len)continue;
      const c=ink.ctx,lineW=width((a.pressure+b.pressure)/2);
      const g=c.createLinearGradient(ax,ay,bx,by);
      g.addColorStop(0,inkColor(distance));g.addColorStop(1,inkColor(distance+len));
      c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);
      c.strokeStyle='rgba(104,151,249,0.13)';c.lineWidth=lineW+5;c.stroke();
      c.strokeStyle=g;c.lineWidth=lineW;c.stroke();
      c.strokeStyle='rgba(225,243,255,0.40)';c.lineWidth=Math.max(.65,lineW*.24);c.stroke();
      while(nextSpark<=distance+len){
        const t=(nextSpark-distance)/len,k=Math.round(nextSpark/18),offset=Math.sin(k*2.399)*lineW*.42;
        drawSparkle(glitter.ctx,ax+(bx-ax)*t-(by-ay)/len*offset,ay+(by-ay)*t+(bx-ax)/len*offset,Math.max(1.2,lineW*(k%3===0?.35:.20)));
        nextSpark+=18;
      }
      distance+=len;
    }
  }
  paintedCount=stroke.length;
}
function paintCurrent(target,stroke) {
  extendStroke(stroke);
  if(stroke.brush==='watercolor'){
    clearLayer(wash);for(const m of masks)composite(wash.ctx,m);
    target.save();target.globalAlpha=.48;composite(target,wash);target.restore();
  }else{composite(target,ink);composite(target,glitter);}
}
function commitStroke(stroke){
  if(!stroke||!w||!h)return;
  paintCurrent(completed.ctx,stroke);paintedStroke=null;
}
function render(){
  if(!w||!h)return;
  ctx.clearRect(0,0,w,h);composite(ctx,completed);
  if(active)paintCurrent(ctx,active.stroke);
}
function scheduleRender(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;render();});
}
function resize(){
  const nw=canvas.clientWidth,nh=canvas.clientHeight,dpr=window.devicePixelRatio||1;
  if(!nw||!nh)return;
  // Cap backing resolution to limit memory and full-surface compositing on iPad.
  const scale=Math.min(dpr,1.5);
  const pw=Math.round(nw*scale),ph=Math.round(nh*scale);
  if(w===nw&&h===nh&&canvas.width===pw&&canvas.height===ph)return;
  w=nw;h=nh;canvas.width=pw;canvas.height=ph;
  ctx.setTransform(pw/w,0,0,ph/h,0,0);
  for(const layer of layers){
    layer.canvas.width=pw;layer.canvas.height=ph;
    layer.ctx.setTransform(pw/w,0,0,ph/h,0,0);
    layer.ctx.lineCap=layer.ctx.lineJoin='round';
  }
  paintedStroke=null;
  for(const stroke of strokes)if(stroke!==active?.stroke)commitStroke(stroke);
  scheduleRender();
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
  active={id:e.pointerId,stroke}; report('down',p); scheduleRender();
});
canvas.addEventListener('pointermove',e=>{
  if(!active || active.id!==e.pointerId) return;
  const p=point(e,active.stroke.at(-1)); active.stroke.push(p); report('move',p); scheduleRender();
});
function stop(e){
  if(!active || active.id!==e.pointerId) return;
  const p=point(e,active.stroke.at(-1)); const stroke=active.stroke,tool=stroke.brush; active=null; report(e.type,p,tool); commitStroke(stroke); scheduleRender();
}
for(const name of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(name,stop);
finish.addEventListener('click',()=>{if(active)commitStroke(active.stroke);active=null;scheduleRender();finished=!finished;send(finished?'finish':'resume');finish.textContent=finished?'Resume':'Finish';debug.textContent=finished?'Finished — artwork preserved.':'Ready';});
document.querySelector('#clear').addEventListener('click',()=>{active=null;send('clear');strokes.length=0;paintedStroke=null;clearLayer(completed);scheduleRender();debug.textContent='Canvas cleared.';});
window.addEventListener('pagehide',()=>send('cancel'));
new ResizeObserver(resize).observe(canvas); resize();
