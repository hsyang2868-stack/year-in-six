import test from 'node:test';
import assert from 'node:assert/strict';
import {createAlbum,swapMemory} from '../public/core.js';
import {albumProgress,memoryState} from '../public/progress.js';

test('progress counts complete stories, optional feelings do not block completion',()=>{
 const album=createAlbum();let progress=albumProgress(album);assert.equal(progress.done,0);assert.equal(progress.next.page,1);
 album.frontCover.photo={};album.backCover.photo={};
 album.memories.forEach(m=>{m.photo={};m.title='제목';m.body='   ';});
 progress=albumProgress(album);assert.equal(progress.photos,8);assert.equal(progress.stories,0);assert.equal(progress.next.page,1);
 album.memories.forEach(m=>m.body='이야기');album.name='학생';album.growth='배운 점';
 progress=albumProgress(album);assert.equal(progress.done,16);assert.equal(progress.next.page,7);
 album.letter='응원';progress=albumProgress(album);assert.equal(progress.done,progress.total);assert.equal(progress.next,null);
 album.name=' ';assert.equal(albumProgress(album).next.page,0);
});
test('card status and next unfinished memory follow reordered work',()=>{
 const album=createAlbum(),m=album.memories[0];m.photo={};assert.equal(memoryState(m).label,'이야기를 더해요');
 m.title='첫 기억';assert.equal(memoryState(m).label,'이야기 쓰는 중');m.body='함께 달린 날';assert.ok(memoryState(m).complete);
 swapMemory(album,0,1);assert.equal(albumProgress(album).next.page,1);assert.equal(memoryState(album.memories[1]).label,'기억 완성');
 album.memories[1].body='';assert.equal(albumProgress(album).stories,0);
});
