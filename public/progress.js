export function memoryState(memory){
 const story=!!memory.title.trim()&&!!memory.body.trim();
 return {story,complete:!!memory.photo&&story,label:!memory.photo?'사진을 골라요':story?'기억 완성':memory.title.trim()||memory.body.trim()?'이야기 쓰는 중':'이야기를 더해요'};
}
export function albumProgress(album){
 const photos=album.memories.filter(m=>m.photo).length+Number(!!album.frontCover?.photo)+Number(!!album.backCover?.photo);
 const stories=album.memories.filter(m=>memoryState(m).story).length;
 const cover=Number(!!album.title.trim()&&!!album.name.trim());
 const letters=[album.growth,album.letter].filter(value=>value.trim()).length;
 const done=photos+stories+cover+letters;
 const photo=album.memories.findIndex(m=>!m.photo),story=album.memories.findIndex(m=>!memoryState(m).story);
 const next=photo>=0?{page:photo+1,label:`기억 ${photo+1}의 사진을 골라 주세요.`}:!album.frontCover?.photo?{page:0,label:'앞표지 사진을 골라 주세요.'}:!album.backCover?.photo?{page:7,label:'뒤표지 사진을 골라 주세요.'}:story>=0?{page:story+1,label:`기억 ${story+1}의 제목과 이야기를 적어 주세요.`}:!cover?{page:0,label:'표지의 제목과 이름을 확인해 주세요.'}:letters<2?{page:7,label:!album.growth.trim()?'올해 성장한 점을 적어 주세요.':'내년의 나에게 편지를 적어 주세요.'}:null;
 return {photos,stories,cover,letters,done,total:17,next};
}
