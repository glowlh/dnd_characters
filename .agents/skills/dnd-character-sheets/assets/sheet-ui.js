(function(){
 'use strict';
 const engine=globalThis.DndSheetEngine;
 function resolve(context,path){const value=engine.get(context,path);if(value===undefined)throw Error('Не задана переменная шаблона: '+path);return value;}
 const format=(text,ctx,escape=x=>x)=>String(text).replace(/{{\s*([a-zA-Z0-9_.]+)\s*}}/g,(_,path)=>escape(String(resolve(ctx,path))));
 const escape=text=>String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function safeRich(html){return html.split(/(<\/?(?:p|b|strong|i|em)>|<br\s*\/?>)/gi).map(t=>/^<\/?(?:p|b|strong|i|em)>$|^<br\s*\/?>$/i.test(t)?t:escape(t).replace(/&amp;(amp|lt|gt|quot|apos|#39|#\d+|#x[0-9a-f]+);/gi,'&$1;')).join('');}
 function instantiate(id,ctx){
  const template=document.getElementById(id);if(!(template instanceof HTMLTemplateElement))throw Error('Нет HTML-шаблона '+id);
  const fragment=template.content.cloneNode(true),walker=document.createTreeWalker(fragment,NodeFilter.SHOW_TEXT);
  while(walker.nextNode())walker.currentNode.textContent=engine.normalize(format(walker.currentNode.textContent,ctx));
  return fragment;
 }
 function textParagraph(value){const p=document.createElement('p');p.textContent=engine.normalize(value);return p;}
 function tableView(block){
  const fragment=instantiate('table-template',{}),table=fragment.querySelector('table');
  if(block.kind==='equipment')table.classList.add('equipment-table');
  if(block.rows.some(row=>row?.header)){
   table.classList.add('skills-table');
   const columns=document.createElement('colgroup');
   for(let index=0;index<3;index++)columns.append(document.createElement('col'));
   table.prepend(columns);
  }
  if(block.kind==='armament'||block.header?.includes('Урон')&&block.header?.includes('Тип атаки'))table.classList.add('attacks-table');
  if(block.header?.length){const row=document.createElement('tr');for(const h of block.header){const th=document.createElement('th');th.textContent=engine.normalize(h);if(['Урон','Время','Тип урона'].includes(h))th.className='align-right';row.append(th);}table.tHead.append(row);}else table.tHead.remove();
  const span=block.header?.length||Math.max(0,...block.rows.filter(Array.isArray).map(r=>r.length));
  for(const values of block.rows){
   const row=document.createElement('tr');
   if(values&&!Array.isArray(values)&&values.header){const td=document.createElement('td');td.colSpan=span;td.className='group-row';td.textContent=engine.normalize(values.header);row.append(td);table.tBodies[0].append(row);continue;}
   for(const [index,value] of values.entries()){
    const td=document.createElement('td');td.textContent=engine.normalize(value);
    if(index===0&&table.classList.contains('attacks-table')&&value!=='Безоружный удар'){
     td.classList.add('weapon-name');
     const mark=document.createElement('span');mark.className='weapon-equipped-mark';mark.setAttribute('aria-hidden','true');td.prepend(mark);
     const hands=block.weaponHands?.[value];
     if(hands)td.append(document.createTextNode(' ('+hands+')'));
    }
    if(index===4&&table.classList.contains('attacks-table')){
     const short={'колющий':'кол.','рубящий':'руб.','дробящий':'дроб.'}[value];
     if(short){const abbr=document.createElement('abbr');abbr.textContent=short;abbr.title=value;abbr.setAttribute('aria-label',value);td.replaceChildren(abbr);}
    }
    row.append(td);
   }
   table.tBodies[0].append(row);
  }
  return fragment;
 }
 function blockView(block){
  const fragment=instantiate('section-template',{title:block.title}),view=fragment.querySelector('.panel'),body=fragment.querySelector('[data-slot="content"]');
  if(block.cost){
   const heading=view.querySelector('h2'),row=document.createElement('div');row.className='panel-heading';
   const mark=document.createElement('span');mark.className='cost-mark';mark.textContent=engine.normalize(block.cost);
   heading.before(row);row.append(heading,mark);
  }
  if(block.kind==='equipment')view.classList.add('equipment-panel');
  if(block.summary)view.classList.add('summary');
  if(block.rows?.length)view.classList.add('with-table');
  for(const text of block.text||[])if(text)body.append(textParagraph(text));
  for(const paragraph of block.paragraphs||[]){const p=document.createElement('p');p.innerHTML=safeRich(engine.normalize(paragraph));body.append(p);}
  if(block.rows?.length)body.append(tableView(block));
  for(const text of block.afterTable||[])body.append(textParagraph(text));
  return fragment;
 }
 function classicPanel(title, className = ''){
  const section = document.createElement('section');
  section.className = 'classic-panel ' + className;
  const heading = document.createElement('h2');
  heading.textContent = title;
  section.append(heading);
  return section;
 }
 function classicField(label, value, className = ''){
  const field = document.createElement('div');
  field.className = 'classic-field ' + className;
  const caption = document.createElement('span');
  caption.textContent = label;
  const number = document.createElement('strong');
  number.textContent = value;
  field.append(number, caption);
  return field;
 }
 function classicOverview(page, pages){
  const blocks = page.columns.flat();
  const combatBlock = blocks.find(block => block.title === 'Боевые показатели');
  const combat = new Map(combatBlock.rows);
  const article = document.createElement('article');
  article.className = 'sheet classic-overview';
  const header = document.createElement('header');
  header.className = 'classic-header';
  const name = document.createElement('div');
  name.className = 'classic-name';
  if (page.portrait){
   const portrait = document.createElement('img');
   portrait.className = 'classic-name-portrait';
   portrait.src = page.portrait;
   portrait.alt = '';
   name.append(portrait);
  }
  const title = document.createElement('h1');
  title.textContent = page.title;
  const caption = document.createElement('span');
  caption.textContent = 'Имя персонажа';
  name.append(title, caption);
  const identity = document.createElement('div');
  identity.className = 'classic-identity';
  const [species, classAndLevel, background] = page.subtitle.split(' · ');
  identity.append(classicField('Класс и уровень', classAndLevel), classicField('Происхождение', background), classicField('Вид', species), classicField('Размер', combat.get('Размер')));
  header.append(name, identity);
  article.append(header);

  const skills = blocks.find(block => block.title.startsWith('Навыки'));
  const attacks = blocks.find(block => block.kind === 'armament' || block.title === 'Атаки');
  const character = blocks.find(block => block.title === 'Характер');
  const gearBlocks = pages.flatMap(sheet => sheet.columns.flat());
  const equipment = gearBlocks.find(block => block.kind === 'equipment');
  const proficiencies = gearBlocks.find(block => block.title === 'Владения и языки');
  const grid = document.createElement('div');
  grid.className = 'classic-grid';
  const left = document.createElement('div');
  left.className = 'classic-column classic-left';
  const center = document.createElement('div');
  center.className = 'classic-column classic-center';
  const right = document.createElement('div');
  right.className = 'classic-column classic-right';
  grid.append(left, center, right);
  article.append(grid);

  const checks = document.createElement('div');
  checks.className = 'classic-checks';
  const scores = document.createElement('section');
  scores.className = 'classic-scores';
  scores.setAttribute('aria-label', 'Характеристики');
  for (const ability of page.scores){
   const field = classicField(ability.name, ability.mod);
   const score = document.createElement('small');
   score.textContent = ability.score;
   field.append(score);
   scores.append(field);
  }
  const skillPanel = classicPanel('Навыки', 'classic-skills');
  skillPanel.append(tableView(skills));
  const skillNote = document.createElement('p');
  skillNote.className = 'classic-note';
  skillNote.textContent = '● владение · d20 + итоговый бонус';
  skillPanel.append(skillNote);
  checks.append(scores, skillPanel);
  left.append(checks);
  left.append(classicField('Пассивное Восприятие', combat.get('Пассивное Восприятие'), 'classic-passive'));
  if (proficiencies){
   const panel = classicPanel(proficiencies.title, 'classic-proficiencies');
   for (const text of proficiencies.paragraphs || []) panel.append(textParagraph(text));
   left.append(panel);
  }

  const defenses = document.createElement('section');
  defenses.className = 'classic-defenses';
  defenses.setAttribute('aria-label', 'Защита и движение');
  for (const [label, key] of [['КД', 'Класс доспеха'], ['Инициатива', 'Инициатива'], ['Скорость', 'Скорость']]){
   defenses.append(classicField(label, combat.get(key)));
  }
  center.append(defenses);
  const hp = classicPanel('Хиты', 'classic-hp');
  const maximumHp = textParagraph(combat.get('Максимум хитов'));
  maximumHp.setAttribute('aria-label', 'Максимум хитов ' + combat.get('Максимум хитов'));
  hp.append(maximumHp);
  const current = classicField('Текущие хиты', '');
  const temporary = classicField('Временные хиты', '');
  hp.append(current, temporary);
  center.append(hp);
  const resources = document.createElement('section');
  resources.className = 'classic-resources';
  resources.setAttribute('aria-label', 'Ресурсы и параметры');
  const primaryStats = ['Класс доспеха', 'Инициатива', 'Скорость', 'Размер', 'Максимум хитов', 'Пассивное Восприятие'];
  for (const [key, value] of combat){
   if (!primaryStats.includes(key)) resources.append(classicField(key, value));
  }
  center.append(resources);

  const attackPanel = classicPanel(attacks.title);
  const attackNotes = attacks.rows.length > 2
   ? classicPanel('Как читать атаки', 'classic-attack-notes')
   : attackPanel;
  if (attackNotes !== attackPanel) attackPanel.classList.add('classic-compact-attacks');
  for (const [weapon, type, formula, damage, damageType] of attacks.rows){
   const row = document.createElement('div');
   row.className = 'classic-attack';
   const weaponName = document.createElement('h3');
   const hands = attacks.weaponHands?.[weapon];
   weaponName.textContent = weapon + (hands ? ' (' + hands + ')' : '');
   if (hands){
    const mark = document.createElement('span');
    mark.className = 'weapon-equipped-mark';
    mark.setAttribute('aria-hidden', 'true');
    weaponName.className = 'weapon-name';
    weaponName.prepend(mark);
   }
   row.append(weaponName, textParagraph(type), textParagraph(formula));
   if(damage!=='—'||damageType!=='—')row.append(textParagraph(damage + ' · ' + damageType));
   attackPanel.append(row);
  }
  for (const text of attacks.paragraphs || []){
   const attackNote = document.createElement('p');
   attackNote.className = 'classic-note';
   attackNote.innerHTML = safeRich(engine.normalize(text));
   attackNotes.append(attackNote);
  }
  for (const text of attacks.afterTable || []) attackNotes.append(textParagraph(text));
  if (attackNotes !== attackPanel) left.append(attackNotes);
  center.append(attackPanel);
  if (equipment){
   const panel = classicPanel('Снаряжение', 'classic-equipment');
   const list = document.createElement('ul');
   for (const [item] of equipment.rows){
    const entry = document.createElement('li');
    entry.textContent = item;
    list.append(entry);
   }
   panel.append(list);
   for (const text of equipment.paragraphs.slice(0, 1)){
    const paragraph = document.createElement('p');
    paragraph.innerHTML = safeRich(text);
    panel.append(paragraph);
   }
   panel.append(textParagraph(equipment.afterTable[0]));
   const note = textParagraph('Цена и вес каждого предмета - на листе снаряжения.');
   note.className = 'classic-note';
   panel.append(note);
   center.append(panel);
  }

  const labels = ['Фишка · что сразу заметят', 'Причина · зачем рискует', 'Прошлое', 'Слабость'];
  if (character.text.length === 5) labels.unshift('Внешность');
  character.text.forEach((text, index) => {
   const panel = classicPanel(labels[index] || 'Характер', 'classic-trait');
   panel.append(textParagraph(text));
   if (index === character.text.length - 1){
    for (const rich of character.paragraphs || []){
     const paragraph = document.createElement('p');
     paragraph.innerHTML = safeRich(rich);
     panel.append(paragraph);
    }
   }
   right.append(panel);
  });
  const features = classicPanel('Умения и особенности', 'classic-features');
  for (const block of blocks.filter(block => ![combatBlock, skills, attacks, character].includes(block))){
   const heading = document.createElement('h3');
   heading.textContent = block.title;
   features.append(heading);
   for (const text of block.text || []) features.append(textParagraph(text));
   for (const rich of block.paragraphs || []){
    const paragraph = document.createElement('p');
    paragraph.innerHTML = safeRich(rich);
    features.append(paragraph);
   }
   if (block.rows?.length) features.append(tableView(block));
   for (const text of block.afterTable || []) features.append(textParagraph(text));
  }
  right.append(features);
  const footer = document.createElement('footer');
  footer.append(textParagraph('D&D · ' + page.label), textParagraph('1 / ' + pages.length));
  article.append(footer);
  return article;
 }
 function pageView(page,index,count,printIdentity,pages){
  if (index === 0 && page.layout === 'classic') return classicOverview(page, pages);
  const fragment=instantiate('page-template',{...page,number:index+1,count}),abilitySlot=fragment.querySelector('[data-slot="abilities"]');
  const printHeader=document.createElement('p');
  printHeader.className='character-print-header';
  printHeader.textContent=printIdentity;
  fragment.querySelector('.sheet').prepend(printHeader);
  if(page.resourceSummary){
   const header=fragment.querySelector('header'),heading=document.createElement('div');heading.className='section-heading';
   while(header.firstChild)heading.append(header.firstChild);
   const summary=document.createElement('aside');summary.className='ability-resource-summary';summary.setAttribute('aria-label','Максимумы ресурсов');
   const caption=document.createElement('span');caption.className='resource-summary-caption';caption.textContent='Максимум ресурсов';summary.append(caption);
   for(const resource of page.resourceSummary){
    const item=document.createElement('div');item.className='ability-resource';item.dataset.resource=resource.key;
    const number=document.createElement('div');number.className='ability-resource-count';number.textContent=String(resource.count);
    const label=document.createElement('span');label.textContent=resource.label;
    if(resource.key==='origin-spell-free')label.textContent=resource.label.replace(' · ','\n');
    item.append(label,number);summary.append(item);
   }
   if(!page.resourceSummary.length){const empty=document.createElement('span');empty.className='resource-summary-empty';empty.textContent='Без ограниченных ресурсов';summary.append(empty);}
   header.classList.add('header-with-resources');header.append(heading,summary);
  }

  if(page.scores?.length)fragment.querySelector('.sheet').classList.add('character-overview');
  if(page.scores?.length)for(const ability of page.scores)abilitySlot.append(instantiate('ability-template',ability));else abilitySlot.remove();
  const columns=fragment.querySelector('[data-slot="columns"]');columns.classList.add('columns-'+page.columns.length);
  const wideBlocks=page.columns.flat().filter(block=>block.span===2);
  if(wideBlocks.length){
   columns.classList.add('has-wide-blocks');
   const wide=document.createElement('div');wide.className='wide-blocks';
   for(const block of wideBlocks)wide.append(blockView(block));
   columns.append(wide);
  }
  page.columns.forEach((blocks,i)=>{const column=document.createElement('div');column.className='sheet-column column-'+i;for(const block of blocks)if(block.span!==2)column.append(blockView(block));columns.append(column);});
  return fragment;
 }
 async function readCharacter(){
  if(location.protocol==='file:')return JSON.parse(document.getElementById('character-json').textContent);
  const response=await fetch('character.json',{cache:'no-store'});
  if(!response.ok)throw Error('Данные персонажа недоступны.');
  return response.json();
 }
 async function start(){
  const views=await readCharacter();
  const mode=document.documentElement.dataset.mode,pages=mode==='advancement'?views.appendix:views.main;
  document.title=views.main[0].title+' · '+(mode==='advancement'?'2-й':'1-й')+' уровень';
  const ancestryAndClass=views.main[0].subtitle.split(' · ').slice(0,2).join(' · ').replace(/ \d+-го уровня$/, '');
  const printIdentity=document.title+' · '+ancestryAndClass;
  const target=document.getElementById('sheets');target.replaceChildren(...pages.map((page,i)=>pageView(page,i,pages.length,printIdentity,pages)));
  document.documentElement.dataset.ready='true';
  globalThis.dndSheet={views,render:()=>target.replaceChildren(...pages.map((page,i)=>pageView(page,i,pages.length,printIdentity,pages)))};
 }
 start().catch(error=>{const target=document.getElementById('load-error');target.hidden=false;target.textContent='Лист не заполнен: '+error.message;document.documentElement.dataset.ready='error';});
})();
