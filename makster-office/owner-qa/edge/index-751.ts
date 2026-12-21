import {independentRequest} from './independent-751.mjs';
const options={bridgeHash:'ce63f94e1da61327226d9e994367ec02dc4263f90bd7517f9a6c7f4c72bccb64',schedulerHash:'8adca69375889a2951888eec2f0dcdc655627e8920442e845026b1da23aa06b9',url:Deno.env.get('SUPABASE_URL'),key:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')};
Deno.serve(req=>independentRequest(req,options));
