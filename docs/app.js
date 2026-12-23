import {Engine} from './engine.js'
import {Camera} from './camera.js'
import {poster} from './art.js'

const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>[e.id,e]))
const {field,game,cursor,feed}=ui
const nav=document.querySelector('nav')
let en=false,live=false,busy=false,stage=0,token=0,held=false,last=-Infinity
let completed=new Set(), hits=new Set(),tries=0,drag=null,feedback=0
const tr=(a,b)=>en?b:a
const set=(key,a,b)=>ui[key].textContent=tr(a,b)
const engine=new Engine(input)
const cam=new Camera(feed,frame,fail)
const positions=[[.18,.63],[.5,.28],[.82,.64]]
function render(){
 set("subtitle","В полной версии AirControl жесты управляют мышью в приложениях Windows. В демо попробуйте пять жестов внутри тренировочного поля.","The full AirControl app controls the mouse across Windows apps. In this demo, try five gestures inside the practice area.")
 document.documentElement.lang=en?'en':'ru'
 set('badge','Интерактивное демо','Interactive demo')
 document.title=tr('AirControl — интерактивное демо управления жестами','AirControl — interactive gesture demo')
 set('lang' ,'EN','RU')
 set('guide','Обучение','Guide')
 set('title','Управляйте жестами','Control with gestures')
 set('practice','Тренировка','Practice')
 set('sens','Чувствительность','Sensitivity')
 set('cal','Калибровка','Calibrate')
 set('gesture','Жест','Gesture')
 set('lat','Обработка','Processing')
 set('info','Видео обрабатывается на устройстве. Камера не записывается.','Video stays on this device. No recordings.')
 ui.cal.disabled=!live
 if(busy)set('start','Отменить запуск','Cancel start')
 else if(live)set('start','Выключить камеру','Stop camera')
 else set('start','Включить камеру  ↗','Start camera  ↗')
 if(!live){
  poster(feed)
  set('mode','● Симуляция','● Simulation')
  set('hand','Без камеры','Camera off')
  set('state','Ожидание','Idle')
  ui.ms.textContent=ui.fps.textContent='—'
 }else set('mode','● Камера','● Live')
 lesson()
}
let advance
function lesson(){
 clearTimeout(advance)
 held=false;drag=null;last=-Infinity;hits.clear();tries=0
 cursor.classList.remove('held')
 const names=tr(['Клик','Двойной','ПКМ','Захват','Скролл'],['Click','Double','Right','Drag','Scroll'])
 nav.replaceChildren(...names.map((n,i)=>{
  const b=document.createElement('button')
  b.textContent=n;b.onclick=()=>{stage=i;lesson()};return b
 }))
 ui.task.textContent=tr(['Зажгите три точки','Двойной клик по центру','Нажмите правой кнопкой','Перенесите шар в кольцо','Дойдите до финиша'],['Light up three targets','Double-click the center','Right-click the target','Move the ball to the ring','Reach the finish line'])[stage]
 ui.hint.textContent=live?tr([
 'Наведите указательный палец на цель. Соедините его с большим и разомкните.',
 'Дважды быстро соедините указательный и большой пальцы.',
 'Вытяните указательный палец. Соедините средний с большим.',
 'Зажмите шар щипком, переместите всю кисть и разожмите пальцы.',
 'Покажите V указательным и средним пальцами. Ведите кисть вверх.'
 ],['Point at a target, pinch index and thumb, then release.','Pinch twice quickly with index and thumb.','Point with index and pinch middle finger to thumb.','Pinch the ball, move your hand, then release.','Raise index and middle fingers in a V. Move your hand up.'])[stage]:
 tr(['Нажмите на каждую цель мышью или пальцем. С камерой используйте щипок.','Дважды нажмите на цель за 0,7 секунды.','Нажмите правой кнопкой или удерживайте пальцем полсекунды.','Зажмите шар мышью или пальцем и перетащите вправо.','Проведите вверх или прокрутите колёсиком.'],['Tap or click each target. With the camera, pinch instead.','Tap twice within 0.7 seconds.','Right-click or hold for half a second.','Hold and drag the ball to the right.','Swipe up or use the mouse wheel.'])[stage]
 game.replaceChildren()
 function add(cls,x,y,text){
  const el=document.createElement('div')
  el.className=cls;el.textContent=text;place(el,x,y);game.append(el)
 }
 if(!stage) positions.forEach(([x,y],i)=>add('orb',x,y,i+1))
 else if(stage<3)add('orb',.5,.5,stage===1?'×2':'R')
 else if(stage===3){add('ring',.77,.5,'+');add('orb ball',.22,.5,'↗')}
 else for(let i=1;i<=12;i++) add('row',0,0,i===12?tr('✓ Финиш','✓ Finish'):'▥   /   '+String(i).padStart(2,'0'))
 game.scrollTop=0
 progress()
}
function place(el,x,y){el.style.left=x*100+'%';el.style.top=y*100+'%'}
function progress(won=false){
 if(won){
  completed.add(stage)
  if(live&&stage<4){
   clearTimeout(advance)
   advance=setTimeout(()=>{stage++;lesson()},1400)
  }
 }
 ui.score.textContent=completed.size+' / 5'
 Array.from(nav.children).forEach((b,i)=>b.className=(i===stage?'active ':'')+(completed.has(i)?'done':''))
 ui.result.textContent=completed.size===5?tr('Все задания пройдены','All tasks complete'):won?tr('Готово!','Complete!')+(stage===0?' · '+Math.round(300/tries)+'% '+tr('попаданий','hits'):''):stage===0?hits.size+' / 3 '+tr('целей','targets'):tr('Шаг ','Step ')+(stage+1)+' / 5'
 if(stage===4)set('next','Сначала ↺','Restart ↺')
 else set('next','Далее →','Next →')
}
function distance(x,y,a,b){return Math.hypot((x-a)*field.clientWidth,(y-b)*field.clientHeight)}
function scroll(delta){
 if(stage!==4)return
 game.scrollTop+=delta
 if(game.scrollTop+game.clientHeight>=game.scrollHeight-2)progress(true)
}
function state(a,b){set('state',a,b);feedback=performance.now()+400}
function input(type,x,y,value){
 if(type==='calibrated'){set('info','Калибровка завершена','Calibration complete');return}
 if(type==='cancel'){
  if(stage===3&&drag)place(game.lastChild,.22,.5)
  held=false;drag=null;cursor.hidden=true;cursor.classList.remove('held');return
 }
 place(cursor,x,y);cursor.hidden=false
 if(type==='scroll'){state('Прокрутка','Scroll');scroll(value);return}
 const center=distance(x,y,.5,.5)<35
 if(type==='right'){
  state('ПКМ','Right click')
  if(stage===2&&center){game.firstChild.classList.add('hit');progress(true)}
  return
 }
 if(type==='down'){
  held=true;cursor.classList.add('held');state('Щипок','Pinch')
  if(stage===3){
   const el=game.lastChild
   if(distance(x,y,parseFloat(el.style.left)/100,.5)<37)drag=el
  }
  return
 }
 if(type==='move'){
  if(drag){place(drag,x,y);state('Захват','Drag')}
  else if(performance.now()>feedback&&!held)set('state','Наведение','Point')
  return
 }
 if(type!=='up'||!held)return
 held=false;cursor.classList.remove('held');state('Клик','Click')
 if(!stage&&hits.size<3){
  tries++
  const i=positions.findIndex(p=>distance(x,y,...p)<32)
  if(i>=0){hits.add(i);game.children[i].classList.add('hit')}
  progress(hits.size===3)
 }else if(stage===1&&center){
  const now=performance.now()
  if(now-last<=700){progress(true);game.firstChild.classList.add('hit');state('Двойной','Double')}
  else set('result','Ещё раз!','Once more!')
  last=now
 }else if(stage===3&&drag){
  const ok=distance(x,y,.77,.5)<45
  place(drag,ok?.77:.22,.5);drag=null;progress(ok)
 }
}
let prevY=0,pressed=0
function pointer(e,type){
 if(live)return
 const r=field.getBoundingClientRect()
 input(type,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
}
field.onpointerdown=e=>{
 if(live||!e.isPrimary)return
 field.setPointerCapture(e.pointerId)
 pressed=performance.now();prevY=e.clientY
 pointer(e,e.button===2?'right':'down')
}
field.onpointermove=e=>{
 if(!e.isPrimary||live)return
 if(held)scroll(prevY-e.clientY)
 prevY=e.clientY;pointer(e,'move')
}
field.onpointerup=e=>{
 if(!e.isPrimary)return
 pointer(e,'up')
 if(stage===2&&performance.now()-pressed>=500)pointer(e,'right')
}
field.onpointercancel=()=>{if(!live)input('cancel')}
field.onpointerleave=()=>{if(!live&&!held)cursor.hidden=true}
field.oncontextmenu=e=>e.preventDefault()
field.onwheel=e=>{if(!live&&stage===4){e.preventDefault();scroll(e.deltaY)}}
function frame(p,t,w,h,fps,ms){
 if(!live)return
 ui.fps.textContent=Math.round(fps)
 ui.ms.textContent=Math.round(ms)+tr(' мс',' ms')
 if(p)set('hand','Рука найдена','Tracking')
 else {set('hand','Покажите руку','Show hand');set('state','Ожидание','Idle');cursor.hidden=true}
 engine.feed(p,t,w,h)
}
function stop(){
 token++;live=busy=false;cam.stop();engine.reset();input('cancel');completed.clear();render()
}
function fail(err){
 stop()
 const msg={
 NotAllowedError:['Разрешите доступ к камере в настройках браузера.','Allow camera access in browser settings.'],
 NotFoundError:['Камера не найдена.','Camera not found.'],
 NotReadableError:['Закройте другие приложения с камерой.','Close other camera apps.'],
 ModelError:['Модель не загрузилась. Проверьте подключение.','Model unavailable. Check your connection.'],
 NotSupportedError:['Откройте страницу по HTTPS в Safari или Chrome.','Use HTTPS in Safari or Chrome.']
 }[err.name]||['Не удалось запустить камеру. Попробуйте ещё раз.','Camera unavailable. Try again.']
 ui.info.textContent=tr(...msg)
 ui.hand.textContent=tr('Ошибка камеры','Camera error')
 ui.hand.title=tr(...msg)
}
ui.start.onclick=async()=>{
 if(live||busy)return stop()
 const id=++token
 busy=true;render();set('hand','Загрузка…','Loading…')
 try{
  await cam.start()
  if(id!==token)return
  busy=false;live=true;completed.clear();input('cancel');render()
  if(innerWidth<851)document.querySelector('article').scrollIntoView()
 }catch(err){if(id===token)fail(err)}
}
ui.cal.onclick=()=>{
 input("cancel")
 engine.calibrate()
 set('info','Раскройте ладонь и удерживайте её неподвижно одну секунду.','Hold your open palm still for one second.')
}
ui.gain.oninput=()=>{
 engine.sensitivity=ui.gain.value/100
 document.querySelector('output').textContent=engine.sensitivity.toFixed(2)+'×'
}
ui.lang.onclick=()=>{en=!en;render()}
ui.next.onclick=()=>{stage=(stage+1)%5;if(!stage)completed.clear();lesson()}
ui.reset.onclick=()=>{completed.delete(stage);lesson()}
ui.guide.onclick=()=>{stage=0;lesson();ui.task.scrollIntoView({block:'center'})}
window.addEventListener('pagehide',stop)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(live||busy))stop()})
render()
