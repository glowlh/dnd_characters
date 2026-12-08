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
  if(block.header?.includes('Урон')&&block.header?.includes('Тип атаки'))table.classList.add('attacks-table');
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
  if(block.cost){const mark=document.createElement('span');mark.className='cost-mark';mark.textContent=engine.normalize(block.cost);view.append(mark);}
  if(block.kind==='equipment')view.classList.add('equipment-panel');
  if(block.summary)view.classList.add('summary');
  if(block.rows?.length)view.classList.add('with-table');
  for(const text of block.text||[])if(text)body.append(textParagraph(text));
  for(const paragraph of block.paragraphs||[]){const p=document.createElement('p');p.innerHTML=safeRich(engine.normalize(paragraph));body.append(p);}
  if(block.rows?.length)body.append(tableView(block));
  for(const text of block.afterTable||[])body.append(textParagraph(text));
  return fragment;
 }
 function pageView(page,index,count,printIdentity){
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
  const target=document.getElementById('sheets');target.replaceChildren(...pages.map((page,i)=>pageView(page,i,pages.length,printIdentity)));
  document.documentElement.dataset.ready='true';
  globalThis.dndSheet={views,render:()=>target.replaceChildren(...pages.map((page,i)=>pageView(page,i,pages.length,printIdentity)))};
 }
 start().catch(error=>{const target=document.getElementById('load-error');target.hidden=false;target.textContent='Лист не заполнен: '+error.message;document.documentElement.dataset.ready='error';});
})();
