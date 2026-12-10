import React,{useEffect,useState} from 'react';
import {AbsoluteFill,Audio,Composition,Img,Sequence,continueRender,delayRender,interpolate,registerRoot,spring,staticFile,useCurrentFrame,useVideoConfig} from 'remotion';
import story from './scenes.json';

type ImageSource={asset:string;source:string;crop?:number[]};
type Scene={duration:number;start:number;title:string;sub:string;body?:string;size?:number;note?:string;image?:ImageSource;pair?:ImageSource[];voice:string;subtitles:{start:number;end:number;text:string}[]};
const colors={paper:'#f6f5ef',ink:'#214d42',muted:'#5d6b63',wash:'#e4ecdf',accent:'#aa4c31'};
const asset=(name:string)=>staticFile(`assets/${name}`);
function subtitleLines(text:string){const lines:string[]=[];let line='';for(const word of text.split(' ')){if(line&&Array.from(line+' '+word).length>54){lines.push(line);line=word;}else line+=(line?' ':'')+word;}if(line)lines.push(line);return lines.join('\n');}

function SceneView({scene,index,total,kind}:{scene:Scene;index:number;total:number;kind:'process'|'trailer'}){
 const frame=useCurrentFrame(),{fps}=useVideoConfig();
 const enter=spring({frame,fps,config:{damping:25,stiffness:100}});
 const opacity=interpolate(frame,[0,8],[0,1],{extrapolateRight:'clamp'});
 const subtitle=scene.subtitles.find(s=>frame/fps>=s.start&&frame/fps<s.end);
 return <AbsoluteFill style={{background:colors.paper,color:colors.ink,fontFamily:'MemorySans',fontWeight:450}}>
  <Audio src={asset(scene.voice)}/>
  <div style={{position:'absolute',top:43,left:74,right:74,display:'flex',justifyContent:'space-between',fontSize:24,color:colors.muted}}>
   <span>{kind==='process'?'개발 과정 · 2026.12.06–12.10':'초등 고학년을 위한 한 해 회고 앨범'}</span><span>{String(index+1).padStart(2,'0')} / {total}</span>
  </div>
  <div style={{position:'absolute',top:94,left:74,width:1772,fontSize:60,fontWeight:700,lineHeight:1.2,letterSpacing:-1.2,whiteSpace:'pre-line',opacity,transform:`translateY(${(1-enter)*18}px)`}}>{scene.title}</div>
  <div style={{position:'absolute',top:268,left:77,width:1766,fontSize:29,color:colors.muted}}>{scene.sub}</div>
  <div style={{position:'absolute',top:332,left:70,width:1780,height:508,opacity,transform:`translateY(${(1-enter)*12}px)`}}>
   {scene.pair?<div style={{display:'flex',gap:30}}>{scene.pair.map((p,j)=><div key={p.asset} style={{width:875,height:508,background:'#fff'}}><div style={{padding:'12px 24px',fontSize:25,fontWeight:650,color:j?colors.ink:colors.accent,borderBottom:'2px solid #e2e7de'}}>{j?'수정 후':'수정 전'}</div><Img src={asset(p.asset)} style={{width:827,height:422,objectFit:'contain',margin:'9px 24px'}}/></div>)}</div>:
    scene.image?<><div style={{position:'absolute',left:0,top:0,width:1110,height:508,background:'#fff'}}><Img src={asset(scene.image.asset)} style={{width:1074,height:484,objectFit:'contain',margin:'12px 18px'}}/></div><div style={{position:'absolute',left:1140,top:0,width:640,height:508,padding:'26px 28px',boxSizing:'border-box',background:colors.wash,fontSize:32,lineHeight:1.58,whiteSpace:'pre-line'}}>{scene.body}</div></>:
    <div style={{height:508,boxSizing:'border-box',padding:'28px 40px',background:colors.wash,fontSize:scene.size??38,lineHeight:1.68,whiteSpace:'pre-line'}}>{scene.body}</div>}
  </div>
  <div style={{position:'absolute',left:74,top:855,width:1770,fontSize:22,color:colors.muted}}>{scene.note??(scene.pair?'실제 수정 전후 캡처':scene.image?'실제 앱 화면 · 직접 제작한 예시 그림 사용':'요청문·작업 기록에 근거한 설명')}</div>
  <div style={{position:'absolute',left:70,right:70,top:900,height:112,boxSizing:'border-box',padding:'15px 36px',background:colors.ink,color:'#fffdf6',fontSize:30,lineHeight:1.35,display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center'}}><div style={{width:'100%',minWidth:0,whiteSpace:'pre-line',overflowWrap:'anywhere'}}>{subtitleLines(subtitle?.text??'')}</div></div>
  <div style={{position:'absolute',left:74,top:1033,fontSize:21,color:colors.muted}}>올해의 나 · 여섯 장의 기억</div><div style={{position:'absolute',right:74,top:1033,fontSize:21,color:colors.muted}}>예시 그림·가상 검수 자료 사용 | 한국어 합성음성</div>
 </AbsoluteFill>;
}

function Film({kind}:{kind:'process'|'trailer'}){
 const [fontHandle]=useState(()=>delayRender('Korean typeface'));
 useEffect(()=>{Promise.all([document.fonts.load('450 30px MemorySans'),document.fonts.load('700 60px MemorySans')]).then(()=>continueRender(fontHandle));},[fontHandle]);
 const scenes=story[kind] as Scene[],frame=useCurrentFrame(),{durationInFrames}=useVideoConfig();
 return <AbsoluteFill style={{background:colors.paper}}>
  <style>{`@font-face{font-family:MemorySans;src:url('${asset('NotoSansKR.ttf')}') format('truetype');font-weight:100 900;font-display:block;}`}</style>
  {scenes.map((s,i)=><Sequence key={i} from={s.start*24} durationInFrames={s.duration*24} premountFor={24}><SceneView scene={s} index={i} total={scenes.length} kind={kind}/></Sequence>)}
  <Audio src={asset(`${kind}-music.wav`)} volume={.2}/>
  <div style={{position:'absolute',bottom:0,left:0,width:`${100*frame/(durationInFrames-1)}%`,height:4,background:colors.accent}}/>
 </AbsoluteFill>;
}
const Root=()=> <><Composition id="ProcessFinal" component={Film} durationInFrames={4032} fps={24} width={1920} height={1080} defaultProps={{kind:'process' as const}}/><Composition id="TrailerFinal" component={Film} durationInFrames={1080} fps={24} width={1920} height={1080} defaultProps={{kind:'trailer' as const}}/></>;
registerRoot(Root);
