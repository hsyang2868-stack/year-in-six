import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, Composition, Img, Sequence, continueRender, delayRender, interpolate, registerRoot, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import scripts from './scenes.json';

const color={bg:'#f6f5ef',ink:'#214d42',muted:'#5d6b63',green:'#e4ecdf',peach:'#f4d6bd'};
const asset=(name:string)=>staticFile(`assets/${name}`);
type Scene={title:string;sub:string;body?:string;size?:number;note?:string;asset?:string;duration:number;start:number;pair?:{asset:string;source:string;crop:number[]}[]};

const useFont=()=>{
  const [handle]=useState(()=>delayRender('Load bundled Korean font'));
  useEffect(()=>{
    Promise.all([document.fonts.load('450 40px MemorySans'),document.fonts.load('650 64px MemorySans')]).then(()=>continueRender(handle));
  },[handle]);
};

function Slide({scene,index,total,kind}:{scene:Scene;index:number;total:number;kind:string}){
  const frame=useCurrentFrame();
  const {fps}=useVideoConfig();
  const enter=spring({frame,fps,config:{damping:24,stiffness:110}});
  const picture=spring({frame:frame-7,fps,config:{damping:25,stiffness:95}});
  const opacity=interpolate(frame,[0,10],[0,1],{extrapolateRight:'clamp'});
  return <AbsoluteFill style={{background:color.bg,color:color.ink,fontFamily:'MemorySans',fontWeight:450}}>
    <div style={{position:'absolute',left:70,top:47,borderRadius:28,background:color.green,padding:'10px 25px',fontSize:26}}>{kind==='process'?'개발 과정 · 실제 개선 기록':'올해의 나 · 서비스 소개'}</div>
    <div style={{position:'absolute',left:74,top:115,width:1780,opacity,transform:`translateY(${(1-enter)*22}px)`}}>
      <div style={{fontSize:64,fontWeight:650,lineHeight:1.18,whiteSpace:'pre-line',letterSpacing:-1.5}}>{scene.title}</div>
    </div>
    <div style={{position:'absolute',left:77,top:286,fontSize:30,color:color.muted,opacity}}>{scene.sub}</div>
    <div style={{position:'absolute',left:70,top:366,width:1780,height:595,opacity:picture,transform:`translateY(${(1-picture)*20}px)`}}>
      {scene.pair ? <>
        {scene.pair.map((item,j)=><div key={item.asset} style={{position:'absolute',left:j*910,top:0,width:870,height:532,borderRadius:25,background:'#fff'}}>
          <div style={{position:'absolute',left:24,top:16,padding:'6px 24px',borderRadius:20,background:j?color.green:color.peach,fontSize:27,fontWeight:650}}>{j?'수정 후':'수정 전'}</div>
          <Img src={asset(item.asset)} style={{position:'absolute',left:25,top:82,width:820,height:430,objectFit:'contain'}}/>
        </div>)}
        <div style={{position:'absolute',left:6,top:553,fontSize:28,lineHeight:1.4}}>{scene.note}</div>
      </> : scene.asset ? <>
        <Img src={asset(scene.asset)} style={{position:'absolute',left:10,top:0,width:1100,height:595,objectFit:'contain',transform:`scale(${1+Math.min(frame/1200,.018)})`}}/>
        <div style={{position:'absolute',left:1160,top:0,width:620,height:595,borderRadius:30,background:color.green,padding:'38px 40px',boxSizing:'border-box',fontSize:38,lineHeight:1.55,whiteSpace:'pre-line'}}>{scene.body}</div>
      </> : <div style={{position:'absolute',inset:0,borderRadius:32,background:color.green,padding:'45px 54px',boxSizing:'border-box',fontSize:scene.size??43,lineHeight:1.75,whiteSpace:'pre-line'}}>{scene.body}</div>}
    </div>
    <div style={{position:'absolute',left:70,right:70,top:1005,height:2,background:'#d3dbd0'}}/>
    <div style={{position:'absolute',left:74,top:1020,fontSize:24,color:color.muted}}>올해의 나 · 여섯 장의 기억  |  예시 그림 사용</div>
    <div style={{position:'absolute',right:85,top:1020,fontSize:24,color:color.muted}}>{String(index+1).padStart(2,'0')} / {String(total).padStart(2,'0')}</div>
  </AbsoluteFill>;
}

function Film({kind}:{kind:'process'|'trailer'}){
  useFont();
  const frame=useCurrentFrame();
  const {durationInFrames}=useVideoConfig();
  const scenes=scripts[kind] as Scene[];
  return <AbsoluteFill style={{background:color.bg}}>
    <style>{`@font-face{font-family:MemorySans;src:url('${asset('NotoSansKR.ttf')}') format('truetype');font-weight:100 900;font-display:block;}`}</style>
    {scenes.map((scene,i)=><Sequence key={i} from={scene.start*24} durationInFrames={scene.duration*24} premountFor={24}><Slide scene={scene} index={i} total={scenes.length} kind={kind}/></Sequence>)}
    <Audio src={asset(`${kind}-music.wav`)}/>
    <div style={{position:'absolute',bottom:0,left:0,height:5,width:`${100*frame/(durationInFrames-1)}%`,background:color.ink}}/>
  </AbsoluteFill>;
}

const Root=()=> <>
  <Composition id="Process" component={Film} durationInFrames={3600} fps={24} width={1920} height={1080} defaultProps={{kind:'process' as const}}/>
  <Composition id="Trailer" component={Film} durationInFrames={1080} fps={24} width={1920} height={1080} defaultProps={{kind:'trailer' as const}}/>
</>;
registerRoot(Root);
