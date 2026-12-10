import {readFile,stat} from 'node:fs/promises';
import {Script} from 'node:vm';
const base=new URL('../dist/',import.meta.url);
for(const lang of ['ru','en','uk','sv']){
  const prefix=lang==='ru'?'':lang+'/';
  for(const page of ['index.html','demo/index.html','404.html']){
    const route=prefix+page,location=new URL(route,base);
    const html=await readFile(location,'utf8');
    for(const required of [`lang="${lang}"`,'name="viewport"','<title>','<main','class="language-switch"'])if(!html.includes(required))throw new Error(`${route}: missing ${required}`);
    if(page!=='404.html'&&!html.includes('name="description"'))throw new Error(`${route}: missing description`);
    for(const match of html.matchAll(/(?:src|href)="([^"#][^"]*)"/g)){
      if(/^(https?:|data:)/.test(match[1]))continue;
      const target=new URL(match[1],location);target.search='';target.hash='';await stat(target);
    }
    if((html.match(/data-language=/g)||[]).length!==4)throw new Error(`${route}: language links missing`);
    const body=html.replace(/<details class="language-switch">[\s\S]*?<\/details>/g,'');
    if(['en','sv'].includes(lang)&&/[А-Яа-яЁё]/.test(body))throw new Error(`${route}: untranslated Russian`);
  }
  const js=await readFile(new URL(prefix+'demo.js',base),'utf8');new Script(js);
  if(['en','sv'].includes(lang)&&/[А-Яа-яЁё]/.test(js))throw new Error(`${lang}: untranslated demo text`);
  for(const marker of ['score:76','score:81','score:92','score:68','score:74','readState','popstate'])if(!js.includes(marker))throw new Error(`${lang}: missing invariant ${marker}`);
  for(const forbidden of ['fetch(','XMLHttpRequest','type="file"','mailto:'])if(js.includes(forbidden))throw new Error(`${lang}: unexpected network/upload feature`);
  console.log(`PASS ${lang}: 3 pages, local links, translations, metadata and demo syntax`);
}
new Script(await readFile(new URL('languages.js',base),'utf8'));
console.log('PASS: 4 complete languages; synthetic-only demo; portable static output in dist/.');
