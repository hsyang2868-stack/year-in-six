import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../chatgpt-auth';
import {handleClassroom} from '../../../lib/classroom.mjs';
export const dynamic='force-dynamic';
async function handle(request:Request){return handleClassroom(request,{...env,localDev:import.meta.env.DEV},await getChatGPTUser());}
export const GET=handle;
export const POST=handle;
export const PUT=handle;
export const DELETE=handle;
