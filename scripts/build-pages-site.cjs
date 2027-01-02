// Package the unchanged main website plus an isolated, unlisted locked preview.
'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const config=require('./pages-preview.json');
function packageSite(production,preview,output){
  const roots=[production,preview,output].map(p=>path.resolve(p));
  [production,preview,output]=roots;
  if(roots.some((p,i)=>roots.some((other,j)=>i!==j&&(p===other||p.startsWith(other+path.sep)))))throw Error('Source and output directories must be separate.');
  if(!/^preview-[a-f0-9]{16}$/.test(config.previewPath)||!/^[A-Za-z0-9]+$/.test(config.storageNamespace)||config.storageNamespace==='CineMan')throw Error('Invalid preview configuration.');
  for(const root of [production,preview])for(const file of ['index.html','game.html','autosave.js','app.js','game.js','scripts/build-game-runtime.cjs'])if(!fs.existsSync(path.join(root,file)))throw Error('Missing source: '+file);
  if(fs.existsSync(output))throw Error('Output directory already exists; use a fresh directory.');
  const copy=(source,target)=>fs.cpSync(source,target,{recursive:true,filter:file=>!['.git','.github','node_modules'].includes(path.basename(file))});
  copy(production,output);
  const target=path.join(output,config.previewPath);
  if(fs.existsSync(target))throw Error('Preview path collides with a production file.');
  copy(preview,target);
  const edit=(file,transform)=>{const p=path.join(target,file),old=fs.readFileSync(p,'utf8'),next=transform(old);if(old===next)throw Error('Preview storage isolation did not match: '+file);fs.writeFileSync(p,next);};
  // Transform source scripts in the deployment copy only. Never rewrite main.
  edit('autosave.js',s=>{
    if(!s.includes("const DB_NAME = 'CineMan'")||!s.includes('cineman-autosave')||!s.includes('cineman.navigationCheckpoint'))throw Error('Review changed autosave storage keys before publishing.');
    return s.replace("const DB_NAME = 'CineMan'",`const DB_NAME = '${config.storageNamespace}'`).replaceAll('cineman-autosave','cineman-locked-preview-autosave').replaceAll('cineman.navigationCheckpoint','cineman-locked-preview.navigationCheckpoint');
  });
  edit('app.js',s=>s.replaceAll('cineman.selectedCinema','cineman-locked-preview.selectedCinema').replaceAll('cineman.confirmedCinema','cineman-locked-preview.confirmedCinema'));
  edit('game.js',s=>s.replaceAll('cineman.gameDraft.','cineman-locked-preview.gameDraft.'));
  execFileSync(process.execPath,[path.join(target,'scripts/build-game-runtime.cjs')],{stdio:'inherit'});
  execFileSync(process.execPath,[path.join(target,'scripts/build-game-runtime.cjs'),'--check'],{stdio:'inherit'});
  for(const file of ['index.html','game.html']){
    const p=path.join(target,file),html=fs.readFileSync(p,'utf8');
    if(!html.includes('</head>'))throw Error('Missing preview page head: '+file);
    fs.writeFileSync(p,html.replace('</head>','<meta name="robots" content="noindex, nofollow, noarchive">\n</head>'));
  }
  fs.writeFileSync(path.join(output,'.nojekyll'),'');
  console.log('Production: main at /; preview: locked at /'+config.previewPath+'/; independent storage: '+config.storageNamespace);
  return{production:output,preview:target,...config};
}
module.exports={packageSite};
if(require.main===module){if(process.argv.length!==5)throw Error('Usage: node scripts/build-pages-site.cjs MAIN_DIR LOCKED_DIR OUTPUT_DIR');packageSite(...process.argv.slice(2));}
