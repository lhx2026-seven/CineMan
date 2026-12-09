// Re-encode the current registry only; archived artwork is retained untouched.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.join(__dirname,'..'),assets=path.join(root,'assets/cinemas');
const registry=JSON.parse(fs.readFileSync(path.join(root,'data/cinema-scenes.json'),'utf8'));
const sources=Object.values(registry.cinemas).flatMap(cinema=>Object.values(cinema.scenes).flatMap(asset=>[asset,...(asset.fullHouse?[asset.fullHouse]:[])]));
const checking=process.argv.includes('--check');let total=0,count=0;
fs.mkdirSync(path.join(assets,'optimized'),{recursive:true});
for(const {folder,file,widths}of sources)for(const width of widths){
 const source=path.join(assets,folder,file),target=path.join(assets,'optimized',file.replace('.webp',`-${width}.webp`));
 if(!fs.existsSync(source))throw Error(`Missing original: ${source}`);
 if(checking){if(!fs.existsSync(target))throw Error(`Missing responsive image: ${target}`);}
 else execFileSync('convert',[source,'-resize',`${width}x`,'-quality','80',target]);
 total+=fs.statSync(target).size;count++;
}
console.log(`${checking?'Checked':'Built'} ${count} current responsive WebP files (${Math.round(total/1024)} KiB); backups retained.`);
