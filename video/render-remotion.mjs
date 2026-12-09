import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {bundle} from '@remotion/bundler';
import {selectComposition,renderMedia,renderStill,ensureBrowser} from '@remotion/renderer';
const here=path.dirname(fileURLToPath(import.meta.url));
process.chdir(here);
const output=path.join(here,'output/remotion');
mkdirSync(output,{recursive:true});
const requested=process.argv.slice(2);
const preview=requested.includes('--preview');
const ensure=await ensureBrowser({browser:'chrome-headless-shell',logLevel:'info'});
const serveUrl=await bundle({entryPoint:path.join(here,'remotion/index.tsx'),publicDir:path.join(here,'public'),outDir:path.join(here,'remotion-bundle')});
const scenes=JSON.parse(readFileSync(path.join(here,'remotion/scenes.json'),'utf8'));
const report=[];
for(const [id,kind] of [['Process','process'],['Trailer','trailer']]){
  if(requested.some(v=>['process','trailer'].includes(v))&&!requested.includes(kind))continue;
  const composition=await selectComposition({serveUrl,id});
  // Render every scene midpoint independently for visual QA before encoding.
  for(let i=0;!requested.includes('--render-only')&&i<scenes[kind].length;i++){
    const scene=scenes[kind][i];
    await renderStill({serveUrl,composition,output:path.join(output,`${kind}-scene-${String(i+1).padStart(2,'0')}.png`),frame:scene.start*24+48,imageFormat:'png'});
  }
  if(!preview){
    let last=-1;
    await renderMedia({serveUrl,composition,codec:'h264',audioCodec:'aac',crf:22,pixelFormat:'yuv420p',outputLocation:path.join(output,`${kind}-remotion.mp4`),concurrency:4,onProgress:({progress})=>{const step=Math.floor(progress*10);if(step!==last){last=step;console.log(`${kind}: ${step*10}%`);}}});
  }
  report.push({id,renderer:'Remotion 4.0.549',durationSeconds:composition.durationInFrames/composition.fps,width:composition.width,height:composition.height,fps:composition.fps,previewOnly:preview});
  writeFileSync(path.join(output,`${kind}-timeline.json`),JSON.stringify(scenes[kind],null,2));
}
writeFileSync(path.join(output,preview?'preview-report.json':'render-report.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
