import {templates,difficulties,affixById,bossPatterns,attacks,ailments} from './enemy-config.mjs?v=080';
import {config as C,characters,modes,registry,entries,globalPerks,typeColors} from './data.mjs?v=080';
import {game,startWave,step,lane} from './core.mjs?v=080';
import {profile,settle,purchaseMeta,choose,rerollFree,rerollShop,rerollPrice,buy,cardValid,xpNeeded,recordFoe,recordFusion,fusionLog} from './growth.mjs?v=080';
import {mountInspector} from './inspector.mjs?v=080';
import {orbitPoints} from './combat.mjs?v=080';
const esc=v=>String(v).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const digits=n=>Math.max(0,Math.floor(n+1e-6));
const order=['weapon','energy','attribute'];
const cats={weapon:['武器','Weapon'],energy:['能量词条','Energy modifier'],attribute:['属性','Attribute'],mid:['中间融合','Intermediate fusion'],special:['特殊词条','Special evolution']};
const modesGlyph={arena:'✦',defense:'▣',endless:'∞'};
export function mount(root){
 let p,storage=true;
 try{const raw=localStorage.getItem(C.saveKey);p=profile(JSON.parse(raw??'null'));if(!raw&&localStorage.getItem('night-relay-lang')==='en')p.settings.lang='en';}
 catch{p=profile();try{localStorage.getItem(C.saveKey);}catch{storage=false;}}
 const t=(zh,en)=>p.settings.lang==='zh'?zh:en;
 const n=e=>e?.[p.settings.lang==='zh'?0:1]??'';
 const persist=()=>{try{localStorage.setItem(C.saveKey,JSON.stringify(p));storage=true;}catch{storage=false;}};
 let mode='arena',role='circle',screen='home',metaTab='roles',filter='weapon',codexTab='foes',g=null,paused=false;
 let ui='',last=0,lag=0,hudAt=0,held=new Set(),joystick=null,mouse=null;
 root.innerHTML='<canvas aria-label="游戏区域 / Game area"></canvas><div class="vignette"></div><header class="top"><button class="logo" data-act="home" aria-label="Geometry">◈ <b>GEOMETRY</b></button><div class="actions"><button data-act="language" class="ghost"></button><button data-act="pause" class="ghost" hidden></button></div></header><div class="hud" hidden></div><div class="threat-hud" hidden></div><section class="layer" aria-live="off"></section><div class="joystick" hidden><i></i></div>';
 const get=s=>root.querySelector(s), canvas=get('canvas'),ctx=canvas.getContext('2d'),layer=get('.layer'),hud=get('.hud'),stick=get('.joystick'),threat=get('.threat-hud');
 const region=(tag,heading,under,inner)=>'<article class="panel" aria-label="'+esc(heading)+'"><span class="kicker">'+tag+'</span><h2>'+heading+'</h2>'+(under?'<p class="sub">'+under+'</p>':'')+inner+'</article>';
 const button=(act,label,value='',classes='',disabled=false)=>'<button class="'+classes+'" data-act="'+act+'" data-v="'+esc(value)+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 const chip=(label,cls='')=>'<span class="chip '+cls+'">'+label+'</span>';
 const wallet=(icon,num,label)=>'<span class="wallet"><b>'+icon+' '+num+'</b><small>'+label+'</small></span>';
 const getRole=()=>characters.find(c=>c.id===role);
 const getMode=()=>modes.find(c=>c.id===mode);
 const lv=i=>'Lv.'+i;
 function desc(e,rank){
  if(e.category==='attribute'){const a=e.levels[rank-1];return e.unit==='/s'?'+'+a+t(' / 秒',' / sec'):'+'+a+e.unit;}
  const a=e.levels[rank-1];
  if(e.category==='weapon')return t('基础伤害 ','Base damage ')+a[0]+' · '+a[1].toFixed(2)+'s';
  const pct=x=>Math.round(x*100)+'%';
  const stat={
   push:()=>t('击退距离 ','Push ') + a[0],
   burn:()=>t('每跳伤害 ','Damage per tick ')+a[0]+' · '+a[1]+'s',
   chill:()=>t('减速 ','Slow ')+pct(a[0])+' · '+a[1]+'s'+(a[2]?' · '+t('冻结 '+a[2]+' 次','Freeze in '+a[2]+' hits'):''),
   shock:()=>t('传导伤害 ','Chain damage ')+a[0]+' × '+a[1],
   acid:()=>t('护甲削弱 −','Armor −')+a[2]+' · '+a[1]+'s',
   poison:()=>t('每层伤害 ','Damage per stack ')+a[0]+' · '+t('最多 ','Max ')+a[2],
   blast:()=>t('爆炸伤害 ','Blast damage ')+a[0]+' · '+t('半径 ','Radius ')+a[1],
   stagger:()=>t('推进减速 ','Slow ')+pct(a[0])+' · '+a[1]+'s',
   pierceArmor:()=>t('穿甲 ','Penetration ')+pct(a[0])+' · +'+a[1]+t(' 伤害',' damage'),
   pull:()=>t('牵引强度 ','Pull ')+a[0]+' · '+t('半径 ','Radius ')+a[1],
   delay:()=>a[1]+'s · '+t('追加 ','Follow-up ')+pct(a[0]),
   split:()=>t('次级伤害 ','Follow-up ')+pct(a[0])+' × '+a[1]+(a[3]?' · '+t('可分裂','Can split'):'')
  };
  return stat[e.components.effect]?.()??n(e.description);
 }
 function cardTitle(c){
  if(c.kind==='normal')return n(registry[c.id].name);
  const w=c.w?n(registry[c.w].name):null,es=c.energies.map(id=>n(registry[id].name));
  if(c.route==='A'&&w&&c.w==='laser'&&c.energies.includes('fire')&&c.energies.includes('lightning'))return t('等离子激光','Plasma Laser');
  if(c.route==='B'&&c.w==='laser'&&c.energies[0]==='fire'&&c.energies[1]==='lightning')return t('雷燃激光','Thunderburn Laser');
  if(c.route==='B'&&c.w==='laser'&&c.energies[0]==='lightning'&&c.energies[1]==='fire')return t('灼链激光','Scorchchain Laser');
  return c.route==='A'?'('+es.join(' + ')+')'+(w?' · '+w:''):w+' · '+es.join(' › ');
 }
 function description(c){
  if(c.kind==='normal'){
   const e=registry[c.id];return n(e.description)+'<br><b>'+desc(e,c.n)+'</b>';
  }
  if(c.kind==='mid')return c.route==='A'?t('材料被接管。复合能量立即附着到普通武器，命中产生范围反应。','Consumes the materials. The compound immediately empowers normal weapons with reactions.'):t('材料被接管。武器立即绑定主能量，其他武器不再受到该能量加成。','Consumes the materials. This weapon immediately binds the primary modifier.');
  return c.route==='A'?t('两种能量先反应，再由武器释放；命中时触发复合范围伤害。','The energies react first; the weapon releases an area reaction on impact.'):t('主能量与武器先结合，次能量随后在主效果的事件上触发。','The weapon binds its primary energy; a primary effect event triggers the secondary modifier.');
 }
 function card(c,i,shop=null){
  const category=c.kind==='normal'?registry[c.id].category:c.kind==='mid'?'mid':'special',accent=c.kind==='normal'?(registry[c.id].color??'#87b7fc'):'#f5bc85';
  const off=!!shop&&(shop.sold||g.energy+1e-7<shop.price||!cardValid(g,c));
  const stepText=c.kind==='mid'?(c.route==='A'?t('能量优先','Energy first'):t('武器优先','Weapon first')):lv(c.n);
  return button(shop?'buy':'pick','<span class="card-label">'+n(cats[category])+' <em>'+stepText+'</em></span><strong>'+esc(cardTitle(c))+'</strong><span class="card-desc">'+description(c)+'</span><b class="card-price">'+(shop?shop.sold?t('已购买','Sold'):'⬡ '+shop.price:t('选择','Choose')+' '+(i+1))+'</b>',i,'card '+category,off).replace('<button ','<button style="--card:'+accent+'" ');
 }
 const front=()=>'<div class="home"><div class="hero"><span class="kicker">◈ &nbsp; '+t('几何生存实验','GEOMETRIC SURVIVAL LAB')+' / 0.8.0</span><h1>'+t('几何','Geometry')+'</h1><p>'+t('移动、拾取、进化。在下一波到来前，把你的构筑做成另一种形状。','Move. Collect. Evolve. Reshape your build before the next wave arrives.')+'</p><div class="hero-actions">'+button('start',t('开始游戏','Play'),'','primary')+button('meta',t('局外养成','Workshop'),'','secondary')+button('codex',t('图鉴','Codex'),'','secondary')+button('settings',t('设置','Settings'),'','ghost')+'</div><p class="quick-tip">'+t('WASD / 方向键移动；触屏按住拖动。','Move with WASD / arrows, or touch and drag.')+'</p></div><section class="setup"><div class="section-label">'+t('战斗模式','OPERATION')+'</div><div class="mode-grid">'+modes.map(x=>button('mode','<i>'+modesGlyph[x.id]+'</i><strong>'+n(x.name)+'</strong><small>'+n(x.desc)+'</small>',x.id,'tile '+(mode===x.id?'selected':''))).join('')+'</div><div class="section-label">'+t('难度','DIFFICULTY')+'</div><div class="difficulty-grid">'+Object.entries(difficulties).map(([id,d])=>button('difficulty',n(d.name),id,'tile '+(p.settings.difficulty===id?'selected':''))).join('')+'</div><div class="section-label">'+t('选择形态','FORM')+'</div><div class="forms">'+characters.map(x=>button('role','<span class="shape '+x.shape+'" style="--tone:'+x.color+'"></span><small>'+n(x.name)+(p.unlocked.includes(x.id)?'':' · '+x.cost+' ◈')+'</small>',x.id,'tile role '+(role===x.id?'selected':'')+(p.unlocked.includes(x.id)?'':' locked'))).join('')+'</div><div class="starter">'+getRole().starting.map(id=>chip(n(registry[id].name),registry[id].category)).join('')+'</div><div class="bottom-note">'+wallet('◈',p.core,t('核心','Core'))+(!storage?'<small>'+t('此浏览器无法保存进度','Local saves unavailable')+'</small>':'')+'</div></section></div>';
 function meta(){
  let inside='';
  if(metaTab==='roles')inside='<div class="work-grid">'+characters.map(x=>'<div class="work-item"><span class="shape '+x.shape+'" style="--tone:'+x.color+'"></span><strong>'+n(x.name)+'</strong><small>'+x.starting.map(id=>n(registry[id].name)).join(' · ')+'</small>'+button('unlock',p.unlocked.includes(x.id)?t('已解锁','Unlocked'):'◈ '+x.cost,x.id,'secondary',p.unlocked.includes(x.id)||p.core<x.cost)+'</div>').join('')+'</div>';
  else if(metaTab==='perks')inside='<div class="work-grid">'+globalPerks.map(x=>{
   const rank=p.perks[x.id],cost=x.cost*(1+rank);return '<div class="work-item"><strong>'+n(x.name)+'</strong><small>'+rank+'/'+C.upgradeMax+' · +'+(x.unit==='%'?x.value*100:x.value)+x.unit+t(' / 级',' / rank')+'</small>'+button('perk','◈ '+cost,x.id,'secondary',rank>=C.upgradeMax||p.core<cost)+'</div>';
  }).join('')+'</div>';
  else if(metaTab==='entries')inside='<div class="tabs">'+order.map(x=>button('filter',n(cats[x]),x,filter===x?'chosen':'ghost')).join('')+'</div><div class="work-grid">'+entries.filter(x=>x.category===filter).map(x=>{
   const rank=p.entryMeta[x.id],cost=4+3*rank;return '<div class="work-item"><strong>'+n(x.name)+'</strong><small>'+rank+'/'+C.entryMetaMax+' · '+t('增强关键参数，不增加局内等级','Boost a key parameter, not run rank')+'</small>'+button('entry','◈ '+cost,x.id,'secondary',rank>=C.entryMetaMax||p.core<cost)+'</div>';
  }).join('')+'</div>';
  else inside=p.history.length?'<ol class="results">'+p.history.map(x=>'<li><strong>'+n(modes.find(m=>m.id===x.mode).name)+'</strong><span>'+t('波次','Waves')+' '+x.cleared+' · '+t('击杀','Kills')+' '+x.kills+' · ◈ '+x.core+'</span></li>').join('')+'</ol>':'<p class="sub">'+t('打完第一局后，战绩会显示在这里。','Your first completed run will appear here.')+'</p>';
  return region('WORKSHOP',t('局外养成','Workshop'),t('核心只在这里花，不带入局内商店。','Spend cores here, never in the run shop.'),'<div class="bar"><div class="tabs">'+[['roles','角色','Forms'],['perks','永久属性','Perks'],['entries','词条强化','Modifiers'],['history','历史战绩','History']].map(([k,a,b])=>button('tab',t(a,b),k,metaTab===k?'chosen':'ghost')).join('')+'</div>'+wallet('◈',p.core,t('核心','Core'))+'</div>'+inside+'<div class="footer">'+button('home',t('返回主页','Main Menu'),'','ghost')+'</div>');
 }
 function codex(){
  const tabs='<div class="tabs">'+[['foes','怪物','Enemies'],['fusions','融合词条','Fusions']].map(([id,zh,en])=>button('codex-tab',t(zh,en),id,codexTab===id?'chosen':'ghost')).join('')+'</div>';
  const seen=templates.filter(e=>p.codex.seen.includes(e.shape)),fused=fusionLog(p);
  let inner;
  if(codexTab==='foes')inner=seen.length?'<div class="codex-grid">'+seen.map(e=>'<article class="codex-card"><header><span aria-hidden="true" class="shape '+e.shape+'" style="--tone:'+e.color+'"></span><h3>'+n(e.name)+'</h3></header><p>'+n(e.mechanic)+'</p></article>').join('')+'</div>':'<p class="codex-empty">'+t('还没遇见怪物。怪物第一次出现在画面里时，就会记入图鉴。','No encounters yet. Enemies are logged the first time they appear on screen.')+'</p>';
  else inner=fused.length?'<div class="codex-grid">'+fused.map(c=>'<article class="codex-card"><header><h3>'+esc(cardTitle(c))+'</h3><b>'+t('使用 ','Used ')+c.count+t(' 次','×')+'</b></header><small>'+n(cats[c.kind])+' · '+(c.route==='A'?t('能量优先','Energy first'):t('武器优先','Weapon first'))+'</small><p>'+description(c)+'</p></article>').join('')+'</div>':'<p class="codex-empty">'+t('还没使用过融合。首次选中或买下融合词条后，这里会记下一次。','No fusions used yet. Choose or purchase a fusion during a run to log it.')+'</p>';
  if(codexTab==='foes'&&p.codex.affixes.length){
   inner+='<h3>'+t('已遇见怪物词条','Encountered enemy affixes')+'</h3><div class="codex-grid">'+p.codex.affixes.map(id=>{
    const e=affixById[id],b=e.components,help=[
     b.move==='dash'?t('蓄势后快速冲锋。','Winds up, then charges.'):b.move==='kite'?t('保持距离并射击。','Keeps its distance and fires.'):b.move?t('持续追近或向下推进。','Pursues or advances down its lane.'):null,
     b.attack?t('以弹丸攻击角色。','Fires projectiles at the player.'):null,
     b.ailment?t('命中有概率造成','Hits can apply ')+n(ailments[b.ailment].name):null,b.speed?t('移动更快。','Moves faster.'):null,b.hp?t('生命更多。','Increased health.'):null,
     b.armor?t('受到的伤害更低。','Takes less damage.'):null,b.damage||b.contact>1?t('命中伤害更高。','Deals more damage on a hit.'):null,
     b.shield?t('护盾先吸收伤害。','A shield absorbs damage first.'):null,b.regen?t('战斗中缓慢恢复生命。','Slowly regenerates health.'):null,
     b.revive?t('首次生命归零时复苏。','Revives once when health first reaches zero.'):null,
     b.summon?t('受伤后只呼援一次，援军不掉落。','Calls reinforcements once; they drop nothing.'):null,b.split?t('被击杀后可能分裂，子体不会掉落。','May split on a kill. Offspring drop nothing.'):null,b.support?t('间歇为附近的一个友军补充护盾。','Periodically shields one nearby ally.'):null,b.special?t('用于所属首领的阶段攻击。','Used by this boss as a phase attack.'):null
    ].filter(Boolean).join(' ');
    return '<article class="codex-card"><header><h3>'+n(e.name)+'</h3><b>T'+e.tier+'</b></header><p>'+help+'</p></article>';
   }).join('')+'</div>';
  }
  if(codexTab==='foes'&&p.codex.bosses.length)inner+='<h3>'+t('已遇见首领原型','Encountered boss patterns')+'</h3><div class="codex-grid">'+p.codex.bosses.map(id=>{
   const b=bossPatterns[id];return '<article class="codex-card"><header><h3>'+n(b.name)+'</h3></header><p>'+n(affixById[b.affix].name)+' · '+t('血量降低后切换阶段。','Changes attack phases as its health drops.')+'</p></article>';
  }).join('')+'</div>';
  return region('CODEX',t('局外图鉴','Codex'),codexTab==='foes'?t('只显示这个存档遇见过的怪物。','Only enemies encountered in this save are shown.'):t('按使用次数排序。获得一次记一次，升阶不重复计数。','Sorted by uses. Acquiring a fusion counts once; rank upgrades do not count again.'),tabs+inner+'<div class="footer">'+button('home',t('返回主页','Main Menu'),'','ghost')+'</div>');
 }
 function settings(){
  return region('SETTINGS',t('游戏设置','Settings'),t('无论哪种方式，索敌和攻击都由系统自动完成。','Targeting and attacks are automatic in every control mode.'),
  '<div class="setting"><strong>'+t('移动方式','Movement')+'</strong><div class="tabs">'+[['wasd','WASD','WASD'],['arrows','方向键','Arrow Keys'],['pointer','跟随鼠标','Follow Mouse']].map(([k,a,b])=>button('input',t(a,b),k,p.settings.input===k?'chosen':'ghost')).join('')+'</div></div><div class="setting"><strong>'+t('视觉特效','Visual effects')+'</strong>'+button('low',p.settings.low?t('精简','Reduced'):t('完整','Full'),'','secondary')+'</div><div class="setting"><strong>'+t('移动端','Mobile')+'</strong><small>'+t('在战斗区按住拖动即出现相对摇杆，松手归零。','Touch and drag anywhere in the arena. Release to stop.')+'</small></div><div class="footer">'+button('exitsettings',t('返回','Back'),'','primary')+'</div>');
 }
 function build(){
  if(!g)return '';
  return '<div class="build"><div class="starter">'+Object.entries(g.levels).map(([id,l])=>chip(n(registry[id].name)+' '+lv(l),registry[id].category)).join('')+g.fusions.map(f=>chip(esc(cardTitle(f))+(f.kind==='special'?' '+lv(f.n):''),'mid')).join('')+'</div></div>';
 }
 function refresh(force=false){
  document.documentElement.lang=p.settings.lang==='zh'?'zh-CN':'en';
  get('[data-act=language]').textContent=t('English','中文');
  get('[data-act=pause]').hidden=!g||g.phase==='result';
  get('[data-act=pause]').textContent=paused?t('继续','Resume'):t('暂停','Pause');
  const phase=!g?'':g.phase;
  let key=[screen,phase,paused,p.settings.lang,mode,p.settings.difficulty,role,metaTab,filter,codexTab,p.core,p.settings.input,p.settings.low].join('|');
  inspector.render(g,!!g&&phase!=='result'&&screen!=='settings',p.settings.lang,paused||phase==='shop');
  if(!force&&key===ui)return;ui=key;
  hud.hidden=!g||phase==='result';
  canvas.classList.toggle('active',!!g&&!paused&&!screen&&(phase==='combat'||phase==='pickup'));
  if(screen==='settings'){layer.innerHTML=settings();layer.className='layer modal';return;}
  if(!g){layer.className=screen==='home'?'layer landing':'layer modal';layer.innerHTML=screen==='meta'?meta():screen==='codex'?codex():front();return;}
  if(paused){layer.className='layer modal';layer.innerHTML=region('PAUSED',t('战斗暂停','Paused'),n(g.mode.name)+' · '+t('第','Wave ') +g.wave+t('波',''),'<div class="footer">'+button('resume',t('继续','Resume'),'','primary')+button('settings',t('设置','Settings'),'','ghost')+button('home',t('放弃本局','Leave Run'),'','ghost')+'</div>');return;}
  if(phase==='upgrade'){
   layer.className='layer modal slide';layer.innerHTML=region('LEVEL UP · '+lv(g.level),t('选择一项成长','Choose an upgrade'),t('战斗和拾取倒计时已暂停。','Combat and the pickup timer are paused.'),'<div class="card-grid">'+g.choices.map((c,i)=>card(c,i)).join('')+'</div><div class="footer">'+button('free',t('刷新选择','Reroll choices')+' · '+g.free+'/'+C.freeRolls,'','secondary',!g.free)+(g.pending>1?' <small>'+t('待选','Queued')+' '+g.pending+'</small>':'')+'</div>');return;
  }
  if(phase==='shop'){
   layer.className='layer modal';layer.innerHTML=region('WAVE '+g.wave+' / SUPPLY',t('波次商店','Wave Shop'),t('买下这一波的成长，也可以把能量留到下一波。','Buy now or save your energy for another wave.'),'<div class="shop-wallet">'+wallet('⬡',digits(g.energy),t('商店能量','Shop Energy'))+'</div><div class="card-grid shop">'+g.shop.map((o,i)=>card(o.c,i,o)).join('')+'</div><div class="footer">'+button('reroll',t('刷新商店','Restock')+' · ⬡ '+rerollPrice(g),'','secondary',g.energy+1e-7<rerollPrice(g)||!g.shop.length)+button('next',t('开始下一波','Next Wave'),'','primary')+'</div>');return;
  }
  if(phase==='result'){
   settle(g,p);persist();
   layer.className='layer modal';layer.innerHTML=region(g.won?'OPERATION COMPLETE':'RUN COMPLETE',g.won?t('行动完成','Operation Complete'):t('本局结束','Run Ended'),n(g.mode.name)+' · '+n(g.ch.name),
   '<div class="bar">'+wallet('◉',g.cleared,t('完成波次','Cleared'))+wallet('◈',g.award,t('获得核心','Core Earned'))+wallet('✦',g.kills,t('有效击杀','Kills'))+'</div>'+build()+'<div class="footer">'+button('start',t('再来一局','Play Again'),'','primary')+button('home',t('返回主页','Main Menu'),'','secondary')+'</div>');return;
  }
  layer.className='layer clear';layer.innerHTML='';
 }
 let statKey='';
 function drawHUD(){
  threat.hidden=!g||!!screen||paused||g.phase!=='combat';
  if(!threat.hidden){
   const boss=g.foes.find(f=>!f.dead&&f.rank==='boss'),status=Object.keys(g.playerStatus),warning=g.notice?.t>g.time;
   const info=boss?'<label>'+n(bossPatterns[boss.pattern]?.name)+' · '+t('阶段 ','Phase ')+(boss.phaseIndex+1)+'</label><progress aria-label="'+t('首领生命','Boss health')+'" max="100" value="'+Math.max(0,Math.round(100*boss.hp/boss.maxhp))+'"></progress>':'';
   threat.hidden=!info&&!status.length&&!warning;
   const badge=warning?'<span>'+t('精英来袭','Elite incoming')+'</span>':'';
   const html=info+badge+(status.length?'<span>'+status.map(id=>n(ailments[id].name)).join(' · ')+'</span>':'');
   if(threat.dataset.rendered!==html){threat.innerHTML=html;threat.dataset.rendered=html;}
  }
  if(!g||hud.hidden)return;
  const xp=Math.floor(Math.max(0,g.xp)/xpNeeded(g.level)*100);
  const clock=g.phase==='shop'?t('波次完成','WAVE CLEAR'):g.phase==='pickup'||g.phase==='upgrade'&&g.resume==='pickup'?t('安全拾取 ','PICKUP ')+Math.ceil(g.pickup)+'s':g.overtime?t('延长战斗 · 击败首领','OVERTIME · DEFEAT BOSS'):Math.max(0,Math.ceil(g.waveLimit-g.wtime))+'s';
  const k=[g.wave,digits(g.hp),digits(g.base),g.level,xp,digits(g.energy),clock].join('|')+p.settings.lang;
  if(k===statKey)return;statKey=k;
  hud.innerHTML='<div class="hud-group"><span>'+t('波次','WAVE')+' <b>'+g.wave+(g.mode.endless?'':' / '+C.normalWaves)+'</b></span><span class="clock">'+clock+'</span></div><div class="meters">'+meter(t('生命','HULL'),digits(g.hp)+'/'+digits(g.attr.health),100*g.hp/g.attr.health,'health')+(g.mode.def?meter(t('基地','RELAY'),digits(g.base)+'/'+C.baseHP,g.base,'relay'):'')+meter(lv(g.level),xp+'%',xp,'xp')+'</div>'+wallet('⬡',digits(g.energy),t('商店能量','Energy'));
 }
 function meter(l,v,pct,cls){return '<div class="meter '+cls+'"><span>'+l+'</span><div class="meter-track" role="progressbar" aria-label="'+l+'" aria-valuenow="'+Math.round(Math.max(0,Math.min(100,pct)))+'"><i style="width:'+Math.max(0,Math.min(100,pct))+'%"></i></div><b>'+v+'</b></div>';}
 function clearInput(){held.clear();mouse=null;joystick=null;stick.hidden=true;}
 function action(act,v){
  if(act==='language'){p.settings.lang=p.settings.lang==='zh'?'en':'zh';persist();}
  else if(act==='home'){g=null;paused=false;screen='home';clearInput();}
  else if(act==='mode')mode=v;
  else if(act==='difficulty'&&Object.hasOwn(difficulties,v)){p.settings.difficulty=v;persist();}
  else if(act==='role'){if(p.unlocked.includes(v))role=v;else {screen='meta';metaTab='roles';}}
  else if(act==='meta'){screen='meta';metaTab='roles';}
  else if(act==='codex'){screen='codex';codexTab='foes';}
  else if(act==='codex-tab')codexTab=v;
  else if(act==='tab')metaTab=v;
  else if(act==='filter')filter=v;
  else if(act==='unlock'){if(purchaseMeta(p,'role',v)){role=v;persist();}}
  else if(act==='perk'||act==='entry'){if(purchaseMeta(p,act,v))persist();}
  else if(act==='settings'){screen='settings';clearInput();}
  else if(act==='exitsettings')screen=g?'':'home';
  else if(act==='input'){p.settings.input=v;persist();}
  else if(act==='low'){p.settings.low=!p.settings.low;persist();if(g)g.meta.settings.low=p.settings.low;}
  else if(act==='start'){g=game(mode,role,p);g.onFusion=c=>{if(recordFusion(p,c))persist();};screen='';paused=false;lag=0;statKey='';clearInput();}
  else if(act==='pause'||act==='resume'){if(g&&!screen&&(g.phase==='combat'||g.phase==='pickup')){paused=act==='resume'?false:!paused;clearInput();}}
  else if(act==='pick')choose(g,+v);
  else if(act==='free')rerollFree(g);
  else if(act==='buy')buy(g,+v);
  else if(act==='reroll')rerollShop(g);
  else if(act==='next')startWave(g);
  refresh(true);drawHUD();
 }
 root.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b)action(b.dataset.act,b.dataset.v);});
 addEventListener('keydown',e=>{
  const k=e.key.toLowerCase(),motion=['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright'].includes(k);
  if(g&&!screen&&motion){if(!paused&&(g.phase==='combat'||g.phase==='pickup')){e.preventDefault();held.add(k);}return;}
  if(e.repeat)return;
  if(k==='escape'){if(inspector.close()){e.preventDefault();return;}if(screen==='settings')action('exitsettings');else if(g)action('pause');else if(screen!=='home')action('home');}
  if(g&&!screen&&!paused&&g.phase==='upgrade'&&['1','2','3'].includes(k)){e.preventDefault();action('pick',String(+k-1));}
 });
 addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
 addEventListener('blur',clearInput);
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(g&&!paused&&!screen&&(g.phase==='combat'||g.phase==='pickup'))action('pause');}});
 canvas.addEventListener('pointerdown',e=>{
  if(!canvas.classList.contains('active')||e.pointerType==='mouse'||joystick)return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);const r=root.getBoundingClientRect();
  joystick={id:e.pointerId,x:e.clientX,y:e.clientY,a:0,b:0};stick.hidden=false;
  stick.style.left=(e.clientX-r.left)+'px';stick.style.top=(e.clientY-r.top)+'px';stick.firstElementChild.style.transform='translate(-50%,-50%)';
 });
 canvas.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){if(canvas.classList.contains('active'))mouse=[e.clientX,e.clientY];return;}
  if(joystick?.id!==e.pointerId)return;
  const dx=e.clientX-joystick.x,dy=e.clientY-joystick.y,d=Math.hypot(dx,dy),m=Math.max(0,Math.min(1,(d-7)/42));
  joystick.a=d?dx/d*m:0;joystick.b=d?dy/d*m:0;stick.firstElementChild.style.transform='translate(calc(-50% + '+joystick.a*36+'px),calc(-50% + '+joystick.b*36+'px))';
 });
 for(const name of ['lostpointercapture','pointerup','pointercancel'])canvas.addEventListener(name,e=>{if(joystick?.id===e.pointerId){joystick=null;stick.hidden=true;}});
 canvas.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')mouse=null;});
 let view={scale:1,x:0,y:0,w:C.width,h:C.height,dpr:1,rect:null};
 function size(){
  const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,p.settings.low?1.35:2);
  const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
  if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
  const gutter=g?.mode.def&&root.classList.contains('inspecting')&&matchMedia('(min-width: 1081px) and (hover: hover) and (pointer: fine)').matches
   ?Math.min(220,Math.max(160,r.width*.154))*2*dpr:0;
  const s=Math.min((w-gutter)/C.width,h/C.height);
  view={scale:s,x:(w-C.width*s)/2,y:(h-C.height*s)/2,w,h,dpr,rect:r};
 }
 const inspector=mountInspector(root,{tr:t,title:cardTitle,description,cardReady:()=>{size();}});
 new ResizeObserver(()=>{size();inspector.reposition();}).observe(canvas);size();
 function input(){
  if(joystick)return [joystick.a,joystick.b];
  if(p.settings.input==='pointer'&&mouse&&view.rect){
   const [mx,my]=mouse, [px,py]=screenXY(g);
   const x=((mx-view.rect.left)*view.dpr-view.x)/view.scale-px,y=((my-view.rect.top)*view.dpr-view.y)/view.scale-py,d=Math.hypot(x,y);
   return d<13?[0,0]:[x/Math.max(34,d),y/Math.max(34,d)];
  }
  const arrow=p.settings.input!=='wasd',both=p.settings.input==='wasd';
  return [Number(arrow&&held.has('arrowright')||both&&(held.has('d')||held.has('arrowright')))-Number(arrow&&held.has('arrowleft')||both&&(held.has('a')||held.has('arrowleft'))),
  Number(arrow&&held.has('arrowdown')||both&&(held.has('s')||held.has('arrowdown')))-Number(arrow&&held.has('arrowup')||both&&(held.has('w')||held.has('arrowup')))];
 }
 function screenXY(o){return g?.mode.def?[o.x,o.y]:[o.x-g.cx+C.width/2,o.y-g.cy+C.height/2];}
 function circle(x,y,r,col){if(r<=0)return;ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
 function rect(x,y,w,h,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
 function shape(k,x,y,r,col,rot=0){
  if(k==='circle')return circle(x,y,r,col);
  if(k==='ring'){circle(x,y,r,col);circle(x,y,r*.63,'#1b283a');return;}
  if(k==='square')return rect(x-r*.79,y-r*.79,r*1.58,r*1.58,r*.23,col);
  const n=k==='triangle'?3:k==='diamond'?4:k==='hex'?6:10;
  ctx.fillStyle=col;ctx.beginPath();
  for(let i=0;i<n;i++){const a=i*Math.PI*2/n-Math.PI/2+rot,rad=k==='star'&&i%2?r*.52:r,X=x+Math.cos(a)*rad,Y=y+Math.sin(a)*rad;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y);}
  ctx.closePath();ctx.fill();
 }
 const hash=(x,y)=>(Math.imul(x*317+y*53,1013904223)^Math.imul(x*991-y*1597,22695477))>>>0;
 function draw(ts){
  const {scale:s,x:ox,y:oy,w,h}=view;
  ctx.setTransform(1,0,0,1,0,0);
  const bg=ctx.createLinearGradient(0,0,w*.6,h);bg.addColorStop(0,'#101b2a');bg.addColorStop(.56,'#19263b');bg.addColorStop(1,'#31263e');
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.setTransform(s,0,0,s,ox,oy);
  const left=g&&!g.mode.def?g.cx-C.width/2:0,top=g&&!g.mode.def?g.cy-C.height/2:0;
  const ex=Math.min(750,ox/s),ey=Math.min(1000,oy/s);
  for(let i=Math.floor((left-ex)/125)-1;i<=Math.ceil((left+C.width+ex)/125);i++)for(let j=Math.floor((top-ey)/125)-1;j<=Math.ceil((top+C.height+ey)/125);j++){
   const z=hash(i,j),x=i*125+z%114-left,y=j*125+(z>>>9)%114-top;
   circle(x,y,z%4===0?2.3:1.2,z%4===0?'#a6d3f84d':'#b8c5ee2c');
   if(!(z&7))circle(x+14,y+20,11+z%15,'#a898ed09');
  }
  if(!g){
   const a=ts*.00022;
   for(const [k,x,y,r,col] of [['ring',300,432,140,'#83b5ff0d'],['hex',685,179,150,'#a9a2ec17'],['diamond',747,433,104,'#ffb8af12'],['triangle',644,300,53,'#98e9ca22']])shape(k,x+29*Math.cos(a),y+17*Math.sin(a),r,col,a);
   return;
  }
  if(g.mode.def){
   rect(22,36,916,512,25,'#8098c214');rect(22,450,916,98,23,'#76e5bf20');rect(22,545,916,7,4,'#ff918355');
   for(let i=0;i<7;i++){rect(lane(i)-21,46,42,10,5,'#fa9eae58');rect(lane(i)-17,531,34,7,4,'#87d5c756');}
  }
  for(const z of g.zones){if(z.kind==='beam')continue;const [x,y]=screenXY(z),col=typeColors[z.ctx.parts[0]?.def.type??'physical'];
   circle(x,y,z.kind==='mine'?14:z.r,col+'24');if(z.kind==='mine')shape('diamond',x,y,7,col+(z.arm>0?'77':'ff'));
  }
  for(const d of g.drops){const [x,y]=screenXY(d),col=d.kind==='xp'?'#65f1c1':'#f6c679',r=Math.min(7,3.2+Math.sqrt(d.value)*.53);circle(x,y,r*1.9,col+'25');shape(d.kind==='xp'?'diamond':'hex',x,y,r,col);}
  let newEncounter=false;
  for(const f of g.foes){
   if(f.dead)continue;
   const [x,y]=screenXY(f),e=templates[f.t],col=f.status.freeze?'#e3fcff':f.status.slow?'#a6d9ff':f.status.poison?'#bfe489':f.status.burn?'#ffae8a':e.color;
   if(!screen&&!paused&&g.phase==='combat'&&(x+f.r)*s+ox>=0&&(x-f.r)*s+ox<=w&&(y+f.r)*s+oy>=0&&(y-f.r)*s+oy<=h){
    if(recordFoe(p,f,e.shape))newEncounter=true;
   }
   circle(x+3,y+5,f.r+3,'#07101b76');if(f.warning)circle(x,y,f.r+10,'#ffac8b58');
   if(f.shield>0){circle(x,y,f.r+5,'#b5ddff50');shape(e.shape,x,y- f.r-6,3,'#e0fbff');}
   if(f.rank==='elite'){shape('diamond',x,y-f.r-12,6,'#ffd28c');}
   if(f.telegraph){
    const a=f.telegraph.angle,atk=attacks[f.telegraph.key];
    ctx.fillStyle='#ffae8b46';ctx.beginPath();
    if(atk.radial){const radius=36+f.r*(1-f.telegraph.left/atk.windup);ctx.arc(x,y,radius,0,Math.PI*2);ctx.arc(x,y,radius-6,0,Math.PI*2,true);}
    else {const half=Math.max(.12,(atk.count-1)*atk.spread/2+.045);ctx.moveTo(x,y);ctx.arc(x,y,140,a-half,a+half);ctx.closePath();}
    ctx.fill();
   }
   shape(e.shape,x,y,f.r,f.flash>0?'#fff8ef':col);shape(e.shape,x,y,f.r*.49,'#19223891');
   if((f.rank==='elite'||f.t===3)&&f.hp<f.maxhp){rect(x-f.r,y+f.r+5,2*f.r,3,2,'#593c56');rect(x-f.r,y+f.r+5,2*f.r*f.hp/f.maxhp,3,2,col);}
  }
  if(newEncounter)persist();
  for(const b of g.hostile){const [x,y]=screenXY(b);circle(x,y,b.r+3,'#f887a732');circle(x,y,b.r,'#ff8db0');}
  for(const b of g.shots){const [x,y]=screenXY(b), col=typeColors[b.ctx.parts[0]?.def.type??'physical'];circle(x,y,b.r+4,col+'44');shape(b.kind==='return'?'diamond':b.kind==='homing'?'triangle':'circle',x,y,b.r,col,Math.atan2(b.vy,b.vx)+Math.PI/2);}
  if(g.weaponCache&&g.phase==='combat')for(const w of g.weaponCache.filter(w=>registry[w.w].components.emit==='orbit')){
   const [, ,count,r]=registry[w.w].levels[w.rank-1];
   for(const o of orbitPoints(g,w,count,r)){const [x,y]=screenXY(o);circle(x,y,11,'#9fe4ef33');shape('diamond',x,y,7,'#c1fff1',g.time);}
  }
  for(const f of g.fx){
   const [x,y]=screenXY(f),[x2,y2]=screenXY({x:f.x2,y:f.y2}),a=f.t/f.max;
   ctx.globalAlpha=a*.82;
   if(f.kind==='ring'){circle(x,y,f.r*(1-a*.74),f.color+'53');circle(x,y,f.r*.52*(1-a*.74),f.color+'35');}
   else if(f.kind==='beam'){ctx.lineCap='round';ctx.lineWidth=f.r*2;ctx.strokeStyle=f.color+'65';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke();ctx.strokeStyle=f.color;ctx.lineWidth=Math.max(1,f.r*.65);ctx.stroke();}
   else for(let i=0;i<(p.settings.low?3:6);i++){const theta=i*2.4+(f.x%9);circle(x+Math.cos(theta)*f.r*(1.1-a),y+Math.sin(theta)*f.r*(1.1-a),2+i%2,f.color);}
   ctx.globalAlpha=1;
  }
  const [x,y]=screenXY(g);circle(x,y,25,g.ch.color+'24');circle(x+2,y+7,18,'#0a1224a0');shape(g.ch.shape,x,y,17,g.hurt>0&&Math.floor(g.time*26)%2?'#fff4eb':g.ch.color);
  if(g.ch.shape!=='ring')shape(g.ch.shape,x,y,7,'#1b283a9e');circle(x+g.dx*8,y+g.dy*8,2.4,'#edfffb');
 }
 function loop(ts){
  const delta=last?Math.min(.068,(ts-last)/1000):0;last=ts;
  if(g&&!paused&&!screen&&(g.phase==='combat'||g.phase==='pickup')){
   lag+=delta;const [x,y]=input();
   while(lag>=1/60){step(g,1/60,x,y);lag-=1/60;}
  }else lag=0;
  if(!g||g.phase!=='combat'&&g.phase!=='pickup'){if(joystick||mouse)clearInput();}
  refresh();if(ts-hudAt>85){drawHUD();hudAt=ts;}
  draw(ts);requestAnimationFrame(loop);
 }
 refresh(true);requestAnimationFrame(loop);
}
