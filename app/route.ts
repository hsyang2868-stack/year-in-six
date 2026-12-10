import html from '../public/album.html?raw';
import {htmlHeaders} from '../lib/security-headers.mjs';
export function GET(){return new Response(html,{headers:htmlHeaders({'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'})});}
