import {createHandler} from './handler.mjs';
import {engine75Request} from './engine-75.mjs';
import {independentRequest} from './independent-751.mjs';
const options={bridgeHash:'ce63f94e1da61327226d9e994367ec02dc4263f90bd7517f9a6c7f4c72bccb64',schedulerHash:'8adca69375889a2951888eec2f0dcdc655627e8920442e845026b1da23aa06b9',url:Deno.env.get('SUPABASE_URL'),key:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),metaRuntime:{appId:Deno.env.get('MAKSTER_META_APP_ID'),appSecret:Deno.env.get('MAKSTER_META_APP_SECRET')}};
const ownerOptions={...options,directMode:true,metaRuntime:{...options.metaRuntime,configId:Deno.env.get('MAKSTER_META_CONFIG_ID'),redirectUri:'https://makster-atelier-git-feature-makster-ai-office-7-ce2a84-makster.vercel.app/api/v1/smm/meta/auth/callback'}};
const owner=createHandler(ownerOptions);
Deno.serve(req=>{const route=new URL(req.url).searchParams.get('route')||'';return route.startsWith('/independent751/')?independentRequest(req,options):route.startsWith('/engine75/')?engine75Request(req,ownerOptions):owner(req);});
