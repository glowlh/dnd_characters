(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DndSheetEngine=api;})(globalThis,function(){
 'use strict';
 const ABILITIES={str:'Сила',dex:'Ловкость',con:'Телосложение',int:'Интеллект',wis:'Мудрость',cha:'Харизма'};
 const ABILITY_LABELS={str:'СИЛ',dex:'ЛОВ',con:'ТЕЛ',int:'ИНТ',wis:'МДР',cha:'ХАР'};
 const SKILLS={acrobatics:['Акробатика','dex'],investigation:['Анализ','int'],athletics:['Атлетика','str'],perception:['Восприятие','wis'],survival:['Выживание','wis'],performance:['Выступление','cha'],intimidation:['Запугивание','cha'],history:['История','int'],'sleight of hand':['Ловкость рук','dex'],arcana:['Магия','int'],medicine:['Медицина','wis'],deception:['Обман','cha'],nature:['Природа','int'],insight:['Проницательность','wis'],religion:['Религия','int'],stealth:['Скрытность','dex'],persuasion:['Убеждение','cha'],'animal handling':['Уход за животными','wis']};
 const CLASSES={
  'Бард':{kind:'bard',die:8,ability:'cha',prepared:[4,5],slots:[2,3],cantrips:2},
  'Изобретатель':{kind:'artificer',die:8,ability:'int',prepared:[2,3],slots:[2,2],cantrips:2},
  'Волшебник':{kind:'wizard',die:6,ability:'int',prepared:[4,5],slots:[2,3],cantrips:3},
  'Друид':{kind:'druid',die:8,ability:'wis',prepared:[4,5],slots:[2,3],cantrips:2},
  'Жрец':{kind:'cleric',die:8,ability:'wis',prepared:[4,5],slots:[2,3],cantrips:3},
  'Колдун':{kind:'warlock',die:8,ability:'cha',prepared:[2,3],slots:[1,2],cantrips:2},
  'Монах':{kind:'monk',die:8,ability:'wis',prepared:[0,0],slots:[0,0],cantrips:0},
  'Варвар':{kind:'barbarian',die:12,ability:'str',prepared:[0,0],slots:[0,0],cantrips:0},
  'Воин':{kind:'fighter',die:10,ability:'str',prepared:[0,0],slots:[0,0],cantrips:0}
 };
 const WEAPONS={dagger:{name:'Кинжал',hands:'одноручное',inventoryName:/кинжал(?:а|ы|ов)?|нож(?:а|и|ей)?/iu,dice:'1d4',ability:'finesse',proficient:true,range:'20/60 футов',type:'колющий'},musket:{name:'Мушкет',hands:'двуручное',dice:'1d12',ability:'dex',proficient:false,range:'40/120 футов',type:'колющий'},lightCrossbow:{name:'Лёгкий арбалет',hands:'двуручное',inventoryName:/л[её]гкий арбалет/iu,dice:'1d8',ability:'dex',proficient:true,range:'80/320 футов',type:'колющий'},quarterstaff:{name:'Боевой посох',hands:'универсальное, в одной или двух руках',inventoryName:/(?:боевой )?посох/iu,dice:'1d6',ability:'str',proficient:true,range:'-',type:'дробящий'},sickle:{name:'Серп',hands:'одноручное',dice:'1d4',ability:'str',proficient:true,range:'-',type:'рубящий'}};
 Object.assign(WEAPONS,{
  mace:{name:'Булава',hands:'одноручное',dice:'1d6',ability:'str',proficient:true,range:'-',type:'дробящий'},
  greataxe:{name:'Секира',hands:'двуручное',dice:'1d12',ability:'str',proficient:true,range:'-',type:'рубящий'},
  handaxe:{name:'Одноручный топор',hands:'одноручное',inventoryName:/одноручн(?:ый топор|ых топора|ых топоров)/iu,dice:'1d6',ability:'str',proficient:true,range:'20/60 футов',thrown:true,type:'рубящий'},
  flail:{name:'Цеп',hands:'одноручное',dice:'1d8',ability:'str',proficient:true,range:'-',type:'дробящий'},
  greatsword:{name:'Двуручный меч',hands:'двуручное',dice:'2d6',ability:'str',proficient:true,range:'-',type:'рубящий'},
  javelin:{name:'Метательное копьё',hands:'одноручное',inventoryName:/метательн(?:ое копь[её]|ых копий)/iu,dice:'1d6',ability:'str',proficient:true,range:'30/120 футов',thrown:true,type:'колющий'},
  spear:{name:'Копьё',hands:'универсальное, в одной или двух руках',inventoryName:/(?<!метательное )копь[её]/iu,dice:'1d6',ability:'str',proficient:true,range:'20/60 футов',thrown:true,type:'колющий'}
 });
 const mod=n=>Math.floor((n-10)/2),signed=n=>n>=0?'+'+n:String(n).replace('-','−');
 const value=x=>x?.value??'';
 const unique=a=>[...new Set(a.filter(Boolean))];
 const get=(o,path)=>path.split('.').reduce((v,k)=>v!=null&&Object.hasOwn(v,k)?v[k]:undefined,o);
 function normalize(s){return String(s).replace(/[кК](?=\d)/g,'d')
  .replace(/(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*(?:фут(?:ов|а)?|feet|foot)(?![а-яёa-z])/gi,(_,a,b)=>`${Number(a.replace(',','.'))/5}/${Number(b.replace(',','.'))/5} клет.`)
  .replace(/(\d+(?:[.,]\d+)?)\s*[-‑–]?\s*футов(ый|ого|ом|ым|ая|ой|ую|ое|ые|ых|ыми)(?![а-яё])/gi,(_,n,end)=>`${Number(n.replace(',','.'))/5}-клеточн${end}`)
  .replace(/(\d+(?:[.,]\d+)?)\s*(?:фут(?:ов|а|ах)?|feet|foot)(?![а-яёa-z])/gi,(_,n)=>`${Number(n.replace(',','.'))/5} клет.`);}
 function plain(node){if(!node)return '';if(node.type==='resource')return '';if(node.type==='text')return node.text||'';const s=(node.content||[]).map(plain).join('');return node.type==='paragraph'?s+'\n':s;}
 function parse(raw){
  const root=typeof raw==='string'?JSON.parse(raw.replace(/^\uFEFF/,'')):raw;
  const sheet=typeof root.data==='string'?JSON.parse(root.data):root.data||root;
  if(!sheet?.info||!sheet.stats)throw Error('Во входных данных нет info/stats персонажа.');
  const builder=root.dndBratislavaBuilder||{},fields=builder.fields||{},state=builder.state||{};
  for(const code of Object.keys(ABILITIES))if(!Number.isFinite(sheet.stats[code]?.score))throw Error('Нет числовой характеристики '+code);
  const name=value(sheet.name)||fields.characterName;if(!name)throw Error('Во входных данных нет имени персонажа.');
  return {root,sheet,fields,state,name};
 }
 function jsonField(text,fallback){if(!text)return fallback;try{return JSON.parse(text);}catch{throw Error('Некорректные данные в выборе класса.');}}
 const block=(title,...paragraphs)=>({title,paragraphs});
 const textBlock=(title,...text)=>({title,text});
 const table=(title,rows,header=[])=>({title,rows,header});
 function selectedFields(fields,prefix){return Object.keys(fields).filter(k=>new RegExp('^'+prefix+'\\d+$').test(k)).sort((a,b)=>Number(a.match(/\d+$/)[0])-Number(b.match(/\d+$/)[0])).map(k=>fields[k]).filter(Boolean);}
 function inventory(source){
  const {sheet:s,fields:f}=source;
  let text=plain(s.text?.equipment?.value?.data)||f.customClassEquipment||f.extraEquipment||'';
  const lines=unique(text.split(/\n|\\n/).map(x=>x.replace(/^\s*[-–]\s*/,'').trim()));
  return lines.filter((line,i)=>!line.startsWith('Предыстория:')||!lines.some((x,j)=>j<i&&x===line)).map(line=>line==='Выбранный инструмент'&&f.tool0?f.tool0:line);
 }
 function armor(source,stats,config){
  const text=inventory(source).join(' ').toLowerCase();
  const dex=stats.dex.mod;
  const rules=[[/прокл[её]панн.*кожан.*доспех/,12+dex],[/кожан.*доспех/,11+dex],[/кольчужная рубаха/,13+Math.min(2,dex)],[/чешуйчат|кираса/,14+Math.min(2,dex)],[/полулаты/,15+Math.min(2,dex)],[/кольчуга/,16],[/латы/,18]];
  const ac=rules.find(([re])=>re.test(text))?.[1]??10+dex+(value(source.sheet.info.charClass)==='Варвар'?stats.con.mod:value(source.sheet.info.charClass)==='Монах'&&!value(source.sheet.vitality?.shield)?stats.wis.mod:0);
  return ac+(value(source.sheet.vitality?.shield)?2:0)+(config.armorBonus||0);
 }
 function attacks(source,stats,pb,config,level,kind){
  const owned=inventory(source).join('\n');
  const rows=[];
  const owns = name => owned.toLowerCase().includes(name.toLowerCase());
  const bindings = (config.equipmentProfiles || []).filter(binding => owns(binding.match));
  const defaults = [
   ['mace', /булава/iu],
   ['greataxe', /секира/iu],
   ['handaxe', /одноручн(?:ый топор|ых топора|ых топоров)/iu],
   ['flail', /(?:^|[\s,;])цеп(?=$|[\s,;])/imu],
   ['greatsword', /двуручный меч/iu],
   ['javelin', /метательн(?:ое копь[её]|ых копий)/iu],
   ['spear', /(?:^|:\s*)копь[её](?=,|$)/imu],
   ['sickle', /(?:^|[\s,;])серп(?=$|[\s,;.])/iu],
   ['quarterstaff', /(?:^|[\s,;])посох/iu],
   ['dagger', /кинжал|(?:^|[\s,;])нож(?:$|[\s,;.])/iu],
   ['lightCrossbow', /л[её]гкий арбалет/iu],
  ];
  for (const [rule, pattern] of defaults) {
   if (!pattern.test(owned)) continue;
   const match = owned.match(pattern)[0].trim();
   if (!bindings.some(binding => binding.match.toLowerCase() === match.toLowerCase() ||
      binding.match.toLowerCase() === WEAPONS[rule].name.toLowerCase())) {
    bindings.push({match: WEAPONS[rule].name, rule});
   }
  }
  for(const binding of bindings){
   const rule=WEAPONS[binding.rule];if(!rule)throw Error('Неизвестный профиль оружия: '+binding.rule);
   const monkWeapon=kind==='monk'&&!['musket','lightCrossbow','flail','greatsword','greataxe'].includes(binding.rule);
   const ability=monkWeapon?'dex':rule.ability==='finesse'?(stats.dex.mod>=stats.str.mod?'dex':'str'):rule.ability;
   const repeating=kind==='artificer'&&level>=2&&jsonField(source.fields.classDecision2,[]).includes('Оружие повторного выстрела')&&jsonField(source.fields.classDecision1,[]).some(x=>x.scheme==='Оружие повторного выстрела'&&x.detail===binding.match);
   const martial=Boolean(value(source.sheet.prof?.['weapon-martial']));
   const proficient=binding.rule==='musket'&&martial?true:binding.proficient??rule.proficient,magic=Math.max(binding.magicBonus||0,repeating?1:0),m=stats[ability].mod;
   const attackFormula=`d20 + ${ABILITY_LABELS[ability]} (${signed(m)}) + НАВ (${signed(proficient?pb:0)})${magic?' + МАГ ('+signed(magic)+')':''}`;
   const attackType=rule.range==='-'?'Ближняя':binding.rule==='dagger'||rule.thrown?'Ближняя; метание '+normalize(rule.range):'Дальнобойная ('+normalize(rule.range)+')';
   rows.push({name:binding.match,rule:binding.rule,ability,proficient,attack:m+(proficient?pb:0)+magic,attackFormula,damage:(monkWeapon&&['1d4','1d6'].includes(rule.dice)?'1d6':rule.dice)+(m+magic?signed(m+magic):''),type:rule.type,range:normalize(rule.range),attackType});
  }
  for(const w of source.sheet.weaponsList||[]){const name=value(w.name);if(!name||!owns(name)||rows.some(r=>r.name.toLowerCase()===name.toLowerCase())||/кинжал|л[её]гкий арбалет/i.test(name))continue;
   const binding=(config.equipmentProfiles||[]).find(x=>x.match===name);if(binding)continue;
   throw Error('Нужен профиль оружия для '+name+'; кэшированные mod/dmg не используются как расчёт.');
  }
  if(kind==='monk'){const m=stats.dex.mod;rows.push({name:'Безоружный удар',rule:'unarmed',ability:'dex',proficient:true,attack:m+pb,attackFormula:'d20 + ЛОВ ('+signed(m)+') + НАВ ('+signed(pb)+')',damage:'1d6'+(m?signed(m):''),type:'дробящий',range:'-',attackType:'Ближняя'});}
  return rows;
 }
 function context(source,config,level,spells){
  const {sheet:s,fields:f,state}=source;
  const className=value(s.info.charClass)||f.className;
  const profile=CLASSES[className]||config.classProfiles?.[className];
  if(!profile||!profile.die||!profile.ability||!profile.prepared?.length)throw Error('Добавьте проверенный профиль класса '+className+' в правила, не готовые данные персонажа.');
  if(String(source.root.edition||config.rulesEdition||'2024')!=='2024')throw Error('Встроенные профили рассчитаны для 2024; нужен отдельный профиль редакции 2014.');
  if(level<1||level>2)throw Error('Сейчас поддерживаются уровни 1 и 2.');
  const stats=Object.fromEntries(Object.entries(ABILITIES).map(([code,name])=>[code,{code,name,score:s.stats[code].score,mod:mod(s.stats[code].score),signed:signed(mod(s.stats[code].score))}]));
  const pb=2+Math.floor((level-1)/4);
  const species=value(s.info.race)||f.race,rock=species==='Гном'&&/скальн/i.test(f.subrace||f.gnomeLineageUI||'');
  const featText=plain(s.text?.feats?.value?.data);
  const alert=(species==='Человек'&&f.humanOriginFeat==='Бдительный')||/^Бдительный\s*:/im.test(featText);
  const expertise=unique([...selectedFields(f,'expertise'),...Object.entries(s.skills||{}).filter(([,x])=>x.isProf===2).map(([key])=>SKILLS[key]?.[0])]);
  const scholar=profile.kind==='wizard'?(config.wizardScholar||null):null;
  const druid=profile.kind==='druid';
  const magician=druid&&f.classDecision0==='Ведун';
  const natureBonus=magician?Math.max(1,stats.wis.mod):0;
  const cleric=profile.kind==='cleric';
  if(cleric&&!['Чудотворец','Защитник'].includes(f.classDecision0))throw Error('Выберите божественный орден жреца: Чудотворец или Защитник.');
  const thaumaturge=cleric&&f.classDecision0==='Чудотворец';
  const divineBonus=thaumaturge?Math.max(1,stats.wis.mod):0;
  const originMagic=druid?state.originMagic?.background:null;
  const originCantrips=unique((originMagic?.cantrips||[]).map(key=>config.cantripReplacements?.[key]??key));
  const halfElfSkills=species==='Полуэльф'?(config.halfElfSkills||selectedFields(f,'speciesSkill').map(name=>Object.keys(SKILLS).find(key=>SKILLS[key][0]===name))):[];
  if(species==='Полуэльф'&&(halfElfSkills.length!==2||new Set(halfElfSkills).size!==2||halfElfSkills.some(key=>!SKILLS[key]||s.skills?.[key]?.isProf)))throw Error('Для полуэльфа выберите два дополнительных навыка без повторов в halfElfSkills.');
  const skills=Object.fromEntries(Object.entries(SKILLS).map(([key,[name,defaultAbility]])=>{
   const skill=s.skills?.[key]||{},ability=skill.baseStat||defaultAbility;
   const prof=!!skill.isProf||halfElfSkills.includes(key),expert=profile.kind==='bard'?level>=2&&expertise.includes(name):profile.kind==='wizard'?level>=2&&name===scholar:skill.isProf===2;
   const bonus=prof?(expert?pb*2:pb):profile.kind==='bard'&&level>=2?Math.floor(pb/2):0;
   const total=stats[ability].mod+bonus+(['arcana','nature'].includes(key)?natureBonus:0)+(['arcana','religion'].includes(key)?divineBonus:0);
   return [key,{key,name,ability,proficient:prof,expert,total,signed:signed(total)}];
  }));
  if(profile.kind==='wizard'&&level>=2&&(!scholar||!Object.values(skills).find(x=>x.name===scholar)?.proficient))throw Error('Для 2-го уровня волшебника задайте wizardScholar - навык экспертизы «Учёного» из числа освоенных.');
  if(profile.kind==='bard'&&level>=2&&expertise.length!==2)throw Error('Для 2-го уровня барда выберите два навыка компетентности в JSON или настройках.');
  if(profile.kind==='bard'&&level>=2&&expertise.some(name=>!Object.values(skills).find(x=>x.name===name)?.proficient))throw Error('Компетентность требует владения выбранным навыком.');
  const spellState=state.spells;
  const keyForId=id=>Object.keys(spells).find(k=>spells[k].id===id);
  const cards=(source.root.spells?.prepared||[]).map(keyForId);
  if(!spellState&&cards.some(k=>!k))throw Error('Не удалось разрешить ID заклинаний в справочнике.');
  const inherent=unique([...(rock?['mending','prestidigitation']:[]),...(profile.kind==='artificer'?['mending']:[])]);
  const chosenCantrips=spellState?.cantrips||cards.filter(k=>spells[k]?.level===0&&!inherent.includes(k));
  const cantrips=unique([...chosenCantrips.map(k=>config.cantripReplacements?.[k]??k),...inherent]);
  const currentPrepared=unique(spellState?.prepared||cards.filter(k=>spells[k]?.level>0));
  const extra=config.level2Spell;
  if(currentPrepared.length>profile.prepared[0]&&(!extra||!currentPrepared.includes(extra)))throw Error('Укажите выбранное заклинание второго уровня в level2Spell.');
  const prepared=level===1?currentPrepared.filter(k=>k!==extra):unique([...currentPrepared,...(extra?[extra]:[])]);
  if(prepared.length!==profile.prepared[level-1])throw Error('Число подготовленных заклинаний не соответствует уровню '+level+'; проверьте выборы.');
  const spellbook=profile.kind==='wizard'?unique(spellState?.spellbook??(source.root.spells?.book||[]).map(id=>keyForId(id)??id)):[];
  for(const key of [...cantrips,...prepared,...spellbook,...originCantrips,...(originMagic?.spell?[originMagic.spell]:[]),...(druid?['speak-with-animals']:[])])if(!spells[key])throw Error('Нет полного описания '+key+' в справочнике.');
  if(druid&&cantrips.length!==profile.cantrips+Number(magician))throw Error('Проверьте число заговоров друида и выбранный первобытный орден.');
  if(cleric&&cantrips.length!==profile.cantrips+Number(thaumaturge))throw Error('Проверьте число заговоров жреца и божественный орден.');
  const invocationRules=['eldritch-mind','agonizing-blast','repelling-blast'];
  const invocations=profile.kind==='warlock'?unique([...(state.invocations||[]),...(level>=2?config.level2Invocations||[]:[])]):[];
  if(profile.kind==='warlock'&&(cantrips.length!==2||invocations.length!==(level===1?1:3)||invocations.some(key=>!invocationRules.includes(key))||(level===1&&invocations.some(key=>key!=='eldritch-mind'))||(invocations.some(key=>key!=='eldritch-mind')&&!cantrips.includes('eldritch-blast'))))throw Error('Проверьте заговоры и воззвания колдуна: реализованы Потусторонний разум и усиления Мистического заряда со 2-го уровня.');
  const spellmod=stats[profile.ability].mod;
  const standardSpeedSpecies=['Гном','Дварф','Дварф (Дворф)','Дворф','Халфлинг (Полурослик)','Халфлинг','Полурослик','Человек','Эльф','Драконорождённый','Полуэльф'];
  const woodElf=species==='Эльф'&&[f.subrace,f.elfLineageUI].includes('Лесной эльф');
  const baseSpeed=woodElf?35:standardSpeedSpecies.includes(species)?30:Number(value(s.vitality?.speed)||30);
  const speed=(config.speedFeet??baseSpeed)+(profile.kind==='monk'&&level>=2?10:0),equipment=inventory(source);
  if(profile.kind==='monk'&&(value(s.vitality?.shield)||equipment.some(line=>/доспех|кольчуга|латы/i.test(line))))throw Error('Для монаха в доспехах или со щитом нужна отдельная проверка отключённых боевых искусств и движения.');
  const sizeRules=[{code:'tiny',name:'Крошечный',factor:7.5},{code:'small',name:'Маленький',factor:15},{code:'medium',name:'Средний',factor:15},{code:'large',name:'Большой',factor:30},{code:'huge',name:'Огромный',factor:60},{code:'gargantuan',name:'Громадный',factor:120}];
  const sizeCode=String(value(s.info.size)||'medium').toLowerCase(),sizeIndex=sizeRules.findIndex(rule=>rule.code===sizeCode);
  if(sizeIndex<0)throw Error('Неподдерживаемый размер персонажа: '+sizeCode);
  const actualSize=sizeRules[sizeIndex],effectiveSize=sizeRules[Math.min(sizeRules.length-1,sizeIndex+(species==='Голиаф'?1:0))];
  const carryingCapacity={strength:stats.str.score,size:actualSize.name,effectiveSize:effectiveSize.name,poundsPerStrength:effectiveSize.factor,maxWeightLb:stats.str.score*effectiveSize.factor,appliesTo:'обычный облик',traits:species==='Голиаф'?['Мощное телосложение']:[],source:'https://www.dndbeyond.com/sources/dnd/br-2024/rules-glossary#CarryingCapacity'};
  const vitality={hpMax:profile.die+stats.con.mod+(level-1)*Math.max(1,Math.floor(profile.die/2)+1+stats.con.mod),hitDice:level+'d'+profile.die,hitDie:profile.die,temp:Number(value(s.vitality?.['hp-temp'])||0)};
   const weaponRows=attacks(source,stats,pb,config,level,profile.kind);
  const coinNames={cp:'мм',sp:'см',ep:'эм',gp:'зм',pp:'пм'};
  const weakness=f.characterWeakness||plain(s.text?.['notes-2']?.value?.data);
  const effectStart=config.weaknessEffectStart?weakness.indexOf(config.weaknessEffectStart):-1;
  const weaknessEffect=config.weaknessEffect??(effectStart>=0?weakness.slice(effectStart).trim():'');
  return {identity:{name:source.name,className,species,lineage:f.subrace||'',background:value(s.info.background)||f.background||'',playerName:value(s.info.playerName),size:actualSize.name},level,profile,abilities:stats,pb,skills,expertise,carryingCapacity,
   movement:{feet:speed,cells:speed/5,boostedCells:(speed+10)/5},combat:{ac:armor(source,stats,config),initiative:signed(stats.dex.mod+(alert?pb:0)),passivePerception:10+skills.perception.total,darkvisionCells:Number(value(s.vitality?.darkvision)||0)/5},vitality,
   spellcasting:{ability:ABILITIES[profile.ability],mod:spellmod,modSigned:signed(spellmod),dc:['fighter','barbarian','monk'].includes(profile.kind)?null:8+pb+spellmod,attack:pb+spellmod,attackSigned:signed(pb+spellmod),slots:profile.slots[level-1],cantrips,prepared,spellbook},
   resources:{inspiration:Math.max(1,stats.cha.mod),tinkering:Math.max(1,stats.int.mod),...(species==='Шифтер (Зверолюд)'?{shiftingTemp:2*pb}:{}),...(druid&&level===2?{wildShape:2}:{})},
   ...(profile.kind==='monk'?{monk:{focus:level>=2?level:0,die:'1d6',dc:8+pb+stats.wis.mod,grappleDc:8+pb+stats.dex.mod,dashCells:2*speed/5}}:{}),
   ...(profile.kind==='barbarian'?{barbarian:{rages:2,rageDamage:2}}:{}),
   ...(cleric?{cleric:{thaumaturge,divineBonus,channelDivinity:level>=2?2:0}}:{}),
   ...(profile.kind==='warlock'?{warlock:{invocations,slotLevel:1,cunning:level>=2?1:0,cunningRecovery:Math.ceil(profile.slots[level-1]/2)}}:{}),
   ...(species==='Драконорождённый'?{dragonborn:dragonbornRules(f.subrace||f.genericLineageUI,stats,pb)}:{}),
   ...(druid?{druid:{magician,natureBonus,forms:state.wildShapeForms||[],originCantrips,originSpell:originMagic?.spell,originAbility:ABILITIES[originMagic?.ability],originMod:stats[originMagic?.ability]?.mod,originDc:8+pb+(stats[originMagic?.ability]?.mod??0),originAttackSigned:signed(pb+(stats[originMagic?.ability]?.mod??0))}}:{}),
   narrative:{hook:f.characterHook||plain(s.text?.['notes-1']?.value?.data),reason:f.characterReason||plain(s.text?.quests?.value?.data),past:f.characterPast||plain(s.text?.background?.value?.data),weakness:effectStart>=0?weakness.slice(0,effectStart).trim():weakness,weaknessEffect,appearance:f.appearance||plain(s.text?.appearance?.value?.data)},
   equipment,weaponRows,weaponProficiencies:profile.kind==='monk'?[['Простое оружие',true],['Воинское оружие со свойством «лёгкое»',true]]:[['Простое оружие',Boolean(value(s.prof?.['weapon-simple']))],['Воинское оружие',Boolean(value(s.prof?.['weapon-martial']))||(cleric&&!thaumaturge)]],coins:Object.entries(coinNames).map(([key,label])=>[label,Number(config.startingCoins?.[key]??value(s.coins?.[key]))]),proficiencies:Object.entries(config.languageReplacements||{}).reduce((text,[from,to])=>text.replaceAll(from,to),plain(s.text?.prof?.value?.data)),
   materials:{identifyNote:equipment.some(x=>/жемчуж/i.test(x))?'Проверьте, что записанная жемчужина стоит не менее 100 зм.':'В записанном инвентаре нет жемчужины для этого заклинания.'},
   selections:{speciesSkills:selectedFields(f,'speciesSkill').join(', '),skilled:selectedFields(f,'originSkilled').map(x=>x.replace(/^skill:/,'')).join(', '),tools:selectedFields(f,'tool'),backgroundBonuses:Object.entries(state.backgroundBonuses||{}).filter(([,n])=>n).map(([k,n])=>ABILITIES[k]+' '+signed(n)).join(', '),plans:jsonField(f.classDecision1,[]),active:jsonField(f.classDecision2,[])},rock,
   feats:{skilled:/Одар[её]нный/i.test(featText),crafter:/Мастеровой/i.test(featText),lucky:/Везучий/i.test(featText),alert},
   items:{repeating:{attack:signed(stats.dex.mod+(weaponRows.find(w=>w.rule==='musket')?.proficient?pb:0)+1),damage:'1d12'+signed(stats.dex.mod+1)}}};
 }
 function components(text){const names={В:'Вербальный',V:'Вербальный',С:'Соматический',S:'Соматический',М:'Материальный',M:'Материальный'};return String(text||'').replace(/(?<![a-zа-яё])([ВСМVSM])(?=\s*(?:,|\(|$))/gi,token=>names[token.toUpperCase()]||token);}
 function pluralTurns(n){const mod10=n%10,mod100=n%100;return mod10===1&&mod100!==11?'ход':mod10>=2&&mod10<=4&&(mod100<12||mod100>14)?'хода':'ходов';}
 function withTurns(text){
  // 1 ход = 6 секунд (PHB, раунды и ходы): 1 минута = 10 ходов, 1 час = 600 ходов. Свыше часа - только время.
  return String(text).replace(/(\d+(?:[.,]\d+)?)\s*(минут(?:а|ы|у)?|час(?:а|ов|е)?|раунд(?:а|ов|е)?)(?![а-яё])/g,(full,n,unit)=>{
   const value=Number(n.replace(',','.'));
   if(/час/.test(unit)&&value>1)return full;
   const turns=/минут/.test(unit)?value*10:/час/.test(unit)?value*600:value;
   return `${full} (${turns} ${pluralTurns(turns)})`;
  });
 }
 const turnAware=b=>({...b,paragraphs:(b.paragraphs||[]).map(withTurns),text:(b.text||[]).map(withTurns)});
 function actionLabel(sp){const t=String(sp.castingTime||'');if(t.startsWith('Действие'))return 'Основное действие';if(t.startsWith('Бонусное действие'))return 'Бонусное действие';if(t.startsWith('Реакция'))return 'Реакция';return 'Вне боя';}
 function isRitual(sp){return /ритуал/i.test(sp.castingTime)||/ритуал/i.test(sp.school);}
 function costLabel(sp){
  if(sp.level===0)return 'бесплатно';
  return 'ячейка '+sp.level+'-го уровня'+(isRitual(sp)?' или ритуал (без ячейки)':'');
 }
 function costMark(sp){
  if(sp.level===0)return 'бесплатно';
  return isRitual(sp)?'ячейка · ритуал':'ячейка';
 }
 function spellBlock(key,catalog,freeCasting=false,ctx=null){
  let sp=catalog[key];
  if(key==='eldritch-blast'&&ctx?.warlock?.invocations.includes('agonizing-blast'))sp={...sp,body:sp.body.replace('<b>1d10</b>','<b>1d10 + {{abilities.cha.mod}}</b>').replace('На 1-м уровне ХАР к урону не добавляется.','ХАР от Мучительного взрыва уже включена.')};
  const duration=String(sp.duration||''),concentrationTag=/^Концентрация(?:\s*[,;:]\s*|\s+|$)/i;
  return {title:sp.name,cost:freeCasting?'без ячейки':costMark(sp),paragraphs:[`<b>Концентрация:</b> ${concentrationTag.test(duration)?'да':'нет'}<br><b>${actionLabel(sp)} · ${freeCasting?'без ячейки':costLabel(sp)}.</b> ${sp.level===0?'Заговор':'Уровень '+sp.level} · ${sp.school}<br><b>Сотворение:</b> ${sp.castingTime} · <b>Дистанция:</b> ${sp.range}<br><b>Компоненты:</b> ${components(sp.components)}<br><b>Длительность:</b> ${withTurns(duration.replace(concentrationTag,''))}`,...sp.body.matchAll(/<p>(.*?)<\/p>/gs)].map(x=>Array.isArray(x)?x[1]:x)};
 }
 function summaryOf(sp,dc){
  if(sp.summary)return sp.summary.replaceAll('{{spellcasting.dc}}',String(dc));
  const text=String(sp.body||'').replaceAll('{{spellcasting.dc}}',String(dc)).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  return text.length>90?text.slice(0,90).replace(/\s\S*$/,'')+'…':text;
 }
 function equipmentItems(c,catalog,config={}){
  const norm=text=>String(text).toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ').replace(/[.;]+$/,'').trim();
  const rules=Object.entries(catalog.items||{}),items=new Map();
  const game=config.gamingSet||c.selections.tools.find(name=>/^(?:карты|игральные карты|драконьи шахматы|кости|игральные кости|ставка тр[её]х драконов)$/i.test(name));
  function add(raw,pack=''){
   let name=raw.trim(),quantity=1;if(!name)return;
   const annotated=name.match(/\(([0-9]+(?:[.,][0-9]+)?)\s*(зм|см|мм)\)/i);
   const explicitPrice=annotated?Math.round(Number(annotated[1].replace(',','.'))*({зм:100,см:10,мм:1}[annotated[2].toLowerCase()])):null;
   if(annotated)name=name.replace(annotated[0],'').trim();
   const leading=name.match(/^(\d+)\s+/);if(leading){quantity=Number(leading[1]);name=name.slice(leading[0].length);}
   const food=name.match(/^рацион(?:ы|ов)? на (\d+) дн(?:ей|я)?$/i);if(food){quantity*=Number(food[1]);name='Рационы';}
   if(!Number.isInteger(quantity)||quantity<1)throw Error('Некорректное количество снаряжения: '+raw);
   if(norm(name)==='игровой набор'&&game)name=game;
   if(/исследователя подземелий/i.test(pack)&&/^крюк(?:и|ов)?$/i.test(name))name='Скальный крюк';
   const match=rules.find(([,rule])=>norm(rule.name)===norm(name)||(rule.aliases||[]).some(pattern=>new RegExp(pattern.replaceAll('ё','е'),'iu').test(norm(name))));
   const [id,rule]=match||['custom:'+norm(name),{name:name.charAt(0).toUpperCase()+name.slice(1),priceCp:null,weightLb:null,source:'export'}];
   const priceCp=explicitPrice!==null&&quantity===1?explicitPrice:rule.priceCp;
   const key=id+'|'+priceCp;
   if(!items.has(key))items.set(key,{id,name:rule.name,quantity:0,unitPriceCp:priceCp,unitWeightLb:rule.weightLb,priceRangeCp:rule.priceRangeCp||null,weaponRule:rule.weaponRule||null,hands:rule.hands||null,quantityStyle:rule.quantityStyle||null,source:rule.source,from:[]});
   const item=items.get(key);item.quantity+=quantity;item.from.push({text:raw,pack:pack||null,quantity});
  }
  for(const line of c.equipment)for(let part of line.split(';')){
   part=part.trim().replace(/^(?:Предыстория|Личное):\s*/i,'');
   const pack=part.match(/^(Набор (?:уч[её]ного|артиста|исследователя подземелий|путешественника)):\s*(.+)$/i);
   if(pack){for(const item of pack[2].split(','))add(item,pack[1]);}else for(const item of part.split(','))add(item);
  }
  return [...items.values()].map(item=>({...item,priceCp:item.unitPriceCp===null?null:Math.round(item.unitPriceCp*item.quantity),weightLb:item.unitWeightLb===null?null:Math.round(item.unitWeightLb*item.quantity*1000)/1000}));
 }
 function equipmentTable(c){
  const number=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:3}).format(n);
  const money=cp=>cp===null?'—':cp%100===0?number(cp/100)+' зм':cp%10===0?number(cp/10)+' см':number(cp)+' мм';
  const rows=c.equipmentItems.map(item=>{
   let name=item.quantityStyle==='days'?'Рационы ('+item.quantity+' дн.)':item.name+(item.quantity>1?' ×'+item.quantity:'');
   if(item.hands)name+=' ('+item.hands+')';
   else if(item.weaponRule){const hands=WEAPONS[item.weaponRule].hands;name+=' ('+(hands==='двуручное'?'2':hands.startsWith('универсальное')?'1/2':'1')+')';}
   const price=item.priceCp===null&&item.priceRangeCp?item.priceRangeCp.map(cp=>money(cp*item.quantity)).join('–'):money(item.priceCp);
   return [name,price,item.weightLb===null?'—':number(item.weightLb)];
  });
  const coins='Деньги на старте: '+(c.coins.filter(([,amount])=>amount!==0).map(([label,amount])=>amount+' '+label).join(', ')||'0 зм')+'.';
  return {...table('Снаряжение',rows,['Название','Цена','Вес, фунты']),kind:'equipment',items:c.equipmentItems,carryingCapacity:c.carryingCapacity,paragraphs:['<b>Максимальная грузоподъёмность: '+number(c.carryingCapacity.maxWeightLb)+' фунтов.</b>','Цена и вес — за всё указанное количество. Содержимое наборов учтено отдельными строками.'],afterTable:[coins,'Цены базовые, без скидки за набор. Прочерк — точное значение не указано.']};
 }
 function mainPages(ctx,source,config,catalog){
  const c=ctx,kind=c.profile.kind;
  let classFeature=kind==='druid'?block('Первобытный орден · '+(c.druid.magician?'Ведун':'Хранитель'),c.druid.magician?'<b>Пассивно · без затрат.</b> Один дополнительный заговор друида. К проверкам Интеллекта (Магия или Природа) добавляется модификатор Мудрости (минимум +1). Прибавка уже включена в таблицу навыков.':'<b>Пассивно · без затрат.</b> Владение воинским оружием и средними доспехами.'):turnAware({...((kind==='bard')?block('Бардовское вдохновение','<b>Бонусное действие · тратит 1 использование из {{resources.inspiration}} за долгий отдых.</b> Другое существо в пределах 60 футов, которое видит или слышит вас, получает кость d6 на 1 час. У существа одновременно может быть только одна такая кость.','В течение этого часа после провала проверки характеристики, броска атаки или спасброска существо может бросить d6 и прибавить результат к броску d20. Кость расходуется при броске.'):(kind==='wizard')?block('Знаток ритуалов','<b>Пассивно · без затрат.</b> Ритуальные заклинания можно сотворять ритуалом из книги заклинаний, даже если они не подготовлены; во время сотворения читайте их из книги.'):block('Магия вещей','<b>Основное действие (действие Магия) · тратит 1 использование из {{resources.tinkering}} за долгий отдых.</b> Инструменты ремонтника в руке. Создайте один разрешённый обычный предмет в свободном месте в пределах 5 футов. Он существует до вашего следующего долгого отдыха.','Блок и лебёдка, кувшин, свеча, бумага, лампа, сеть, ведро, леска, спальник, верёвка, ломик, бутылка, шипы, лопата, трутница, калтропы, масло, факел, кандалы, металлические шарики, флакон, колокольчик, мешок, фляга, корзина, одеяло, шест, кошель, капкан, крюк-кошка, пергамент.')),cost:kind==='wizard'?null:'использование'});
  let spellUsage={...block('Использование заклинаний','<b>{{spellcasting.ability}} (модификатор {{spellcasting.modSigned}}) · Сл {{spellcasting.dc}} · атака d20 {{spellcasting.attackSigned}}.</b> Ячейки восстанавливаются после долгого отдыха. Список подготовленных заклинаний после отдыха остаётся прежним. Заговоры ячеек не расходуют.','<b>Вне боя ритуал отыгрывается практически мгновенно.</b> За столом ожидание пропускается, а в игровом мире проходит указанное время сотворения.',kind==='bard'?'Музыкальный инструмент служит фокусировкой заклинаний барда. При повышении уровня можно заменить один подготовленный спелл и один заговор на допустимые.':kind==='wizard'?'Магическая фокусировка заменяет недорогие материальные компоненты; материалы с указанной стоимостью и расходуемые - нет.':kind==='druid'?'Друидическая фокусировка заменяет недорогие материальные компоненты. Подготовленное заклинание с пометкой «Ритуал» можно сотворить без ячейки, добавив 10 минут к обычному времени сотворения. При получении уровня друида можно заменить один заговор друида другим из его списка.':'Держите в руке воровские инструменты, инструменты ремонтника или освоенные ремесленные инструменты: это обязательная материальная фокусировка классовых заклинаний. Дорогие и расходуемые материалы всё равно нужны. После долгого отдыха можно заменить один классовый заговор.','<b>Компоненты:</b> Вербальный - произнесение магических слов; Соматический - жесты рукой; Материальный - указанный предмет или допустимая фокусировка. Нужны все перечисленные; материалы с указанной стоимостью и расходуемые фокусировкой не заменяются.'),summary:true};
  if(kind==='cleric')classFeature=block('Божественный орден · '+(c.cleric.thaumaturge?'Чудотворец':'Защитник'),c.cleric.thaumaturge?'<b>Пассивное · бесплатно.</b> Дополнительный заговор жреца. Прибавка МДР (минимум +1) к проверкам ИНТ (Магия и Религия) уже учтена в навыках.':'<b>Пассивное · бесплатно.</b> Владение воинским оружием и тяжёлыми доспехами.');
  if(kind==='warlock')classFeature=block('Таинственные воззвания · Потусторонний разум','<b>Пассивное · бесплатно.</b> Преимущество на спасброски ТЕЛ для удержания концентрации. На 1-м уровне выбрано одно воззвание; дополнительные появляются со 2-го.');
  if(['cleric','warlock'].includes(kind))spellUsage={...block('Использование заклинаний',
   '<b>{{spellcasting.ability}} · Сл {{spellcasting.dc}} · атака d20 {{spellcasting.attackSigned}}.</b> Заговоры бесплатны. На сотворение можно потратить максимум одну ячейку за ход. Одновременно поддерживается одна концентрация.',
   kind==='warlock'?'Магия договора: {{spellcasting.slots}} ячейка(и) 1-го уровня. Ячейки восстанавливаются после долгого отдыха. Список подготовленных заклинаний в этой кампании остаётся прежним. Магическая сфера служит фокусировкой.':'Ячейки восстанавливаются после долгого отдыха. Список подготовленных заклинаний в этой кампании остаётся прежним. Священный символ служит фокусировкой.',
   '<b>Компоненты:</b> Вербальный — магические слова; Соматический — жесты свободной рукой; Материальный — предмет или фокусировка. Рукой с материальным компонентом можно выполнять соматический. Дорогие и расходуемые материалы фокусировкой не заменяются.',
   'Подготовленное ритуальное заклинание можно сотворить без ячейки, добавив 10 минут ко времени сотворения. Вне боя ожидание за столом пропускается, но в игровом мире время проходит.'),summary:true};
  const species=c.identity.species==='Халфлинг (Полурослик)'?block('Полурослик',
   '<b>Храбрость.</b> Преимущество на спасброски, чтобы избежать состояния «Испуганный» или прекратить его.',
   '<b>Проворство.</b> Можно пройти через пространство существа на одну категорию размера крупнее вас. Останавливаться в его пространстве нельзя.',
   '<b>Удача.</b> Если на d20 выпала 1 при проверке характеристики, броске атаки или спасброске, можно один раз перебросить кость. Используйте новый результат, даже если снова выпала 1.',
   '<b>Природная скрытность.</b> Можно совершить действие «Засада», даже если вас заслоняет только существо хотя бы на одну категорию размера крупнее вас.'
  ):c.identity.species==='Шифтер (Зверолюд)'&&c.identity.lineage==='Быстроноги'?shifterBlock():c.identity.species==='Человек'?block('Человек',
   '<b>Находчивый.</b> После долгого отдыха получаете Героическое вдохновение. Потратьте его сразу после броска любой кости, чтобы перебросить её и использовать новый результат. Если вдохновение уже есть, новое можно передать другому персонажу игрока, у которого его нет.',
   '<b>Умелый.</b> Одно дополнительное владение навыком.',
   '<b>Гибкий.</b> Дополнительная черта происхождения.'
  ):turnAware(c.rock?block('Скальный гном','<b>Тёмное зрение</b> (число - в боевых показателях): в тусклом свете видите как при ярком, в темноте - как при тусклом, оттенками серого.','<b>Гномья хитрость:</b> преимущество на все спасброски Интеллекта, Мудрости и Харизмы.','<b>Заводное устройство:</b> 10 минут сотворения Фокусов, Крошечное устройство с КД 5 и 1 хитом. Выберите один конкретный эффект Фокусов. Любое существо активирует его бонусным действием с касанием. Не более трёх устройств одновременно; каждое распадается через 8 часов либо при разборке касанием с действием Использование.'):c.identity.species==='Ченжлинг'?block('Ченжлинг','Тип - Фея. <b>Перевёртыш - действие.</b> Измените внешность и голос, включая окраску, пол, волосы, рост, вес и размер между Маленьким и Средним. Можно выглядеть представителем другого вида, но остальные игровые показатели не меняются. Нельзя копировать личность, которую вы никогда не видели. Расположение конечностей должно остаться примерно тем же; одежда и снаряжение не меняются.','Преимущество на проверки Харизмы в изменённом облике; облик сохраняется до возвращения в истинный действием. Использована версия из Eberron: Forge of the Artificer.'):c.identity.species==='Эльф'?block('Высший эльф','Тип - Фея. <b>Тёмное зрение</b> (число - в боевых показателях): в тусклом свете видите как при ярком, в темноте - как при тусклом, оттенками серого. <b>Наследие фей:</b> преимущество на спасброски, чтобы избежать состояния «Очарованный» или прекратить его действие.','<b>Транс:</b> обычный сон не требуется, магия не может усыпить. Долгий отдых можно завершить за 4 часа медитации, оставаясь в сознании.','<b>Врождённая магия высшего эльфа:</b> известен один заговор из списка волшебника (включён в книгу заклинаний); заклинательная характеристика - Интеллект.'):c.identity.species==='Полуэльф'?block('Полуэльф','<b>Тип:</b> Гуманоид. <b>Тёмное зрение:</b> в пределах {{combat.darkvisionCells}} клет. в тусклом свете видите как при ярком, в темноте — как при тусклом, оттенками серого.','<b>Наследие фей:</b> преимущество на спасброски против очарования; магия не может погрузить вас в сон.'):c.dragonborn?block('Драконорождённый','<b>Тип:</b> Гуманоид. <b>Драконье наследие:</b> {{dragonborn.ancestry}}.','<b>Сопротивление урону.</b> Получаемый урон <i>{{dragonborn.damage}}</i> уменьшается вдвое с округлением вниз.','<b>Тёмное зрение:</b> в пределах {{combat.darkvisionCells}} клет. в тусклом свете видите как при ярком, в темноте — как при тусклом, оттенками серого.'):textBlock('Способности вида',plain(source.sheet.text?.allies?.value?.data)));
  const alertFeature=block('Бдительный',
   'При броске инициативы прибавьте бонус владения. Эта прибавка уже учтена в боевых показателях.',
   'Сразу после броска можно обменяться итогом инициативы с одним согласным союзником в том же бою, если оба дееспособны.'
  );
  const originText=plain(source.sheet.text?.feats?.value?.data).trim();
  const origin=c.feats.skilled||['fighter','barbarian','monk'].includes(kind)?null:c.feats.crafter?block('Происхождение · Мастеровой',
   '<b>{{identity.background}}.</b> Скидка 20% на немагические покупки. После долгого отдыха можно изготовить один предмет, распадающийся после следующего отдыха; инструменты должны быть у вас и освоены.'
  ):originText?textBlock('Происхождение',c.identity.background,originText):null;
  const skillRows=[];
  for(const [code,name] of Object.entries(ABILITIES)){
   skillRows.push({header:`${name} ${c.abilities[code].signed}`});
   for(const x of Object.values(c.skills).filter(x=>x.ability===code).sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,'ru')))skillRows.push([x.proficient?'●':'',x.name,x.signed]);
  }
  const skillsBlock={...table('Навыки · итоговые бонусы',skillRows),paragraphs:['● - владение. Навыки сгруппированы по характеристике, в заголовке группы - её модификатор. Проверка: <b>d20 + указанное значение</b>, всё уже учтено.'],summary:true};
  const combatRows=[['Класс доспеха',c.combat.ac],['Инициатива',c.combat.initiative],['Скорость',c.movement.cells+' клет.']];
  if(c.combat.darkvisionCells>0)combatRows.push(['Тёмное зрение',c.combat.darkvisionCells+' клет.']);
  combatRows.push(['Размер',c.identity.size],['Максимум хитов',c.vitality.hpMax],['Кость хитов',c.vitality.hitDice],['Ячейки 1-го уровня',c.spellcasting.slots],['Пассивное Восприятие',c.combat.passivePerception]);
  if(['fighter','barbarian','monk'].includes(kind))combatRows.splice(combatRows.findIndex(row=>row[0]==='Ячейки 1-го уровня'),1);
  if(Number.isFinite(c.spellcasting.dc))combatRows.push(['Сл заклинаний',c.spellcasting.dc]);
  const combatBlock={...table('Боевые показатели',combatRows),paragraphs:['Долгий отдых возвращает все хиты, ячейки заклинаний и использования способностей.'],summary:true};
  if(kind==='warlock')combatRows.find(row=>row[0]==='Ячейки 1-го уровня')[0]='Ячейки магии договора · 1-й уровень';
  if(['fighter','barbarian','monk'].includes(kind))combatBlock.paragraphs=['Долгий отдых возвращает все хиты и использования способностей.'];
  const shields=c.equipmentItems.filter(item=>item.id==='shield');
  const attacksBlock={...table('Оружие и щиты',[...c.weaponRows.map(w=>[w.name,w.attackType,w.attackFormula,w.damage,w.type]),...shields.map(item=>[item.name,'Защита','+2 КД','—','—'])],['Предмет','Тип','Атака / КД','Урон','Тип урона']),kind:'armament',weaponHands:Object.fromEntries([...c.weaponRows.filter(w=>w.rule!=='unarmed').map(w=>[w.name,WEAPONS[w.rule].hands==='двуручное'?'2':WEAPONS[w.rule].hands.startsWith('универсальное')?'1/2':'1']),...shields.map(item=>[item.name,item.hands])]),paragraphs:['ЛОВ - модификатор Ловкости; СИЛ - Силы; НАВ - бонус владения этим оружием (без владения 0); МАГ - магическая прибавка. Бросьте d20 и прибавьте каждое число из формулы один раз.',...(shields.length?['Щит занимает одну руку. Его +2 КД действует, пока он надет, при владении щитами. В боевых показателях учтён только надетый щит.']:[]),...(kind==='druid'&&c.weaponRows.some(w=>w.rule==='quarterstaff')?['Боевой посох в двух руках: 1d8'+(c.abilities.str.mod?signed(c.abilities.str.mod):'')+' дробящего урона. Со щитом посох держат одной рукой.']:[])]};
  const characterBlock=textBlock('Характер',c.narrative.hook,c.narrative.reason,c.narrative.past,c.narrative.weakness);
  if(kind==='fighter'&&c.narrative.appearance)characterBlock.text.unshift(c.narrative.appearance);
  if(c.narrative.weaknessEffect)characterBlock.paragraphs=['<i>{{narrative.weaknessEffect}}</i>'];
  const page={title:c.identity.name,subtitle:`${c.identity.species} · ${c.identity.className} ${c.level}-го уровня · ${c.identity.background}`,label:'Основной лист · '+c.level+'-й уровень',badge:'',ctx:c,scores:Object.values(c.abilities).map(x=>({name:x.name,score:x.score,mod:x.signed})),columns:[
   [combatBlock,skillsBlock],
   [attacksBlock,species,...(c.feats.alert?[alertFeature]:[]),...(origin?[origin]:[]),characterBlock]
  ]};
  if(config.overviewLayout)page.layout=config.overviewLayout;
  if(config.overviewPortrait)page.portrait=config.overviewPortrait;
  const gear={title:c.identity.name+' · владения и снаряжение',subtitle:'',label:'Снаряжение · '+c.level+'-й уровень',badge:'',ctx:c,columns:[
   [{...block('Владения и языки',c.proficiencies,...(kind==='druid'?[c.druid.magician?'Доспехи: лёгкие доспехи и щиты.':'Доспехи: лёгкие и средние доспехи, щиты.']:[]),'Оружие: '+c.weaponProficiencies.map(([name,owned])=>name.toLowerCase()+' - '+(owned?'владение есть':'нет')).join('; ')+'.'),summary:true},equipmentTable(c)],
   [...(kind==='artificer'?[table('Быстрое изготовление · освоенные наборы',[['Плотника','Лестница, факел'],['Резчика','Дубинка, палица, посох'],['Каменщика','Блок и лебёдка'],['Кузнеца','Шарики, ведро, калтропы, крюк, котёл'],['Ремонтника','Колокольчик, лопата, трутница']].filter(([name])=>c.selections.tools.some(x=>x.toLowerCase().includes(name.toLowerCase()))||name==='Ремонтника'))]:[]),...(config.equipmentProfiles?.length?[block('Профили оружия',...config.equipmentProfiles.map(x=>`${x.match}: профиль ${WEAPONS[x.rule]?.name||x.rule}; владение - ${x.proficient?'да':'не подтверждено'}; магическая прибавка ${signed(x.magicBonus||0)}. Профиль - согласованное решение для предмета без характеристик в исходных данных.`))]:[])]
  ]};
  if(kind==='druid'){
   const speakWithAnimals={...spellBlock('speak-with-animals',catalog),cost:'бесплатно ритуалом'};
   gear.columns[1].push(block('Друидический язык',
    '<b>Пассивно · без затрат.</b> Можете оставлять скрытые сообщения на друидическом языке. Знающие язык замечают их автоматически. Остальным для обнаружения нужна проверка Интеллекта (Анализ) Сл 15. Без магии они не могут расшифровать сообщение.',
    '«Разговор с животными» всегда подготовлен и не занимает место в списке подготовленных заклинаний друида.'),speakWithAnimals);
  }
  if(['cleric','warlock'].includes(kind)){
   if(gear.columns.length===1)gear.columns.push([]);
   gear.columns[0][0].paragraphs.push(kind==='warlock'?'Доспехи: лёгкие. Щитами не владеете.':c.cleric.thaumaturge?'Доспехи: лёгкие, средние; щиты.':'Доспехи: лёгкие, средние, тяжёлые; щиты.');
   gear.columns[1].push(kind==='cleric'?block('Доспех и руки',
    'Кольчужная рубаха: КД 13 + ЛОВ (максимум +2). Надетый щит добавляет +2 КД; итог уже в боевых показателях.',
    'Священный символ-эмблема закреплён на щите. Для заклинания с Соматическим, но без Материального компонента нужна свободная рука: уберите булаву перед сотворением. Щит надеть или снять — действие Использование.',
    'Булава — простое оружие; бонус владения уже включён в формулу атаки.'):block('Оружие и фокусировка',
    'Кинжал — лёгкое, фехтовальное, метательное оружие; серп — лёгкое. Магическая сфера нужна для замены недорогих материальных компонентов, но не является книгой заклинаний.',
    'Для Соматического компонента без Материального нужна свободная рука. Для дальнобойной атаки видящий вас дееспособный враг в 1 клетке создаёт помеху.'));
  }
  if(c.spellcasting.spellbook.length){
   const bookRows=c.spellcasting.spellbook.map(key=>{
    const spell=catalog[key];
    return [spell.name+' · '+spell.level+'-й ур.',summaryOf(spell,c.spellcasting.dc),c.spellcasting.prepared.includes(key)?'Да':'Нет',isRitual(spell)?'Да':'Нет'];
   });
   gear.columns[1].push({...table('Книга заклинаний',bookRows,['Заклинание','Краткий эффект','Подгот.','Ритуал']),summary:true});
  }
  if(config.gearColumns===2&&gear.columns[1].length===0){
   gear.columns[1].push(gear.columns[0].pop());
  }
  gear.columns=gear.columns.filter(column=>column.length);
  if(kind==='monk'){
   if(gear.columns.length===1)gear.columns.push([]);
   gear.columns[0][0].paragraphs.push('Доспехи и щиты: владения нет.');
   gear.columns[1].push(block('Свойства оружия',
    'Копьё — универсальное оружие: можно держать одной или двумя руками. Двумя руками урон 1d8 + {{abilities.dex.mod}} <i>колющего</i>, одной — {{monk.die}} + {{abilities.dex.mod}}. Метание — 4/12 клет. Боевыми искусствами для атаки и урона используется Ловкость.',
    'Кинжалы — лёгкое, фехтовальное, метательное оружие. Метание — 4/12 клет. Боевые искусства позволяют наносить {{monk.die}} + {{abilities.dex.mod}} урона <i>колющего</i>.',
    'Первое число дальности — обычная дистанция, второе — предельная. За пределами обычной дистанции дальнобойная атака совершается с помехой; за пределами максимальной невозможна. Видящий вас дееспособный враг в пределах 1 клет. также создаёт помеху дальнобойным атакам.',
    'Лёгкое оружие позволяет после атаки им действием Атака атаковать другим лёгким оружием бонусным действием. К этой дополнительной атаке положительный модификатор Ловкости не добавляется: урон {{monk.die}}. Бонусный безоружный удар от Боевых искусств наносит полный урон и не требует предварительной атаки. За ход доступно только одно бонусное действие.'));
   return [page,monkFeatures(c),gear];
  }
  if(kind==='barbarian'){
   if(gear.columns.length===1)gear.columns.push([]);
   gear.columns[0][0].paragraphs.push('Доспехи: лёгкие и средние доспехи, щиты.');
   gear.columns[1].push(block('Свойства оружия',
    'Секира: двуручное, тяжёлое оружие. Для атаки нужны две руки; при Силе ниже 13 броски атаки совершаются с помехой.',
    'Одноручные топоры: лёгкое, метательное оружие. После атаки лёгким оружием действием Атака можно бонусным действием атаковать другим лёгким оружием. Без специального боевого стиля к урону этой дополнительной атаки не прибавляется положительный модификатор характеристики: 1d6, а в Ярости — 1d6 + {{barbarian.rageDamage}}.',
    'Копьё наносит 1d6 + {{abilities.str.mod}} урона <i>колющего</i> одной рукой или 1d8 + {{abilities.str.mod}} двумя руками. Метание копья и топора использует Силу.',
    'Для выстрела лёгким арбалетом нужны две руки и болт. Свойство «Перезарядка» позволяет выпустить только один болт действием, бонусным действием или реакцией, независимо от количества атак.',
    'Первое число дальности — обычная дистанция, второе — предельная. За пределами обычной дистанции дальнобойная атака совершается с помехой; за пределами максимальной невозможна. Видящий вас дееспособный враг в пределах 1 клет. также создаёт помеху дальнобойным атакам.'));
   return [page,barbarianFeatures(c,source,config),gear];
  }
  if(kind==='fighter'){
   if(gear.columns.length===1)gear.columns.push([]);
   gear.columns[0][0].paragraphs.push('Доспехи: лёгкие, средние и тяжёлые доспехи, щиты.','Дебошир: владение импровизированным оружием.');
   gear.columns[1].push(
   block('Свойства оружия',
    'Двуручный меч требует двух рук для атаки. Копьё наносит 1d6 + {{abilities.str.mod}} урона <i>колющего</i> одной рукой или 1d8 + {{abilities.str.mod}} двумя руками. Метательное копьё наносит одинаковый урон в ближнем бою и при метании.',
    'Для выстрела лёгким арбалетом нужны две руки и болт. Свойство «Перезарядка» позволяет выпустить только один болт действием, бонусным действием или реакцией, независимо от количества атак.',
    'Первое число дальности — обычная дистанция, второе — предельная. Дальнобойная атака за пределами обычной дистанции совершается с помехой, за пределами максимальной невозможна. Если в пределах 1 клет. от вас есть видящий вас дееспособный враг, дальнобойные атаки совершаются с помехой.'),
   block('Кольчуга','КД 16. Для ношения без уменьшения скорости нужна Сила не меньше 13. При проверках Скрытности кольчуга даёт помеху.')
   );
   return [page,fighterFeatures(c,source),gear];
  }
  const all=[...c.spellcasting.cantrips,...c.spellcasting.prepared].map(k=>spellBlock(k,catalog));
  const spellPage={title:'Способности и заклинания · '+c.identity.name,subtitle:`${c.identity.className} ${c.level}-го уровня · заговоров ${c.spellcasting.cantrips.length} · подготовлено ${c.spellcasting.prepared.length}`,label:'Способности и заклинания · '+c.level+'-й уровень',badge:'',ctx:c,columns:[[],[]]};
  spellPage.columns[0].push({...table('Заклинания · краткий список',[...c.spellcasting.cantrips,...c.spellcasting.prepared].map(k=>{const sp=catalog[k];return [sp.name+(sp.level===0?' · заговор':' · '+sp.level+'-й ур.'),summaryOf(sp,c.spellcasting.dc),String(sp.castingTime).split(';')[0]];}),['Заклинание','Суть','Время']),summary:true},spellUsage,classFeature);
  let weights=[JSON.stringify(spellPage.columns[0]).length,0];for(const sp of all){const col=weights[0]<=weights[1]?0:1;spellPage.columns[col].push(sp);weights[col]+=JSON.stringify(sp).length;}
  if(kind==='warlock'){
   spellPage.columns[0].splice(spellPage.columns[0].indexOf(classFeature),1);
   spellPage.columns[1].unshift(classFeature);
  }
  return [page,spellPage,...(c.druid?.originSpell?[druidOriginPage(c,catalog)]:[]),gear];
 }
 function monkFeatures(c){
  const columns=[[
   block('Боевые искусства','<b>Пассивно · бесплатно.</b> Действуют без доспеха и щита, когда вы безоружны или держите только монашеское оружие: простое ближнее оружие и лёгкое воинское ближнее оружие.',
    'Для атак и урона безоружных ударов и монашеского оружия можно использовать Ловкость вместо Силы. Кость урона можно заменить на {{monk.die}}; рассчитанные значения уже указаны в таблице атак.',
    '<b>Бонусное действие · бесплатно.</b> Можно совершить один безоружный удар с полным уроном {{monk.die}} + {{abilities.dex.mod}}. Предварительно выполнять действие Атака не требуется.'),
   block('Защита без доспехов','<b>Пассивно · бесплатно.</b> Без доспеха и щита КД = 10 + ЛОВ ({{abilities.dex.signed}}) + МДР ({{abilities.wis.signed}}). КД {{combat.ac}} уже учтена в боевых показателях.')
  ],[
   block('Захват и толчок','<b>Вместо урона безоружного удара · бесплатно.</b> Цель в пределах 1 клет. не более чем на одну категорию размера крупнее вас совершает спасбросок Силы или Ловкости на свой выбор против Сл {{monk.grappleDc}}. Боевые искусства позволяют использовать Ловкость при расчёте этой Сл.',
    '<b>Захват.</b> Нужна свободная рука. При провале цель получает состояние «Схваченный»: скорость 0, броски атак по существам кроме вас — с помехой. Для выхода цель может действием проверить Атлетику или Акробатику против той же Сл. Захват заканчивается, если вы Недееспособны или цель выходит из досягаемости. Перемещая цель, тратьте дополнительно 1 клет. движения за каждую клетку, если цель не Крошечная и не меньше вас на две категории размера.',
    '<b>Толчок.</b> При провале оттолкните цель на 1 клет. от себя или сбейте с ног: состояние «Лежащий». Чтобы встать, цель тратит половину скорости.')
  ]];
  if(c.feats.lucky)columns[0].push({...block('Везучий','<b>При броске · 1 очко везения из {{pb}} за долгий отдых.</b> При своей проверке характеристики, броске атаки или спасброске можно потратить очко, чтобы получить преимущество. При броске атаки другого существа по вам можно потратить очко, чтобы дать этой атаке помеху. Отдельное действие или реакция не требуются. Все очки возвращаются после долгого отдыха.'),cost:'использование'});
  return {title:'Способности · '+c.identity.name,subtitle:'Монах 1-го уровня',label:'Способности · 1-й уровень',badge:'',ctx:c,columns};
 }
 function monkAdvancement(base,next){
  return [{title:next.identity.name+' · 2-й уровень',subtitle:'Изменения к основному листу 1-го уровня',label:'Повышение уровня · 1 → 2',badge:' · 2-й уровень',ctx:next,columns:[[
   {...table('Что изменяется',[['Максимум хитов',base.vitality.hpMax+' → '+next.vitality.hpMax],['Кость хитов',base.vitality.hitDice+' → '+next.vitality.hitDice],['Скорость без доспеха и щита',base.movement.cells+' → '+next.movement.cells+' клет.'],['Очки фокусировки','Нет → '+next.monk.focus]]),summary:true},
   {...block('Фокусировка монаха','<b>Общий ресурс.</b> {{monk.focus}} очка фокусировки, восстанавливаемые после долгого отдыха. Общая Сл способностей монаха = 8 + НАВ (+{{pb}}) + МДР ({{abilities.wis.signed}}) = {{monk.dc}}. Захват и толчок используют отдельную Сл {{monk.grappleDc}}, рассчитанную через Ловкость.'),summary:true},
   {...block('Шквал ударов','<b>Бонусное действие · 1 очко фокусировки.</b> Совершите два безоружных удара. Каждый: атака d20 + ЛОВ ({{abilities.dex.signed}}) + НАВ (+{{pb}}), урон {{monk.die}} + {{abilities.dex.mod}} <i>дробящий</i>. Предварительное действие Атака не требуется. Это одно бонусное действие вместо одиночного бонусного удара, а не в дополнение к нему.'),cost:'использование'},
   block('Движение без доспехов','<b>Пассивно · бесплатно.</b> Без доспеха и щита скорость увеличивается на 2 клет. Текущая скорость — {{movement.cells}} клет. Общий запас движения при одном Рывке — {{monk.dashCells}} клет.')
  ],[
   {...block('Терпеливая оборона','<b>Бонусное действие · бесплатно или 1 очко фокусировки.</b> Бесплатно выполните Отход: до конца хода ваше перемещение не провоцирует атаки. За 1 очко одновременно выполните Отход и Уклонение.',
    'Уклонение до начала вашего следующего хода даёт помеху броскам атаки по вам, если вы видите атакующего, и преимущество на спасброски Ловкости. Эффект Уклонения теряется при состоянии «Недееспособный» или скорости 0.'),cost:'бесплатно · использование'},
   {...block('Поступь ветра','<b>Бонусное действие · бесплатно или 1 очко фокусировки.</b> Бесплатно выполните Рывок: получите дополнительное движение, равное вашей скорости. За 1 очко одновременно выполните Рывок и Отход, а дистанция прыжков удваивается до конца хода. Прыжки расходуют обычный запас движения.'),cost:'бесплатно · использование'},
   {...block('Необычный метаболизм','<b>При броске инициативы · 1 использование за долгий отдых.</b> Можно восстановить все очки фокусировки и одновременно вылечить {{monk.die}} + {{level}} хитов. Это не происходит автоматически при каждом броске инициативы.'),cost:'использование'},
   {...block('Без изменений','КД, инициатива, бонусы навыков и атак, кость боевых искусств, тёмное зрение и очки везения не меняются.'),summary:true}
  ]]}];
 }
 function dragonbornRules(lineage,stats,pb){
  const types={'Чёрный':'кислотой','Медный':'кислотой','Синий':'электричеством','Бронзовый':'электричеством','Латунный':'огнём','Золотой':'огнём','Красный':'огнём','Зелёный':'ядом','Серебряный':'холодом','Белый':'холодом'};
  const ancestry=Object.keys(types).find(key=>String(lineage).startsWith(key));
  if(!ancestry)throw Error('Выберите проверенное драконье наследие.');
  return {ancestry:ancestry.toLowerCase()+' дракон',damage:types[ancestry],dc:8+stats.con.mod+pb,uses:pb};
 }
 function barbarianFeatures(c,source,config){
  const selected=config.weaponMastery||selectedFields(source.fields,'weaponMastery');
  const rules={
   'Секира':'<b>Секира · Рассечение.</b> После попадания ближней атакой можно совершить ещё одну ближнюю атаку секирой по другому существу в пределах 1 клет. от первой цели и в вашей досягаемости. Один раз за ход. При попадании не прибавляйте положительный модификатор Силы к урону: 1d12, а в Ярости — 1d12 + {{barbarian.rageDamage}}. Отрицательный модификатор прибавляется.',
   'Одноручный топор':'<b>Одноручный топор · Досаждение.</b> После попадания с нанесением урона следующая атака по этой цели до конца вашего следующего хода совершается с преимуществом.'
  };
  if(selected.length!==2||new Set(selected).size!==2||selected.some(name=>!rules[name]))throw Error('Варвару нужны два проверенных мастерства ближнего оружия.');
  const columns=[[
   {...block('Ярость','<b>Бонусное действие · 1 использование из {{barbarian.rages}} за долгий отдых.</b> Войдите в Ярость без тяжёлого доспеха. Все использования восстанавливаются после долгого отдыха.',
    'Сопротивление урону <i>дробящему</i>, <i>колющему</i> и <i>рубящему</i>: получаемый урон этих типов делится пополам с округлением вниз. Преимущество на проверки и спасброски Силы.',
    'К урону оружием или безоружным ударом при атаке через Силу прибавляется +{{barbarian.rageDamage}}. К атаке арбалетом и дыханию прибавка не применяется. Нельзя сотворять заклинания или поддерживать концентрацию.',
    'Ярость длится до конца следующего хода. На последующих ходах продлевайте её броском атаки по врагу, принуждением врага к спасброску или бонусным действием. Продление действует до конца следующего хода; общий предел — 10 минут (100 ходов). Тяжёлый доспех или состояние «Недееспособный» немедленно прекращают Ярость.'),cost:'использование'},
   block('Защита без доспехов','<b>Пассивно · бесплатно.</b> Без доспеха КД = 10 + ЛОВ ({{abilities.dex.signed}}) + ТЕЛ ({{abilities.con.signed}}). Щит разрешён. Текущая КД {{combat.ac}} уже учтена в боевых показателях.')
  ],[
   block('Мастерство оружия','<b>Пассивно · бесплатно.</b> Два выбранных вида простого или воинского ближнего оружия. После долгого отдыха можно заменить один выбранный вид.',...selected.map(name=>rules[name]))
  ]];
  if(c.dragonborn)columns[1].push({...block('Оружие дыхания','<b>Основное действие · 1 использование из {{dragonborn.uses}} за долгий отдых.</b> В свой ход действием Атака замените одну атаку выдохом. Каждый раз выбирайте конус длиной 3 клет. или линию длиной 6 клет. и шириной 1 клет.',
   'Каждое существо в области совершает спасбросок Ловкости Сл {{dragonborn.dc}}: при провале получает 1d10 урона <i>{{dragonborn.damage}}</i>, при успехе — половину с округлением вниз. Все использования восстанавливаются после долгого отдыха. Дыхание не является заклинанием и доступно в Ярости.'),cost:'использование'});
  return {title:'Способности · '+c.identity.name,subtitle:'Варвар 1-го уровня',label:'Способности · 1-й уровень',badge:'',ctx:c,columns};
 }
 function barbarianAdvancement(base,next){
  return [{title:next.identity.name+' · 2-й уровень',subtitle:'Изменения к основному листу 1-го уровня',label:'Повышение уровня · 1 → 2',badge:' · 2-й уровень',ctx:next,columns:[[
   {...table('Что изменяется',[['Максимум хитов',base.vitality.hpMax+' → '+next.vitality.hpMax],['Кость хитов',base.vitality.hitDice+' → '+next.vitality.hitDice]]),summary:true},
   block('Чувство опасности','<b>Пассивно · бесплатно.</b> Спасброски Ловкости совершаются с преимуществом, пока вы не имеете состояния «Недееспособный».')
  ],[
   block('Безрассудная атака','<b>При первой атаке своего хода · бесплатно.</b> При первом броске атаки в свой ход можно объявить безрассудную атаку: до начала вашего следующего хода броски атак через Силу совершаются с преимуществом, но и броски атак по вам — с преимуществом. Работает и с метанием через Силу; Ярость не требуется.'),
   {...block('Без изменений','КД, скорость, инициатива, бонусы навыков и атак сохраняются. Ярость: {{barbarian.rages}} использования за долгий отдых, +{{barbarian.rageDamage}} к урону атак через Силу.'+(next.dragonborn?' Дыхание: 1d10 урона, Сл {{dragonborn.dc}}, {{dragonborn.uses}} использования за долгий отдых.':'')),summary:true}
  ]]}];
 }
 function fighterFeatures(c,source){
  if(source.fields.classDecision0!=='Перехват')throw Error('Добавьте проверенное описание выбранного боевого стиля воина.');
  if(source.fields.humanOriginFeat!=='Дебошир')throw Error('Добавьте проверенное описание выбранной черты человека-воина.');
  const rules={
   'Цеп':['Ослабление','При попадании цель совершает с помехой следующий бросок атаки до начала вашего следующего хода.'],
   'Двуручный меч':['Задевание','При промахе броском атаки нанесите цели '+Math.max(0,c.abilities.str.mod)+' урона <i>рубящего</i>. Урон равен модификатору Силы (минимум 0) и увеличивается только при росте этого модификатора.'],
   'Метательное копьё':['Замедление','При попадании с нанесением урона скорость цели уменьшается на 2 клет. до начала вашего следующего хода. Несколько попаданий с этим свойством уменьшают скорость только один раз.']
  };
  const mastery=selectedFields(source.fields,'weaponMastery').map(name=>{
   const rule=rules[name];
   if(!rule)throw Error('Добавьте проверенное свойство мастерства для '+name);
   return '<b>'+name+' · '+rule[0]+'.</b> '+rule[1];
  });
  if(mastery.length!==3)throw Error('На уровнях 1–2 воин выбирает три вида оружия для мастерства.');
  return {title:'Способности · '+c.identity.name,subtitle:'Воин 1-го уровня',label:'Способности · 1-й уровень',badge:'',ctx:c,columns:[[
   {...block('Второе дыхание','<b>Бонусное действие · 1 использование из 2 за долгий отдых.</b> Восстановите 1d10 + {{level}} хитов. Все использования восстанавливаются после долгого отдыха.'),cost:'использование'},
   block('Боевой стиль · Перехват','<b>Реакция · бесплатно.</b> Когда видимое существо попадает броском атаки по другому существу в пределах 1 клет. от вас, уменьшите урон этой атаки на 1d10 + {{pb}}. Нужно держать щит, простое или воинское оружие. Можно защитить другое существо, включая союзника.'),
   block('Мастерство оружия','<b>Пассивно · бесплатно.</b> Применяйте свойства трёх выбранных видов оружия. После долгого отдыха можно заменить один выбранный вид другим простым или воинским оружием.',...mastery)
  ],[
   block('Дебошир',
    '<b>Пассивно · бесплатно.</b> При попадании безоружным ударом можно нанести 1d4 + {{abilities.str.mod}} урона <i>дробящего</i>. Бросок атаки: d20 + СИЛ ({{abilities.str.signed}}) + НАВ (+{{pb}}). Если на кости урона безоружного удара выпала 1, можно перебросить её один раз и принять новый результат.',
    '<b>Толчок.</b> Один раз за ход при попадании безоружным ударом в рамках действия Атака можно одновременно нанести урон и оттолкнуть цель на 1 клет. от себя.'),
   block('Ваш ход','Один раз за ход действия Атака достаточно для одной атаки. Можно переместиться на {{movement.cells}} клет. Бонусным действием доступно Второе дыхание, реакцией — Перехват или провоцированная атака.')
  ]]};
 }
 function fighterAdvancement(base,next){
  return [{title:next.identity.name+' · 2-й уровень',subtitle:'Изменения к основному листу 1-го уровня',label:'Повышение уровня · 1 → 2',badge:' · 2-й уровень',ctx:next,columns:[[
   {...table('Что изменяется',[['Максимум хитов',base.vitality.hpMax+' → '+next.vitality.hpMax],['Второе дыхание','1d10 + 1 → 1d10 + 2']]),summary:true},
   {...block('Всплеск действий','<b>В свой ход · 1 использование за долгий отдых.</b> Получите одно дополнительное действие, кроме действия Магия. Это позволяет, например, совершить ещё одну Атаку. Дополнительные бонусное действие и реакция не предоставляются.'),cost:'использование'}
  ],[
   {...block('Тактический разум','<b>При провале проверки характеристики · использование Второго дыхания.</b> Вместо восстановления хитов бросьте 1d10 и прибавьте результат к проваленной проверке. Если проверка всё равно провалена, использование не расходуется. К атакам и спасброскам эта способность не применяется.'),cost:'использование'},
   {...block('Сохранённые показатели','Скорость, КД, инициатива, бонусы атак и навыков остаются как на 1-м уровне. Второе дыхание имеет общий запас в 2 использования, восстанавливаемых после долгого отдыха. Дополнительная атака в рамках одного действия Атака появится на 5-м уровне.'),summary:true}
  ]]}];
 }
 function shifterBlock(){
  return {...turnAware(block('Шифтер · Быстроноги',
   '<b>Тип:</b> Гуманоид. <b>Звериные инстинкты:</b> владение выбранным навыком ({{selections.speciesSkills}}). <b>Тёмное зрение:</b> в тусклом свете видите как при ярком, в темноте - как при тусклом, оттенками серого.',
   '<b>Переворот · бонусное действие · тратит 1 использование из {{pb}}.</b> Принимаете звероподобный облик на 1 минуту и получаете {{resources.shiftingTemp}} временных хита (удвоенный бонус владения). Можете вернуться в обычный облик бонусным действием. Все использования восстанавливаются после долгого отдыха.',
   '<b>Быстроноги:</b> пока действует Переворот, скорость увеличивается до {{movement.boostedCells}} клет. Когда существо заканчивает ход в 1 клет. от вас, можете реакцией переместиться на расстояние до 2 клет. Это перемещение не провоцирует атаки.')),cost:'использование'};
 }
 function druidOriginPage(c,catalog){
  const spellcasting={...c.spellcasting,ability:c.druid.originAbility,mod:c.druid.originMod,dc:c.druid.originDc,attackSigned:c.druid.originAttackSigned};
  const cantrips=c.druid.originCantrips.map(key=>spellBlock(key,catalog));
  const spell=spellBlock(c.druid.originSpell,catalog,true);
  const feature=block('Посвящённый в магию · Жрец',
   '<b>Послушник.</b> Два заговора жреца и одно всегда подготовленное заклинание 1-го уровня. Заклинательная характеристика - {{spellcasting.ability}}, Сл {{spellcasting.dc}}. Заговоры и заклинание черты учитываются отдельно от списка друида.',
   'Выбранное заклинание 1-го уровня можно сотворить один раз без ячейки с восстановлением после долгого отдыха. Его также можно сотворять имеющимися ячейками. Бесплатное сотворение всё равно требует указанных компонентов.');
  return {title:'Магия послушника · '+c.identity.name,subtitle:'',label:'Происхождение · 1-й уровень',badge:'',ctx:{...c,spellcasting},columns:[[feature,...cantrips],[spell]]};
 }
 function druidShapePage(c){
  const shape={...turnAware(block('Дикий облик',
   '<b>Бонусное действие · тратит 1 использование из {{resources.wildShape}}.</b> Превратитесь в известного зверя на 1 час и получите {{level}} временных хита. Все использования восстанавливаются после долгого отдыха. Облик заканчивается при повторном использовании, состоянии «Недееспособный», смерти или добровольном возвращении бонусным действием.',
   '<b>Известные облики:</b> '+c.druid.forms.join(', ')+'. Можно знать четыре облика зверей с опасностью до 1/4 без скорости полёта. После долгого отдыха можно заменить один облик другим подходящим.',
   'Используйте показатели зверя, сохраняя тип существа, хиты, Интеллект, Мудрость, Харизму, личность, память, речь, языки, классовые особенности, черты и свои владения навыками и спасбросками. Получаете также владения зверя. Если его бонус к навыку или спасброску выше вашего, используйте его.',
   'В облике нельзя сотворять заклинания, но можно поддерживать концентрацию. Обращение с предметами зависит от анатомии зверя. Снаряжение можно оставить на земле, слить с обликом или носить, если оно подходит. Слившееся с обликом снаряжение не действует.')),cost:'использование'};
  const companion={...block('Дикий спутник',
   '<b>Концентрация:</b> нет. <b>Основное действие (Магия) · ячейка или 1 использование Дикого облика.</b> Сотворите «Обретение фамильяра» без материальных компонентов. Фамильяр - Фея в зверином облике, исчезает после вашего долгого отдыха.',
   'Фамильяр появляется в свободном месте в пределах 2 клет. в облике зверя с опасностью 0. Он действует по собственной инициативе, выполняет ваши команды и не может атаковать. В пределах 20 клет. с ним можно общаться телепатически. Бонусным действием можно видеть и слышать его чувствами до начала вашего следующего хода. Он может реакцией передать заклинание с дистанцией «Касание», если находится в пределах 20 клет. от вас.',
   'При 0 хитов фамильяр исчезает. Действием Магия его можно отпустить или временно убрать в карманное измерение и таким же действием вернуть в свободное место в пределах 6 клет. При исчезновении он оставляет снаряжение. У вас может быть только один фамильяр. Повторное сотворение позволяет сменить его облик.'),cost:'ячейка · использование'};
  return {title:c.identity.name+' · Дикий облик и спутник',subtitle:'Классовые способности друида',label:'Повышение уровня · 2-й уровень',badge:' · 2-й уровень',ctx:c,columns:[[shape],[companion]]};
 }
 function clericChannel(c){
  return [
   {...block('Божественный канал','<b>Пассивное · общий ресурс.</b> Два использования на Божественную искру и Изгнание нежити вместе. Каждый эффект требует одного использования; все восстанавливаются после долгого отдыха.'),cost:'использование'},
   {...block('Божественная искра','<b>Основное действие (Магия) · 1 использование Божественного канала.</b> Покажите священный символ другому видимому существу в пределах 6 клеток. Восстановите ему 1d8 + {{abilities.wis.mod}} хитов либо потребуйте спасбросок ТЕЛ Сл {{spellcasting.dc}}: при провале — столько же урона <i>некротией</i> или <i>излучением</i> на выбор, при успехе — половина с округлением вниз.'),cost:'использование'},
   {...turnAware(block('Изгнание нежити','<b>Основное действие (Магия) · 1 использование Божественного канала.</b> Покажите священный символ. Выбранная вами Нежить в пределах 6 клеток совершает спасбросок МДР Сл {{spellcasting.dc}}. При провале на 1 минуту получает состояния «Испуганный» и «Недееспособный» и старается уйти как можно дальше от вас.',
    'Цель не может совершать действия, бонусные действия и реакции, не может добровольно приближаться к вам; пока видит вас, проверки характеристик и атаки — с помехой. Эффект на цели заканчивается при любом полученном ею уроне, вашей смерти или вашем состоянии «Недееспособный».')),cost:'использование'}
  ];
 }
 function invocationBlock(key){
  if(key==='agonizing-blast')return block('Мучительный взрыв · Мистический заряд','<b>Пассивное · бесплатно.</b> Добавляйте ХАР ({{abilities.cha.signed}}) к броскам урона Мистического заряда.');
  if(key==='repelling-blast')return block('Отталкивающий заряд · Мистический заряд','<b>Пассивное · бесплатно.</b> При попадании Мистическим зарядом по существу Большого или меньшего размера можете оттолкнуть его на расстояние до 2 клеток прямо от себя.');
  throw Error('Нет описания воззвания '+key);
 }
 function advancement(base,next,source,config,catalog){
  if(next.profile.kind==='fighter')return fighterAdvancement(base,next);
  if(next.profile.kind==='barbarian')return barbarianAdvancement(base,next);
  if(next.profile.kind==='monk')return monkAdvancement(base,next);
  const changed=Object.keys(SKILLS).filter(k=>base.skills[k].total!==next.skills[k].total);
  const fresh=next.spellcasting.prepared.filter(k=>!base.spellcasting.prepared.includes(k));
  const gain=next.vitality.hpMax-base.vitality.hpMax;next.vitality.gain=gain;
  const left=[{...table('Что изменяется',[['Максимум хитов',base.vitality.hpMax+' → '+next.vitality.hpMax+' (прирост '+gain+')'],['Ячейки 1-го уровня',base.spellcasting.slots+' → '+next.spellcasting.slots],['Подготовленные заклинания',base.spellcasting.prepared.length+' → '+next.spellcasting.prepared.length]]),paragraphs:['Прирост фиксированный; при броске вместо него - кость класса и модификатор Телосложения.'],summary:true}];
  if(next.profile.kind==='bard')left.push(block('Компетентность','Выбранные навыки: <b>{{expertiseNames}}</b>. Бонус владения при проверках с ними удваивается. Итоговые бонусы уже включают модификаторы характеристик.'),block('Мастер на все руки','При проверке с навыком без владения, если PB ещё не прибавлен, добавьте половину PB с округлением вниз. Сейчас это <b>{{halfProficiency}}</b>. Это не владение; инициатива и спасброски не получают эту прибавку.'));
  if(next.profile.kind==='wizard')left.push(block('Учёный','Экспертность в навыке <b>{{scholarName}}</b>: бонус владения при его проверках удваивается. Итоговые бонусы уже пересчитаны в таблице ниже.'));
  if(next.profile.kind==='cleric')left.push(...clericChannel(next));
  if(next.profile.kind==='warlock')left.push(
   ...next.warlock.invocations.filter(key=>!base.warlock.invocations.includes(key)).map(key=>invocationBlock(key)),
   {...turnAware(block('Магическая хитрость','<b>Вне боя · 1 использование за долгий отдых.</b> Проведите обряд длительностью 1 минута. Восстановите до {{warlock.cunningRecovery}} потраченной ячейки Магии договора — половину максимального числа с округлением вверх.')),cost:'использование'});
  if(changed.length)left.push({...table('Итоговые бонусы навыков',changed.map(k=>[base.skills[k].name,base.skills[k].signed,next.skills[k].signed]),['Навык','Ур. 1','Ур. 2']),summary:true});
  if(next.profile.kind==='artificer')left.push(block('Реплики магических предметов','Известно <b>{{plansCount}}</b> схем; одновременно поддерживаются до двух реплик. По окончании долгого отдыха с инструментами ремонтника создайте до двух разных предметов по известным схемам. При необходимости настройка возможна сразу при создании. При превышении лимита исчезает старейший предмет.','Известные схемы: {{planNames}}. Сейчас созданы: <b>{{activeNames}}</b>. Известная схема не означает, что её реплика уже создана.'));
  next.expertiseNames=next.expertise.join(', ');next.halfProficiency=Math.floor(next.pb/2);next.scholarName=config.wizardScholar||'';next.plansCount=next.selections.plans.length;next.planNames=next.selections.plans.map(x=>x.scheme+(x.detail?': '+x.detail:'')).join('; ');next.activeNames=next.selections.active.join('; ')||'не записаны';
  const right=[...fresh.map(k=>spellBlock(k,catalog)),{...block('Без изменений','КД, инициатива, скорость, тёмное зрение, Сл и атака магии, характеристики и число заговоров при этом переходе не меняются - смотрите основной лист.'),summary:true}];
  if(next.profile.kind==='warlock'){
   left[0].rows.find(row=>row[0]==='Ячейки 1-го уровня')[0]='Ячейки магии договора · 1-й уровень';
   right.unshift(spellBlock('eldritch-blast',catalog,false,next),block('Мистический заряд · 2-й уровень','<b>Пассивное · бесплатно.</b> При попадании Мистическим зарядом урон теперь 1d10 + {{abilities.cha.mod}} <i>силовым полем</i>. Существо Большого или меньшего размера можно также оттолкнуть на 2 клетки прямо от себя. «Сглаз» при попадании добавляет отдельные 1d6 урона <i>некротией</i>, если поддерживается концентрация.'));
  }
  const pages=[{title:next.identity.name+' · 2-й уровень',subtitle:'Изменения к основному листу 1-го уровня',label:'Повышение уровня · 1 → 2',badge:' · 2-й уровень',ctx:next,columns:[left,right]}];
  if(next.profile.kind==='druid')pages.push(druidShapePage(next));
  if(next.profile.kind==='artificer'){
   const itemBlocks=next.selections.plans.map(plan=>{
    const rule=config.itemRules?.[plan.scheme];
    const current=next.selections.active.includes(plan.scheme)?'создан':'только схема';
    if(!rule)throw Error('Дополните справочник правил для схемы '+plan.scheme);
    return {...turnAware(rule),title:plan.scheme+' · '+current};
   });
   pages.push({title:next.identity.name+' · схемы и предметы',subtitle:'Возможности второго уровня',label:'Справочник реплик · 2-й уровень',badge:' · 2-й уровень',ctx:next,columns:[itemBlocks.filter((_,i)=>i%2===0),itemBlocks.filter((_,i)=>i%2!==0)]});
  }
  return pages;
 }
 function resourceSummary(c,catalog){
  const items=[];
  const add=(key,count,label)=>{if(count>0)items.push({key,count,label});};
  const kind=c.profile.kind;
  add('spell-slots-1',c.spellcasting.slots,kind==='warlock'?'Ячейки магии договора · 1-й уровень':'Ячейки заклинаний 1-го уровня');
  if(c.cleric)add('channel-divinity',c.cleric.channelDivinity,'Божественный канал');
  if(c.warlock)add('magical-cunning',c.warlock.cunning,'Магическая хитрость');
  if(kind==='bard')add('bardic-inspiration',c.resources.inspiration,'Бардовское вдохновение · d6');
  if(kind==='artificer'){
   add('magical-tinkering',c.resources.tinkering,'Магия вещей');
   if(c.level>=2)add('replicas',2,'Реплики одновременно');
  }
  if(kind==='fighter'){
   add('second-wind',2,'Второе дыхание');
   if(c.level>=2)add('action-surge',1,'Всплеск действий');
  }
  if(c.barbarian)add('rage',c.barbarian.rages,'Ярость');
  if(c.monk){
   add('focus',c.monk.focus,'Очки фокусировки');
   if(c.level>=2)add('uncanny-metabolism',1,'Необычный метаболизм');
  }
  add('wild-shape',c.resources.wildShape,'Дикий облик');
  if(c.druid?.originSpell)add('origin-spell-free',1,(catalog[c.druid.originSpell]?.name||'Заклинание происхождения')+' · без ячейки');
  if(c.feats.lucky)add('luck-points',c.pb,'Очки везения');
  if(c.dragonborn)add('breath-weapon',c.dragonborn.uses,'Оружие дыхания');
  return items;
 }
 function build(raw,config={},catalog={},equipmentCatalog={}){
  const source=parse(raw),base=context(source,config,1,catalog),next=context(source,config,2,catalog);
  base.equipmentItems=equipmentItems(base,equipmentCatalog,config);next.equipmentItems=equipmentItems(next,equipmentCatalog,config);
  const main=mainPages(base,source,config,catalog),appendix=advancement(base,next,source,config,catalog);
  for(const page of main.slice(1,-1))page.resourceSummary=resourceSummary(base,catalog);
  for(const page of appendix)page.resourceSummary=resourceSummary(next,catalog);
  return {source,base,next,main,appendix};
 }
 return {build,parse,context,normalize,components,withTurns,get,signed,modifier:mod,ABILITIES,SKILLS};
});
