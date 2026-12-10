import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';

const root=new URL('../',import.meta.url);
const read=file=>readFile(new URL(file,root),'utf8');
const catalog=JSON.parse(await read('src/locales/translations.json'));
const languages=['ru','en','uk','sv'];
const names={ru:'Русский',en:'English',uk:'Українська',sv:'Svenska'};
const labels={ru:'Язык сайта',en:'Site language',uk:'Мова сайту',sv:'Webbplatsens språk'};
const docLabels={ru:'Документация проекта',en:'Project documentation (Russian)',uk:'Документація проєкту (російською)',sv:'Projektdokumentation (på ryska)'};
const locales={ru:'ru_RU',en:'en_GB',uk:'uk_UA',sv:'sv_SE'};
const topLabels={ru:'Наверх',en:'Back to top',uk:'Нагору',sv:'Till toppen'};
// Translate complete source segments, never substrings or rendered DOM nodes.
// Missing entries fail the build, including SVG labels and accessibility copy.
const segment=/[А-Яа-яЁё][^<>{}'"`\r\n]*[А-Яа-яЁё]|[А-Яа-яЁё]/g;
function translate(source,lang){
  if(lang==='ru')return source;
  return source.replace(segment,text=>{
    const value=catalog[text]?.[lang];
    if(!value)throw new Error(`Missing ${lang} translation: ${text}`);
    if(/["'`\\<>]/.test(value))throw new Error(`Unsafe translation: ${text}`);
    return value;
  }).replaceAll(lang==='en'?'AI-support':'\0','AI support').replaceAll(lang==='en'?'IVF-clinics':'\0','IVF clinics');
}
const prefix=lang=>lang==='ru'?'':lang+'/';
function relative(from,to){return path.posix.relative(path.posix.dirname(from),to)||path.posix.basename(to);}
function switcher(lang,file,page){
  const links=languages.map(code=>`<a href="${relative(file,prefix(code)+page)}" data-language="${code}" lang="${code}" hreflang="${code}" ${code===lang?'aria-current="true"':''}>${names[code]} <span aria-hidden="true">${code===lang?'✓':code.toUpperCase()}</span></a>`).join('');
  return `<details class="language-switch"><summary aria-label="${labels[lang]}: ${names[lang]}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 7h14M5 17h14"/></svg><span>${lang.toUpperCase()}</span><span aria-hidden="true">⌄</span></summary><nav aria-label="${labels[lang]}">${links}</nav></details>`;
}

for(const lang of languages){
  for(const page of ['index.html','demo/index.html','404.html']){
    const file=prefix(lang)+page;
    let html=translate(await read('src/'+page),lang).replace('lang="ru"',`lang="${lang}"`).replace('content="ru_RU"',`content="${locales[lang]}"`).replace('type="module" src="/demo.js"','defer src="/demo.js"');
    html=html.replace(/(href|src)="(\/[^\"]*)"/g,(_,attribute,target)=>{
      const match=target.match(/^([^?#]*)(.*)$/);
      let pathname=match[1].slice(1),suffix=match[2];
      if(pathname===''||pathname.endsWith('/'))pathname+='index.html';
      if(['index.html','demo/index.html','404.html','demo.js'].includes(pathname))pathname=prefix(lang)+pathname;
      return `${attribute}="${relative(file,pathname)}${suffix}"`;
    });
    if(lang==='en')html=html.replace('A clear view of,<br>','A clear view of<br>').replace('EnbryonAI — a research project.','EnbryonAI is a research project.');
    if(lang==='sv')html=html.replace('En tydlig bild av,<br>','En tydlig bild av<br>').replace('EnbryonAI — ett forskningsprojekt.','EnbryonAI är ett forskningsprojekt.');
    html=html.replace('<main id="main">','<main id="main" tabindex="-1">');
    const control=switcher(lang,file,page);
    if(page==='demo/index.html')html=html.replace('<p class="sidebar-label">',control+'<p class="sidebar-label">');
    else if(page==='index.html')html=html.replace('</nav>','</nav>'+control);
    else html=html.replace('<main class="wrap section">',`<header class="wrap error-header">${control}</header><main class="wrap section">`);
    html=html.replace(/(<a href="https:\/\/docs.google.com[^>]+>)[^<]+(<\/a>)/,`$1${docLabels[lang]} ↗$2`);
    const alternates=languages.map(code=>`<link rel="alternate" hreflang="${code}" href="${relative(file,prefix(code)+page)}">`).join('');
    html=html.replace('</head>',`${alternates}<link rel="stylesheet" href="${relative(file,'languages.css')}"><script defer src="${relative(file,'languages.js')}"></script></head>`);
    html=html.replace('</body>',`<button class="back-to-top" type="button" hidden><span aria-hidden="true">↑</span>${topLabels[lang]}</button></body>`);
    await mkdir(new URL('dist/'+path.posix.dirname(file)+'/',root),{recursive:true});
    await writeFile(new URL('dist/'+file,root),html);
  }
  const js=translate(await read('src/demo.js'),lang);
  await writeFile(new URL('dist/'+prefix(lang)+'demo.js',root),js);
}
console.log(`Built ${languages.length} languages: landing, interactive demo and 404; ${Object.keys(catalog).length} translated text segments per language.`);
