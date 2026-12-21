import {firstLiveRequest} from './first-live-75.mjs';
import {engine75Request} from './engine-75.mjs';
const options={bridgeHash:'ce63f94e1da61327226d9e994367ec02dc4263f90bd7517f9a6c7f4c72bccb64',url:Deno.env.get('SUPABASE_URL'),key:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),metaRuntime:{appId:Deno.env.get('MAKSTER_META_APP_ID'),appSecret:Deno.env.get('MAKSTER_META_APP_SECRET')}};
Deno.serve(req=>new URL(req.url).searchParams.get('route')?.startsWith('/first-live/')?firstLiveRequest(req,options):engine75Request(req,options));
