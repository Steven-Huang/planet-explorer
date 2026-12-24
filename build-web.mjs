import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import { stops, habitats } from './src/data.js';
const root=process.cwd(), opt=path.join(root,'optimized'), dist=path.join(root,'web-build');
const manifest=JSON.parse(fs.readFileSync(path.join(opt,'manifest.json'),'utf8'));
if(fs.existsSync(dist)) fs.rmSync(dist,{recursive:true,force:true});
fs.mkdirSync(path.join(dist,'assets'),{recursive:true});
const publishFile=(p,prefix='')=>{const data=fs.readFileSync(p),name=prefix+createHash('sha256').update(data).digest('hex').slice(0,24)+path.extname(p);fs.writeFileSync(path.join(dist,'assets',name),data);return '/assets/'+name};
const solarPreviews=['planet0','planet1','planet2','world','planet4','planet5','planet6','planet7','planet8','moon'].map(name=>publishFile(path.join(opt,'preview-'+name+'.webp'),'solar-preview-'));
const plugin={name:'web-media',setup(builder){builder.onResolve({filter:/\.(jpg|png)$/},args=>{const file=path.basename(args.path);const name=(file==='world.jpg'&&args.importer.endsWith('/solar.js'))?'world-solar.webp':manifest.imageMapping[file]; if(!name)throw Error('Missing optimized web asset '+file);return {path:path.join(opt,name)};})}};
const js=(await build({entryPoints:['src/main.js'],define:{__WEB_SOLAR_PREVIEWS__:JSON.stringify(solarPreviews)},bundle:true,minify:true,write:false,outdir:dist,assetNames:'assets/[name]-[hash]',loader:{'.jpg':'file','.png':'file','.webp':'file'},plugins:[plugin],legalComments:'inline'})).outputFiles;
let entry;
for(const file of js){let rel=path.relative(dist,file.path);if(rel.endsWith('.js'))entry=publishFileFromBytes(file.contents,'.js');else{fs.mkdirSync(path.dirname(file.path),{recursive:true});fs.writeFileSync(file.path,file.contents);}}
function publishFileFromBytes(data,suffix){const name=createHash('sha256').update(data).digest('hex').slice(0,24)+suffix;fs.writeFileSync(path.join(dist,'assets',name),data);return '/assets/'+name}
if(!entry)throw Error('Missing JS entry');
const names=[...stops.flatMap(({id})=>['story-'+id,'quiz-'+id,'flip-'+id]),...Object.keys(habitats).map(x=>'place-'+x),...Array.from({length:10},(_,i)=>'space-'+i)];
const voiceTags=names.map(name=>`<script type="audio/mpeg" id="voice-${name}" data-src="${publishFile(path.join(opt,'mandarin',name+'.mp3'),'voice-')}"></script>`).join('\n');
const brand=publishFile(path.join(opt,'brand-s31.webp'),'brand-');
const css=fs.readFileSync('src/style.css','utf8')+`\n#solarBrand .sprite.s31{background-image:url(${brand});background-size:100% 100%;background-position:center}`;
let html=fs.readFileSync('src/index.html','utf8').replace('<body class="space">','<body class="space" data-online>').replace('</head>','<meta name="planet-build" content="online-fast-v1"></head>').replace('/*styles*/',()=>css).replace('<!--voices-->',()=>voiceTags).replace('<script>/*code*/</script>',`<script src="${entry}"></script>`);
if(html.includes('/*code*/'))throw Error('HTML script template mismatch');
const licenses=['three','lucide','world-atlas'].map(n=>n+'\n'+fs.readFileSync('node_modules/'+n+'/LICENSE','utf8'));
fs.writeFileSync(path.join(dist,'index.html'),html+'\n<!-- Natural Earth coastlines via world-atlas.\n'+licenses.join('\n')+'\n-->');
fs.writeFileSync(path.join(dist,'_headers'),'/\n  Cache-Control: no-cache, must-revalidate\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n');
console.log('Built web version',entry,'voice clips',names.length,'runtime assets',fs.readdirSync(path.join(dist,'assets')).length);
