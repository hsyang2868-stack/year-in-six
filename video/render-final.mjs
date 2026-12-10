import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {bundle} from '@remotion/bundler';
import {ensureBrowser,selectComposition,renderStill,renderMedia} from '@remotion/renderer';
const here=path.dirname(fileURLToPath(import.meta.url));
process.chdir(here);
const output=path.join(here,'output/review-final');mkdirSync(output,{recursive:true});
const args=process.argv.slice(2),scenes=JSON.parse(readFileSync(path.join(here,'final/scenes.json'),'utf8'));
await ensureBrowser({browser:'chrome-headless-shell',logLevel:'info'});
const serveUrl=await bundle({entryPoint:path.join(here,'final/index.tsx'),publicDir:path.join(here,'final/public'),outDir:path.join(here,'final-bundle')});
const reports=[];
for(const [id,kind] of [['ProcessFinal','process'],['TrailerFinal','trailer']]){
 if(args.some(v=>['process','trailer'].includes(v))&&!args.includes(kind))continue;
 const composition=await selectComposition({serveUrl,id});
 if(!args.includes('--render-only'))for(let i=0;i<scenes[kind].length;i++){
  await renderStill({serveUrl,composition,frame:scenes[kind][i].start*24+60,output:path.join(output,`${kind}-scene-${String(i+1).padStart(2,'0')}.png`),imageFormat:'png'});
 }
 if(!args.includes('--preview')){
  let last=-1;
  await renderMedia({serveUrl,composition,codec:'h264',audioCodec:'aac',pixelFormat:'yuv420p',crf:22,concurrency:4,outputLocation:path.join(output,`${kind}-final.mp4`),onProgress:({progress})=>{const step=Math.floor(progress*20);if(step!==last){last=step;console.log(`${kind}: ${step*5}%`);}}});
 }
 reports.push({kind,id,duration:composition.durationInFrames/composition.fps,width:composition.width,height:composition.height,fps:composition.fps,narration:'Microsoft Heami, Korean, offline speech synthesis',previewOnly:args.includes('--preview')});
 writeFileSync(path.join(output,`${kind}-timeline.json`),JSON.stringify(scenes[kind],null,2));
}
writeFileSync(path.join(output,args.includes('--preview')?'preview-report.json':'render-report.json'),JSON.stringify(reports,null,2));
console.log(JSON.stringify(reports,null,2));
