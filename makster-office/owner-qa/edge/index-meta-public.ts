import {createMetaPublic} from './meta-public.mjs';
Deno.serve(createMetaPublic({url:Deno.env.get('SUPABASE_URL'),key:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),appSecret:Deno.env.get('MAKSTER_META_APP_SECRET')}));
