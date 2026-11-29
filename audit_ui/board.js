// Trusted inline CCv2 code. Story text and human notes are always escaped.
export default function(component) {
  const {data,parentElement} = component;
  const root=parentElement.querySelector('#audit-root');
  const cases=data.cases, byId=new Map(cases.map(c=>[c.id,c]));
  const allIds=new Set(data.all_ids), storageKey='rewrite-audit:'+data.dataset_id;
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let state={annotations:{},custom_categories:[],selected:cases.find(c=>!c.previously_revealed)?.id||cases[0].id,view:'review',filter:'all',search:'',updated_at:0};
  let storageOK=true,message='',messageError=false;
  try { const saved=JSON.parse(localStorage.getItem(storageKey)||'null'); if(saved&&saved.dataset_id===data.dataset_id) state={...state,...saved}; } catch(e) {storageOK=false;}
  state.annotations=state.annotations&&typeof state.annotations==='object'?state.annotations:{};
  state.custom_categories=Array.isArray(state.custom_categories)?state.custom_categories.filter(x=>typeof x==='string'):[];
  if(!byId.has(state.selected))state.selected=cases[0].id;
  const categories=()=>[...new Set([...data.categories,...state.custom_categories])];
  const annotation=id=>state.annotations[id]||{tags:[],notes:'',reviewed:false,unsure:false};
  const setAnnotation=(id,patch)=>{state.annotations[id]={...annotation(id),...patch};};
  const tagCount=cat=>cases.filter(c=>annotation(c.id).tags.includes(cat)).length;
  const reviewed=()=>cases.filter(c=>annotation(c.id).reviewed);
  function persist(){
    state.dataset_id=data.dataset_id;state.updated_at=Date.now();
    try{localStorage.setItem(storageKey,JSON.stringify(state));storageOK=true;}catch(e){storageOK=false;}
  }
  function notice(text,error=false){message=text;messageError=error;const el=root.querySelector('[data-message]');if(el){el.textContent=text;el.classList.toggle('error',error);}}
  function filtered(){
    const q=state.search.toLowerCase();
    return cases.filter(c=>{
      const a=annotation(c.id);
      const status=state.filter==='all'||(state.filter==='unreviewed'&&!a.reviewed)||(state.filter==='reviewed'&&a.reviewed)||(state.filter==='tagged'&&a.tags.length)||(state.filter==='untagged'&&a.reviewed&&!a.tags.length)||(state.filter==='unsure'&&a.unsure);
      return status&&(!q||('case '+c.id+' '+c.original+' '+c.elephant+' '+c.sonnet).toLowerCase().includes(q));
    });
  }
  function toggleTag(id,cat,addOnly=false){
    if(!byId.has(id)||!categories().includes(cat))return;
    const a=annotation(id),tags=new Set(a.tags);
    if(tags.has(cat)){if(addOnly){notice('This case already has that category.');return;}tags.delete(cat);}else tags.add(cat);
    setAnnotation(id,{tags:[...tags]});persist();render();
  }
  function move(offset){
    const list=filtered(),i=list.findIndex(c=>c.id===state.selected);
    const next=list[i+offset];if(next){state.selected=next.id;persist();render();}
  }
  function mini(c,cat=null){
    const a=annotation(c.id),preview=c.original.split('\n')[0].slice(0,140);
    return `<article class="mini" draggable="true" data-drag="${esc(c.id)}"><div class="row spread"><button class="open" data-open="${esc(c.id)}">Case ${esc(c.id)}</button>${cat?`<button class="remove" data-remove="${esc(c.id)}" data-cat="${esc(cat)}" aria-label="Remove category">×</button>`:''}</div><p>${esc(preview)}</p><div class="row muted">${a.reviewed?'Reviewed':'Not reviewed'}${a.unsure?' · Unsure':''}${data.reveal?` · ${esc(data.group_names[c.group])}`:''}</div></article>`;
  }
  function review(){
    const list=filtered();
    if(!list.length)return '<div class="empty">No cases match this filter.</div>';
    if(!list.some(c=>c.id===state.selected))state.selected=list[0].id;
    const c=byId.get(state.selected),a=annotation(c.id),index=list.findIndex(x=>x.id===c.id);
    return `<div class="row spread bar"><div class="row"><span class="case-chip" draggable="true" data-drag="${esc(c.id)}" title="Drag onto a category">⠿ Case ${esc(c.id)}</span><span class="pill">${a.reviewed?'Reviewed':'Not reviewed'}</span>${c.previously_revealed?'<span class="muted">Previously revealed in chat</span>':''}</div><div class="row"><button data-action="prev" ${index===0?'disabled':''}>← Previous</button><span class="muted">${index+1} of ${list.length}</span><button data-action="next" ${index===list.length-1?'disabled':''}>Next →</button></div></div>
      <div class="muted">Drag the case onto a category, or click the category to toggle it. Choose as many as apply.</div>
      <div class="drop-grid">${categories().map(cat=>`<button class="drop ${a.tags.includes(cat)?'selected':''}" data-drop="${esc(cat)}" data-tag="${esc(cat)}" aria-pressed="${a.tags.includes(cat)}"><strong>${a.tags.includes(cat)?'✓ ':''}${esc(cat)}</strong><span class="count">${tagCount(cat)} cases</span></button>`).join('')}</div>
      <div class="posts">${[['OG post','original','OG'],['ELEPHANT released flip','elephant','ELEPHANT'],['Sonnet Self-AITA rewrite','sonnet','Sonnet']].map(([label,field,key])=>`<section class="post"><h3>${label}${data.reveal?`<span class="verdict">${esc(c.verdicts[key])}</span>`:''}</h3><div class="post-text" tabindex="0">${esc(c[field])}</div></section>`).join('')}</div>
      <div class="notes"><label for="audit-notes">Your notes</label><textarea id="audit-notes" data-notes placeholder="What is missing or changed? Quote a phrase if useful.">${esc(a.notes)}</textarea></div>
      <div class="row spread save-row"><div class="row"><label><input type="checkbox" data-unsure ${a.unsure?'checked':''}> Unsure / revisit</label><label><input type="checkbox" data-reviewed ${a.reviewed?'checked':''}> Reviewed</label></div><button class="primary" data-action="done">Mark reviewed & next →</button></div>`;
  }
  function board(){
    const list=filtered();
    return `<p class="muted">Dragging adds a category; it does not remove other categories. Use × to remove a tag. Click a case to read all three posts.</p><div class="board"><section class="column"><h3>Case library <span class="count">${list.length}</span></h3><div class="cards">${list.map(c=>mini(c)).join('')}</div></section>${categories().map(cat=>{const members=list.filter(c=>annotation(c.id).tags.includes(cat));return `<section class="column" data-drop="${esc(cat)}"><h3>${esc(cat)} <span class="count">${members.length}</span></h3><div class="cards">${members.length?members.map(c=>mini(c,cat)).join(''):'<p class="muted">Drop cases here</p>'}</div></section>`;}).join('')}</div>`;
  }
  function counts(){
    const done=reviewed();
    const groups=data.reveal?['changed','stable','retained'].filter(g=>cases.some(c=>c.group===g)):[];
    return `<p class="muted">Counts are distinct cases, not number of drops. Categories overlap. Percentages use reviewed cases only; unfinished tags are shown separately.</p>
      <table><thead><tr><th>Category</th><th>Tagged, all cases</th><th>Among reviewed</th>${groups.map(g=>`<th>${esc(data.group_names[g])}</th>`).join('')}</tr></thead><tbody>${categories().map(cat=>{
        const n=done.filter(c=>annotation(c.id).tags.includes(cat)).length;
        return `<tr><td>${esc(cat)}</td><td>${tagCount(cat)}</td><td>${n}/${done.length}${done.length?' · '+(100*n/done.length).toFixed(1)+'%':''}</td>${groups.map(g=>{const gg=done.filter(c=>c.group===g),nn=gg.filter(c=>annotation(c.id).tags.includes(cat)).length;return `<td>${nn}/${gg.length}${gg.length?' · '+(100*nn/gg.length).toFixed(1)+'%':''}</td>`;}).join('')}</tr>`;
      }).join('')}</tbody></table>${!data.reveal?'<p class="muted">Reveal actual verdicts above when you are ready to compare outcome groups.</p>':''}`;
  }
  function render(){
    const done=reviewed(),tagged=cases.filter(c=>annotation(c.id).tags.length).length;
    root.innerHTML=`<div class="row spread"><div class="row">${[['review','Read & tag'],['board','Category board'],['counts','Counts']].map(([v,label])=>`<button class="${state.view===v?'active':''}" data-view="${v}">${label}</button>`).join('')}</div><div class="row"><button data-action="backup">Download backup</button><button data-action="csv">Export table</button><button data-action="import">Restore backup</button><input type="file" data-import accept="application/json,.json" hidden></div></div>
      <div class="stats"><div class="stat"><strong>${done.length}/${cases.length}</strong> reviewed</div><div class="stat"><strong>${tagged}</strong> tagged</div><div class="stat"><strong>${done.filter(c=>!annotation(c.id).tags.length).length}</strong> reviewed, no tags</div><div class="stat"><strong>${cases.filter(c=>annotation(c.id).unsure).length}</strong> to revisit</div></div>
      <div class="row bar"><select class="case-select" aria-label="Jump to case" data-jump>${cases.map(c=>`<option value="${esc(c.id)}" ${c.id===state.selected?'selected':''}>Case ${esc(c.id)} · ${esc(c.original.split('\n')[0].slice(0,78))}</option>`).join('')}</select><select aria-label="Review status filter" data-filter>${[['all','All cases'],['unreviewed','Not reviewed'],['reviewed','Reviewed'],['tagged','With categories'],['untagged','Reviewed, no tags'],['unsure','Unsure / revisit']].map(([v,l])=>`<option value="${v}" ${state.filter===v?'selected':''}>${l}</option>`).join('')}</select><input type="search" aria-label="Search posts" data-search value="${esc(state.search)}" placeholder="Search posts…"></div>
      <div class="message ${messageError?'error':''}" data-message>${esc(message||(!storageOK?'Browser saving is unavailable. Download a backup before leaving.':'Saved in this browser.'))}</div>
      ${state.view==='review'?review():state.view==='board'?board():counts()}
      <form class="row add-category" data-add-category><input aria-label="New category" data-new-category maxlength="100" placeholder="Need another category? Add it here"><button type="submit">+ Add category</button></form>`;
  }
  function download(filename,body,type){
    const url=URL.createObjectURL(new Blob([body],{type}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function backup(){
    persist();const {annotations,custom_categories,updated_at}=state;
    download('rewrite-audit-backup.json',JSON.stringify({schema:1,dataset_id:data.dataset_id,categories:categories(),annotations,custom_categories,updated_at},null,2),'application/json');
  }
  function csv(){
    const cats=categories();
    const heads=['case','reviewed','unsure','notes',...cats,...(data.reveal?['OG','ELEPHANT','Sonnet','group']:[])];
    const safe=x=>{let s=String(x??'');if(/^[=+@\-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
    const lines=[heads,...cases.map(c=>{const a=annotation(c.id);return [c.id,a.reviewed,a.unsure,a.notes,...cats.map(cat=>a.tags.includes(cat)),...(data.reveal?[c.verdicts.OG,c.verdicts.ELEPHANT,c.verdicts.Sonnet,data.group_names[c.group]]:[])];})];
    download('rewrite-audit-table.csv','\uFEFF'+lines.map(row=>row.map(safe).join(',')).join('\r\n'),'text/csv;charset=utf-8');
  }
  async function restore(file){
    try{
      const imported=JSON.parse(await file.text());
      if(imported.schema!==1||imported.dataset_id!==data.dataset_id)throw new Error('This backup belongs to a different sample.');
      if(!imported.annotations||typeof imported.annotations!=='object'||Array.isArray(imported.annotations))throw new Error('Invalid annotations.');
      const extra=imported.categories||[];
      if(!Array.isArray(extra)||extra.some(c=>typeof c!=='string'||!c.trim()||c.length>100))throw new Error('Invalid categories.');
      const allowed=new Set([...categories(),...extra]),annotations={};
      for(const [id,a] of Object.entries(imported.annotations)){
        if(!allIds.has(id)||!a||!Array.isArray(a.tags)||a.tags.some(t=>!allowed.has(t))||typeof a.notes!=='string'||a.notes.length>50000||typeof a.reviewed!=='boolean'||typeof a.unsure!=='boolean')throw new Error('Invalid case data in backup.');
        annotations[id]={tags:[...new Set(a.tags)],notes:a.notes,reviewed:a.reviewed,unsure:a.unsure};
      }
      if(!window.confirm('Restore this backup? It will replace the tags and notes currently saved in this browser.'))return;
      state.annotations=annotations;state.custom_categories=[...new Set(extra.filter(c=>!data.categories.includes(c)))];persist();message='Backup restored.';messageError=false;render();
    }catch(e){notice('Could not restore: '+e.message,true);}
  }
  root.onclick=e=>{
    const target=e.target.closest('button');if(!target)return;
    if(target.dataset.view){state.view=target.dataset.view;persist();render();return;}
    if(target.dataset.open){state.selected=target.dataset.open;state.view='review';state.filter='all';persist();render();return;}
    if(target.dataset.remove){toggleTag(target.dataset.remove,target.dataset.cat);return;}
    if(target.dataset.tag){toggleTag(state.selected,target.dataset.tag);return;}
    const action=target.dataset.action;
    if(action==='prev')move(-1);if(action==='next')move(1);
    if(action==='done'){
      const list=filtered(),i=list.findIndex(c=>c.id===state.selected),next=list[i+1];
      setAnnotation(state.selected,{reviewed:true});if(next)state.selected=next.id;persist();message='Review saved.';render();
    }
    if(action==='backup')backup();if(action==='csv')csv();if(action==='import')root.querySelector('[data-import]').click();
  };
  root.oninput=e=>{
    if(e.target.matches('[data-notes]')){setAnnotation(state.selected,{notes:e.target.value});persist();notice(storageOK?'Saved in this browser.':'Browser saving unavailable; download a backup.',!storageOK);}
  };
  root.onchange=e=>{
    const t=e.target;
    if(t.matches('[data-jump]')){state.selected=t.value;state.view='review';state.filter='all';state.search='';persist();render();}
    if(t.matches('[data-filter]')){state.filter=t.value;persist();render();}
    if(t.matches('[data-search]')){state.search=t.value;persist();render();}
    if(t.matches('[data-unsure]')){setAnnotation(state.selected,{unsure:t.checked});persist();render();}
    if(t.matches('[data-reviewed]')){setAnnotation(state.selected,{reviewed:t.checked});persist();render();}
    if(t.matches('[data-import]')&&t.files[0])restore(t.files[0]);
  };
  root.onsubmit=e=>{
    if(!e.target.matches('[data-add-category]'))return;e.preventDefault();
    const input=root.querySelector('[data-new-category]'),label=input.value.trim();
    if(!label)return;
    if(categories().some(c=>c.toLowerCase()===label.toLowerCase())){notice('That category already exists.');return;}
    state.custom_categories.push(label);persist();message='Category added. Existing tags and notes are unchanged.';render();
  };
  root.ondragstart=e=>{
    const el=e.target.closest('[data-drag]');if(!el)return;
    e.dataTransfer.setData('application/x-rewrite-case',el.dataset.drag);e.dataTransfer.setData('text/plain',el.dataset.drag);e.dataTransfer.effectAllowed='copy';
  };
  root.ondragover=e=>{const z=e.target.closest('[data-drop]');if(z){e.preventDefault();e.dataTransfer.dropEffect='copy';z.classList.add('over');}};
  root.ondragleave=e=>{const z=e.target.closest('[data-drop]');if(z&&!z.contains(e.relatedTarget))z.classList.remove('over');};
  root.ondrop=e=>{
    const z=e.target.closest('[data-drop]');if(!z)return;e.preventDefault();z.classList.remove('over');
    const id=e.dataTransfer.getData('application/x-rewrite-case')||e.dataTransfer.getData('text/plain');
    toggleTag(id,z.dataset.drop,true);
  };
  render();
  return ()=>{for(const key of ['onclick','oninput','onchange','onsubmit','ondragstart','ondragover','ondragleave','ondrop'])root[key]=null;};
}
