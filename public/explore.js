'use strict';

const stops = {
  calibers: {
    kind: 'Modern calibers',
    title: 'What’s in a cartridge name?',
    observe: '“Caliber” and “cartridge” are not synonyms. Caliber can describe a nominal size; a cartridge name identifies a particular designation. Think of 6.5 Creedmoor as the whole name, not just the number 6.5.',
    readingTitle: 'Read the terminology',
    explain: 'Names follow different conventions. Some use a number and a distinctive word, while some metric designations use two numbers. That is how the words are organized, not evidence that similarly named cartridges are interchangeable.',
    source: 'https://saami.org/glossary/caliber/',
    label: 'SAAMI definitions: caliber',
    extra: 'https://saami.org/glossary/cartridge/',
    extraLabel: 'SAAMI definitions: cartridge'
  },
  equipment: {
    kind: 'Modern equipment',
    title: 'Read the label, not the hype',
    observe: 'Start with the labels on observation optics. A name can combine a product family, a model and measurable properties. A label like 8×42 on binoculars describes two different properties, not a product generation.',
    readingTitle: 'Open the optics glossary',
    explain: 'Nikon’s sport-optics glossary separates magnification, front-lens diameter and field of view. Keeping those terms apart makes it easier to tell whether two sources are describing the same property.',
    source: 'https://imaging.nikon.com/sport-optics/guide/binoculars/glossary/',
    label: 'Nikon: observation optics terminology'
  },
  news: {
    kind: 'News & reviews · Selected reading',
    title: 'Two things to read',
    observe: 'This is a small, hand-picked shelf, not a live feed. Each link tells you who published it and what kind of evidence it contains.',
    readingTitle: 'Open the reading shelf',
    explain: 'The federation account is an organizer’s report on a completed competition. The second is a hands-on editorial review of a spotting-scope tripod, not a manufacturer announcement. Enter a note here to keep a question for the next item you read.',
    source: 'https://www.issf-sports.org/news/5339',
    label: 'November 2026 · Federation report · Doha world championships',
    extra: 'https://www.digitalcameraworld.com/cameras/tripods/vanguard-vesta-go-264cp-carbon-spotting-scope-travel-tripod-review',
    extraLabel: '29 November 2026 · Hands-on review · Spotting-scope tripod'
  },
  days: {
    kind: 'Range memories',
    title: 'A day worth remembering',
    observe: 'Think of one real or virtual range day you’d want to remember. It could be a place, a person you went with, a tradition you noticed, or a question you took home.',
    readingTitle: 'An idea for the notebook',
    explain: 'Give the memory a few words you could recognize later. You don’t need a score or a checklist: one thing that made the day distinct is enough.',
    source: null
  }
};

const el=id=>document.getElementById(id), key=id=>'range-day:hobby-notebook-v1:'+id, drafts=new Map();let current;
const note=el('note'),status=el('status');
function show(id){if(current)drafts.set(current,note.value);current=id;const d=stops[id];for(const part of ['kind','observe','explain'])el(part).textContent=d[part];el('stop-title').textContent=d.title;el('reading').open=false;el('reading-title').textContent=d.readingTitle;el('extra-row').hidden=!d.extra;if(d.extra){el('extra').href=d.extra;el('extra').textContent=d.extraLabel}else el('extra').removeAttribute('href');el('source').parentElement.hidden=!d.source;if(d.source){el('source').href=d.source;el('source').textContent=d.label}else el('source').removeAttribute('href');
document.querySelectorAll('[data-stop]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.stop===id));try{note.value=drafts.get(id)??localStorage.getItem(key(id))??'';status.textContent=''}catch{note.value=drafts.get(id)??'';status.textContent='This browser does not allow local notes.'}}
document.querySelectorAll('[data-stop]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.stop)));
el('save').addEventListener('click',()=>{try{if(note.value.trim()){localStorage.setItem(key(current),note.value);status.textContent=localStorage.getItem(key(current))===note.value?'Saved on this device.':'Not saved on this device.'}else{localStorage.removeItem(key(current));status.textContent=localStorage.getItem(key(current))===null?'Note cleared.':'Not cleared.'}}catch{status.textContent='Not saved on this device.'}});
note.addEventListener('input',()=>{status.textContent=''});show('calibers');
