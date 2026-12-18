import {createHandler} from './handler.mjs';
Deno.serve(createHandler({bridgeHash:'ce63f94e1da61327226d9e994367ec02dc4263f90bd7517f9a6c7f4c72bccb64',url:Deno.env.get('SUPABASE_URL'),key:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),openaiConfigured:Boolean(Deno.env.get('MAKSTER_OFFICE_OPENAI_API_KEY'))}));
