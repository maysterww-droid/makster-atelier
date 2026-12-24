import {facebookRequest} from './facebook-752.mjs';
Deno.serve(req=>facebookRequest(req,{schedulerHash:'8adca69375889a2951888eec2f0dcdc655627e8920442e845026b1da23aa06b9',url:Deno.env.get('SUPABASE_URL'),key:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),metaRuntime:{appId:Deno.env.get('MAKSTER_META_APP_ID'),appSecret:Deno.env.get('MAKSTER_META_APP_SECRET')}}));
