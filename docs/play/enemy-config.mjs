const bi=(zh,en)=>[zh,en];
const all=['normal','elite','boss'];
const E=(id,tier,cost,zh,en,components,opts={})=>({id,tier,cost,name:bi(zh,en),components,weight:1,ranks:all,...opts});
export const affixes=[
 E('chase',1,1,'追踪','Pursuit',{move:'chase',contact:1},{base:true,slot:'move'}),
 E('charge',2,3,'蓄势冲锋','Charged Dash',{move:'dash',contact:1},{slot:'move',tags:['fast']}),
 E('kite',3,3,'游击射击','Skirmish Shot',{move:'kite',attack:'aim',contact:1},{base:true,slot:'move'}),
 E('ram',4,3,'重型撞击','Heavy Ram',{move:'chase',contact:1.14},{base:true,slot:'move',tags:['heavy']}),
 E('heavy-charge',5,5,'重型冲锋','Heavy Charge',{move:'dash',contact:1.12},{base:true,slot:'move',tags:['fast','heavy']}),
 E('quick',1,1,'轻盈','Fleet',{speed:1.10},{tags:['fast']}),
 E('thick',1,1,'加厚','Plated',{armor:4},{tags:['armor']}),
 E('ember',1,2,'余烬','Ember',{ailment:'burn'},{slot:'ailment',minWave:3,tags:['status']}),
 E('stout',2,2,'强健','Stout',{hp:1.19}),
 E('venom',2,2,'毒刺','Venom',{ailment:'poison'},{slot:'ailment',minWave:3,tags:['status']}),
 E('frost',2,3,'霜触','Frost Touch',{ailment:'frost'},{slot:'ailment',minWave:4,tags:['status']}),
 E('volley',3,4,'扇射','Spread Shot',{attack:'spread'},{slot:'attack',minWave:4,tags:['ranged']}),
 E('corrosive',3,3,'蚀甲','Corrosive',{ailment:'acid'},{slot:'ailment',tags:['status']}),
 E('heavy',3,3,'重击','Heavy Hit',{damage:1.2},{tags:['heavy']}),
 E('guard',4,4,'护盾','Shielded',{shield:.19},{slot:'ward',tags:['shield']}),
 E('regen',4,4,'缓慢再生','Regrowth',{regen:.013},{slot:'ward',tags:['regen']}),
 E('barrage',5,6,'密集弹幕','Barrage',{attack:'wide'},{slot:'attack',minWave:9,tags:['ranged']}),
 E('iron',5,5,'铁躯','Iron Hull',{armor:14,hp:1.12},{tags:['armor']}),
 E('weaken',5,5,'虚弱','Withering',{ailment:'weak'},{slot:'ailment',tags:['status']}),
 E('support',3,4,'护卫力场','Guard Link',{support:.065},{minWave:7,slot:'ward',tags:['support']}),
 E('split',2,3,'裂生','Split Spawn',{split:2},{minWave:5,slot:'life',tags:['split']}),
 E('elite-ward',1,3,'精英护盾','Elite Ward',{shield:.24},{ranks:['elite'],exclusive:true,slot:'ward',tags:['shield']}),
 E('elite-revive',2,4,'精英复苏','Elite Revival',{revive:.23},{ranks:['elite'],exclusive:true,slot:'life'}),
 E('elite-brood',1,4,'精英呼援','Elite Reinforcement',{summon:2},{ranks:['elite'],exclusive:true,slot:'life'}),
 E('boss-core',3,5,'星核弹幕','Starcore Barrage',{move:'chase',attack:'spread',contact:1.10},{ranks:['boss'],exclusive:true,base:true,slot:'move'}),
 E('boss-sweep',4,6,'扩散星芒','Sweeping Starburst',{special:'ring'},{ranks:['boss'],exclusive:true,slot:'special'}),
 E('boss-lance',4,6,'星核贯击','Starcore Lance',{special:'lance'},{ranks:['boss'],exclusive:true,slot:'special'}),
 E('boss-shock',5,7,'星核震荡','Starcore Shock',{special:'pulse'},{ranks:['boss'],exclusive:true,slot:'special'})
];
export const affixById=Object.fromEntries(affixes.map(e=>[e.id,e]));
const enemyGuide=[
 [bi('圆形 · 追踪者','Circle · Chaser'),bi('基础行为是追踪和碰撞；额外能力看它携带的词条。','Its base behavior is pursuit and contact damage. Affixes can add other effects.'),1],
 [bi('三角形 · 疾冲者','Triangle · Sprinter'),bi('移动快。亮起光圈时先减速蓄势，再沿追击方向短暂加速。','Moves quickly. Its halo marks a brief slowdown before it surges toward you.'),1],
 [bi('菱形 · 射手','Diamond · Shooter'),bi('瞄准角色发射单发弹丸。漫游和无限模式中会拉开距离；守线中仍沿路向下。','Fires one aimed shot. It backs away when crowded in Arena and Endless, but advances down its lane in Defense.'),2],
 [bi('正方形 · 重甲','Square · Tank'),bi('基础特征是移动慢、血量和护甲高；可能带护盾或再生等词条。','Slow, with high health and armor. Affixes may add shielding or regeneration.'),3],
 [bi('六边形 · 重型疾冲者','Hexagon · Heavy Charger'),bi('和三角形一样先蓄势再冲刺；速度较慢，但生命、护甲和碰撞伤害更高。','Uses the same wind-up and surge as the Triangle. Slower, but tougher, armored and heavier on contact.'),5],
 [bi('星形 · 首领','Star · Boss'),bi('起手是扇形弹。降到指定血量后按原型换招，例如环形弹、贯击或震荡。漫游和守线第 10、20 波登场；无限模式每 10 波登场，计时归零也不会把首领清掉。','Opens with a spread shot, then switches patterns at health thresholds. Appears on waves 10 and 20 in Arena and Defense, and every tenth wave in Endless, where it survives the wave timer.'),5]
];
// id/silhouette, fixed tier, first wave, base cost, mandatory components, base combat values.
const enemyDefinitions=[
 ['circle',1,1,1,['chase'],25,87,13,6,2,2,0,'#eaa6aa'],
 ['triangle',2,2,3,['charge'],19,129,11,5,2,2,0,'#ffa68c'],
 ['diamond',3,5,5,['kite'],34,63,15,7,3,3,4,'#e7a1ed'],
 ['square',4,10,8,['ram'],67,51,18,10,5,4,12,'#f7ca8d'],
 ['hex',5,15,12,['heavy-charge'],48,78,16,9,4,3,6,'#ff9db3'],
 ['star',null,10,37,['boss-core'],225,58,27,17,12,8,14,'#fc88a5']
];
export const templates=enemyDefinitions.map(([shape,tier,firstWave,cost,base,hp,speed,r,damage,xp,energy,armor,color],t)=>({
 t,id:shape,shape,tier,firstWave,cost,base,hp,speed,r,damage,xp,energy,armor,color,name:enemyGuide[t][0],mechanic:enemyGuide[t][1]
}));
export const enemies=templates;
export const bossTemplate=templates.find(e=>e.tier===null);
export const fallbackTemplate=templates.find(e=>e.tier===1);
export const difficulties={
 normal:{name:bi('普通','Normal'),over:[0,0],entry:1,wave:1,scale:1,reward:1,elite:.20},
 hard:{name:bi('困难','Hard'),over:[.10,0],entry:1.10,wave:1.10,scale:1.07,reward:1.12,elite:.21},
 nightmare:{name:bi('噩梦','Nightmare'),over:[.20,.05],entry:1.20,wave:1.19,scale:1.15,reward:1.28,elite:.23},
 extreme:{name:bi('极限','Extreme'),over:[.30,.10],entry:1.35,wave:1.32,scale:1.23,reward:1.45,elite:.25}
};
export const rules={version:2,normalWaves:20,bossEvery:10,eliteFrom:4,pity:5,tierDecay:.55,budget:[3,6,10,15,21],slots:[2,3,4,5,6],eliteBudget:1.75,eliteCost:6,bossCost:16,
 maxAlive:100,maxBullets:128,maxShotsPerAttack:13,moveMax:295,bossBreachInterval:1.65,statusCount:6,controlMax:.40,
 derived:{life:12,max:10,maxBoss:4,minDistance:67},support:{range:122,cooldown:2.8,maxShieldRatio:.12},
 combos:[['fast','heavy',2],['armor','shield',2],['armor','regen',3]],
 themes:{
 mixed:{name:bi('混合','Mixed'),weights:[1,1,1,1,1]},
 swarm:{name:bi('集群','Swarm'),weights:[1.85,1.2,.8,.63,.54],rate:1.18,target:1.1,budget:.93},
 chase:{name:bi('追猎','Pursuit'),weights:[1,1.7,.75,.78,1.35],tags:['fast']},
 armor:{name:bi('重装','Armored'),weights:[.78,.8,1,1.8,1.35],tags:['armor','regen'],rate:.86,target:.9,budget:1.16},
 projectiles:{name:bi('弹幕','Projectile'),weights:[.85,.8,1.7,1,1],tags:['ranged'],rate:.92},
 support:{name:bi('支援','Support'),weights:[1,1,1.25,1.25,1],tags:['support','shield','regen'],budget:1.1,from:7},
 split:{name:bi('分裂','Splitting'),weights:[1,1.65,1,.88,.84],tags:['split'],rate:.9,budget:1.03,from:5},
 condition:{name:bi('异常','Ailments'),weights:[1,1,1.12,1,1],tags:['status'],budget:1.12,from:4}
 }};
export const waveConfig={
 // wave, seconds, enemies/sec, target live, hard live cap, threat/sec
 normal:[[1,25,1,8,15,3.4],[3,30,1.5,15,25,6],[5,35,2.5,20,35,13],[8,40,4,30,50,22],[12,45,5,40,65,30],[15,50,7,50,80,44],[18,55,9,65,100,59]],
 boss:[[10,50,2,20,40,18],[20,60,4,40,80,36],[40,63,4.8,46,84,54],[80,66,5,50,88,65]],
 tierWeights:[[1,100,0,0,0,0],[4,78,22,0,0,0],[5,70,25,5,0,0],[9,56,26,18,0,0],[10,45,25,20,10,0],[14,37,26,21,16,0],[15,35,25,20,15,5],[20,25,20,20,20,15],[40,19,19,20,21,21],[80,15,16,19,23,27]],
 pressure:[[0,.8],[.15,1],[.55,1.15],[.85,1.3]], bossPressure:[[0,.65],[.17,.82],[.6,1],[.86,1.12]],
 checkInterval:.2,maxRefill:1.5,creditSeconds:.55,storedSeconds:3,maxBatch:4,maxRate:14,
 eliteWindow:[.30,.65],eliteWarn:.95,bossAt:.14,positionsTries:6,minSpawnDistance:205,minSeparation:29,despawnRadius:1060,
 defense:{rate:.77,budget:.82,damage:[.22,.28,.34],damageWaves:[5,10],baseHeal:6},
 threatToLive:7.25,
 economy:{normalXpBonusMax:1,energyFadeFrom:4,energyFadePerWave:.061,energyMinMultiplier:.34}
};
export const bossPatterns={
 sweep:{name:bi('扫星','Star Sweep'),affix:'boss-sweep',phases:[{at:1,attack:'spread',period:2.5},{at:.67,attack:'ring',period:2.7},{at:.33,attack:'spiral',period:2.15}]},
 lance:{name:bi('贯星','Star Lance'),affix:'boss-lance',phases:[{at:1,attack:'spread',period:2.55},{at:.67,attack:'lance',period:2.6},{at:.33,attack:'spiral',period:2.25}]},
 pulse:{name:bi('震核','Core Pulse'),affix:'boss-shock',phases:[{at:1,attack:'spread',period:2.55},{at:.67,attack:'pulse',period:2.65},{at:.33,attack:'ring',period:2.2}]}
};
export const attacks={
 aim:{count:1,spread:.19,speed:176,period:2.05,windup:.29,recovery:.35,ratio:.79},
 spread:{count:5,spread:.18,speed:180,period:2.3,windup:.58,recovery:.48,ratio:.76},
 wide:{count:7,spread:.19,speed:177,period:2.8,windup:.67,recovery:.51,ratio:.74},
 ring:{count:12,radial:true,speed:140,windup:.78,recovery:.60,ratio:.68},
 spiral:{count:13,radial:true,speed:163,windup:.66,recovery:.55,ratio:.68},
 lance:{count:3,spread:.085,speed:235,windup:.78,recovery:.63,ratio:.85},
 pulse:{count:10,radial:true,speed:126,windup:.82,recovery:.64,ratio:.75}
};
export const motion={dash:{period:4.35,warning:.69,active:.39,recover:.47,mult:2.35},kite:{far:235,near:133,back:.61},contactPeriod:.43};
export const ailments={
 burn:{name:bi('燃烧','Burn'),duration:2.5,interval:.5,damage:1.7,stacks:1,chance:.58},
 poison:{name:bi('中毒','Poison'),duration:2.8,interval:.5,damage:1.05,stacks:3,chance:.67},
 frost:{name:bi('冰霜','Frost'),duration:1.6,slow:.24,stacks:1,chance:.66},
 acid:{name:bi('腐蚀','Corrosion'),duration:2.4,armor:.32,stacks:1,chance:.72},
 weak:{name:bi('虚弱','Weaken'),duration:2.15,output:.18,stacks:1,chance:.68}
};
