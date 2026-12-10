import html from '../../templates/teacher.html?raw';
import {getChatGPTUser,chatGPTSignInPath} from '../chatgpt-auth';
import {htmlHeaders} from '../../lib/security-headers.mjs';
export const dynamic='force-dynamic';
export async function GET(request:Request){const user=await getChatGPTUser();if(!user)return Response.redirect(new URL(chatGPTSignInPath('/teacher'),request.url),302);return new Response(html,{headers:htmlHeaders({'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store'})});}
