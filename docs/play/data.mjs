export const config={
 width:960,height:600,pickup:4,freeRolls:3,shopSlots:5,rerollBase:5,rerollStep:3,
 xpBase:9,xpExponent:1.18,health:100,speed:236,pickRange:76,baseHP:100,normalWaves:20,
 prices:{normal:3,perRank:2,weaponExtra:1,mid:9,special:14,specialBase:8},
 weights:{upgrade:4,newWeapon:1.1,extraWeapon:.36,newEnergy:1.15,mid:7,special:8,rank:6},
 maxEnemies:122,maxBullets:210,maxDrops:200,maxFx:145,maxDepth:3,eventBudget:18,frameEvents:520,
 saveKey:'geometry.profile',saveVersion:1,upgradeMax:5,entryMetaMax:3
};
export const bi=(zh,en)=>[zh,en];
const rank=(...levels)=>levels;
const wp=(id,zh,en,z,e,color,emit,tags,levels)=>({id,category:'weapon',name:bi(zh,en),description:bi(z,e),color,components:{emit},tags,maxLevel:4,levels});
const ep=(id,zh,en,z,e,color,type,event,effect,levels)=>({id,category:'energy',name:bi(zh,en),description:bi(z,e),color,type,tags:['can_apply_status'],components:{effect},triggers:[event],maxLevel:4,levels});
const ap=(id,zh,en,z,e,key,levels,unit='%')=>({id,category:'attribute',name:bi(zh,en),description:bi(z,e),maxLevel:4,key,levels,unit});
export const weapons=[
 wp('pulse','脉冲弹','Pulse','直射弹；满级贯穿两次。','Straight shots; pierces twice at max rank.','#75e7ce','projectile',['projectile','can_split','can_pierce'],rank([20,.49,1,0],[24,.43,1,0],[28,.39,1,1],[32,.35,1,2])),
 wp('fan','扇射','Fan','发射扇形弹幕；满级五发贯穿弹。','Fan of shots; five piercing shots at max rank.','#efad74','fan',['projectile','can_split','can_pierce'],rank([10,.61,3,0],[13,.57,3,0],[14,.55,5,0],[17,.51,5,1])),
 wp('laser','激光','Laser','短时持续光束，可命中线上多个目标。','Brief sustained beam hits multiple aligned targets.','#e197fa','beam',['beam','persistent'],rank([11,.83,9,2],[14,.78,12,2],[16,.72,15,3],[19,.66,19,4])),
 wp('arc','电弧','Arc','随周围敌人跳跃，等级提升增加跳数与距离。','Jump between nearby foes; ranks improve reach and jumps.','#ffd174','chain',['chain'],rank([18,.84,2,102],[22,.78,3,115],[26,.72,4,128],[29,.66,5,140])),
 wp('drone','僚机','Drone','独立从两翼射击；三级增加第二台僚机。','Fires from the flanks; second drone at rank 3.','#83b5ff','summon',['summon','projectile','can_split'],rank([16,.51,1,0],[20,.46,1,0],[20,.43,2,0],[24,.38,2,1])),
 wp('orbit','环绕刃','Orbiters','环刃接触伤害；满级拥有三刃。','Contact damage by orbiting blades, up to three.','#a8eafa','orbit',['orbit','persistent','melee'],rank([18,.23,1,49],[23,.21,1,60],[25,.19,2,64],[29,.17,3,68])),
 wp('missile','导弹','Missile','追踪敌人，三级起提高齐射数量。','Homes toward foes; fires extra missiles at rank 3.','#fa9b96','homing',['projectile','can_split'],rank([29,.88,1,0],[35,.76,1,0],[28,.73,2,0],[33,.65,2,0])),
 wp('shock','冲击波','Shockwave','向周围释放范围冲击；等级提高半径。','Radial strike; increases in radius with rank.','#ffaa7f','area',['area','melee'],rank([35,.8,108,0],[44,.75,124,0],[50,.69,145,0],[61,.64,165,0])),
 wp('mine','地雷','Mine','部署后感应敌人；满级同时部署两枚。','Armed mine detonates near enemies; deploy two at max rank.','#fdb57a','mine',['area','persistent'],rank([45,1.03,65,1],[55,.94,78,1],[66,.88,86,1],[67,.83,94,2])),
 wp('boomerang','回旋刃','Boomerang','抛出后返回，去程与回程分别命中。','Hits on the outbound and return paths.','#6ee3b5','return',['projectile','can_split','can_pierce'],rank([21,.76,1,4],[28,.69,1,5],[31,.65,2,5],[37,.61,2,8])),
 wp('rail','轨道炮','Railgun','高速大威力贯穿，四级进一步增加贯穿。','High-speed piercing rounds; more pierce at max rank.','#c7b7ff','rail',['projectile','can_pierce'],rank([45,1.12,1,2],[54,1.05,1,3],[65,.94,1,4],[77,.86,1,6])),
 wp('field','能量场','Energy Field','在目标位置留下周期伤害区域。','Creates a persistent damage zone at the target.','#a79cff','field',['area','persistent'],rank([12,1.56,67,1.2],[15,1.47,75,1.45],[17,1.39,84,1.68],[21,1.32,98,1.85]))
];
export const energies=[
 ep('kinetic','动能','Kinetic','物理冲击与击退。','Physical impact and pushback.','#a8dbff','physical','OnHit','push',rank([18],[25],[34],[46])),
 ep('fire','火焰','Fire','命中引燃；提高燃烧伤害和持续时间。','Ignite foes; more burn damage and duration.','#ff906d','fire','OnHit','burn',rank([3,2],[5,2.5],[7,3],[10,3.3])),
 ep('frost','冰霜','Frost','减速；三级起反复命中可冻结。','Slow foes; repeated hits can freeze at rank 3.','#8fdefe','frost','OnHit','chill',rank([.22,1.6,0],[.31,2,0],[.39,2.3,4],[.48,2.7,3])),
 ep('lightning','雷电','Lightning','施加感电，短时间后向邻近目标传导。','Shock discharges into neighboring foes.','#ffe184','lightning','OnHit','shock',rank([5,1,65],[8,1,80],[10,2,94],[14,3,108])),
 ep('corrosion','腐蚀','Corrosion','削弱目标护甲并造成酸蚀伤害。','Weakens armor and deals acid damage.','#a0dc95','acid','OnHit','acid',rank([2,2,5],[3,2.5,8],[4,2.8,12],[7,3.2,17])),
 ep('poison','毒素','Poison','可叠加的持续伤害。','Stackable damage over time.','#b9dc75','poison','OnHit','poison',rank([2,2.4,2],[3,2.8,3],[4,3,4],[6,3.5,5])),
 ep('explosive','爆破','Explosive','击杀时爆炸，伤害附近敌人。','Kills trigger a blast in the surrounding area.','#ffb27a','fire','OnEnemyKilled','blast',rank([16,63],[23,73],[31,86],[40,99])),
 ep('stagger','震荡','Stagger','命中造成短暂失衡，降低敌人推进速度。','Briefly staggers and slows enemies.','#f6b7a2','physical','OnHit','stagger',rank([.35,.38],[.43,.46],[.53,.6],[.65,.73])),
 ep('void','虚空','Void','削弱目标有效护甲并附加伤害。','Ignores some armor and adds damage.','#c3a2ff','void','DamageProfile','pierceArmor',rank([.19,2],[.28,4],[.40,6],[.53,9])),
 ep('gravity','引力','Gravity','将邻近敌人拉向命中点。','Pulls nearby enemies toward the impact.','#aeb9ff','void','OnHit','pull',rank([10,70],[14,83],[18,96],[24,111])),
 ep('time','时序','Chrono','命中安排一次延迟结算。','Schedules a delayed follow-up hit.','#91d2fa','void','OnHit','delay',rank([.12,.8],[.17,.75],[.23,.67],[.31,.57])),
 ep('fission','裂变','Fission','命中释放次级伤害，可在兼容载体上分裂。','Follow-up hits; compatible projectiles split at higher ranks.','#f4a9dc','void','OnHit','split',rank([.10,1,65,0],[.15,2,75,0],[.18,2,86,1],[.22,3,100,1]))
];
export const attributes=[
 ap('power','火力','Power','提升所有伤害。','Increase all damage.','damage',[12,25,42,64]),
 ap('physical','物理强化','Physical','提升物理伤害。','Increase physical damage.','physical',[20,38,61,88]),
 ap('elemental','元素强化','Elemental','提升非物理伤害。','Increase nonphysical damage.','elemental',[18,35,57,80]),
 ap('precision','精准','Precision','提高暴击率。','Increase critical chance.','crit',[9,16,25,35]),
 ap('impact','重击','Heavy Strike','提高暴击伤害。','Increase critical damage.','critDamage',[30,58,93,130]),
 ap('luck','幸运','Luck','提高匹配当前构筑及较高价值货品的抽取权重。','Bias choices toward build-compatible and high-value stock.','luck',[15,30,48,70]),
 ap('tempo','超频','Overclock','提高攻击速度。','Increase attack speed.','rate',[13,27,43,61]),
 ap('speed','迅捷','Agility','提高移动速度。','Increase movement speed.','speed',[9,17,26,36]),
 ap('hull','坚韧','Resilience','提高最大生命；获得时补充新增生命。','Increase max health and restore the added amount.','health',[16,33,52,75],''),
 ap('regen','再生','Regeneration','持续恢复生命。','Regenerate health each second.','regen',[.7,1.4,2.2,3.3],'/s'),
 ap('armor','装甲','Armor','减免受到的伤害。','Reduce incoming damage.','armor',[7,15,25,38],''),
 ap('dodge','闪避','Dodge','概率躲避受到的伤害。','Chance to evade incoming damage.','dodge',[6,11,17,24]),
 ap('magnet','磁吸','Magnet','扩大资源拾取半径。','Increase pickup radius.','pickup',[21,44,73,108]),
 ap('area','扩散','Spread','扩大范围攻击和能量效果。','Increase weapon and energy area.','area',[12,25,41,60]),
 ap('study','学习','Learning','提高经验获取。','Increase experience gained.','xp',[13,27,43,62]),
 ap('gather','收集','Harvest','提高商店能量获取。','Increase shop energy gained.','income',[13,28,45,66]),
 ap('duration','延展','Extension','延长攻击实体或状态的效果时间。','Increase attack entity and status duration.','duration',[12,26,42,60]),
 ap('cooldown','冷却','Cooldown','按乘区减少基础攻击间隔。','Reduce attack intervals multiplicatively.','cooldown',[7,14,22,30]),
 ap('pierce','穿甲','Penetration','忽略一部分敌方护甲。','Ignore part of enemy armor.','pierce',[12,23,36,50]),
 ap('leech','吸血','Life Steal','有效伤害按比例恢复生命。','Recover health from effective damage.','leech',[1,1.8,2.7,4])
];
export const entries=[...weapons,...energies,...attributes];
export const registry=Object.fromEntries(entries.map(e=>[e.id,e]));
export const modes=[
 {id:'arena',name:bi('漫游竞技场','Wandering Arena'),desc:bi('二十波限时生存 · 无边地图','20 timed waves · roaming camera')},
 {id:'defense',name:bi('中继守线','Relay Defense'),desc:bi('二十波限时防守 · 守住中继','20 timed waves · hold the relay'),def:true},
 {id:'endless',name:bi('无限波次','Endless Waves'),desc:bi('限时清场 · 强度持续攀升','Timed waves · rising threat'),endless:true}
];
export const characters=[
 ['circle','圆形','Circle','pulse','kinetic','hull',0,'#75e7ce'],
 ['triangle','三角形','Triangle','fan','lightning','tempo',0,'#fac882'],
 ['square','正方形','Square','shock','stagger','armor',0,'#8db9ff'],
 ['diamond','菱形','Diamond','laser','void','precision',8,'#ff9fd9'],
 ['hex','六边形','Hexagon','drone','fire','area',10,'#fd9a8b'],
 ['ring','圆环','Ring','orbit','frost','speed',12,'#9bdcff'],
 ['star','星环','Star Ring','field','gravity','duration',14,'#d0a8ff']
].map(([id,zh,en,w,e,a,cost,color])=>({id,name:bi(zh,en),starting:[w,e,a],cost,color,shape:id}));
export const globalPerks=[
 {id:'health',name:bi('机体校准','Hull Tuning'),value:3,unit:'',cost:3},
 {id:'damage',name:bi('火力校准','Power Tuning'),value:.025,unit:'%',cost:4},
 {id:'pickup',name:bi('拾取校准','Pickup Tuning'),value:.04,unit:'%',cost:3}
];
export const typeColors={physical:'#b4dcff',fire:'#ff956d',frost:'#8fdefe',lightning:'#ffe184',acid:'#a0dc95',poison:'#b9dc75',void:'#c3a2ff'};
