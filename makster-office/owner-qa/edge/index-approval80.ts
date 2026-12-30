import {request80} from './approval-80.mjs';
Deno.serve(req=>request80(req,{bridgeHash:'ce63f94e1da61327226d9e994367ec02dc4263f90bd7517f9a6c7f4c72bccb64',url:Deno.env.get('SUPABASE_URL'),key:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}));
