import {precisionRequest} from './precision-server-78.mjs';
import jpeg from 'npm:jpeg-js@0.4.4';
import webp from 'npm:@jsquash/webp@1.5.0/decode.js';
const options={bridgeHash:'ce63f94e1da61327226d9e994367ec02dc4263f90bd7517f9a6c7f4c72bccb64',schedulerHash:'8adca69375889a2951888eec2f0dcdc655627e8920442e845026b1da23aa06b9',url:Deno.env.get('SUPABASE_URL'),key:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')};
Deno.serve(req=>precisionRequest(req,options,{codec:jpeg,decode:async (bytes,mime)=>mime==='image/jpeg'?jpeg.decode(bytes,{useTArray:true}):mime==='image/webp'?await webp(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)):Promise.reject(Error('FORMAT_REVIEW_REQUIRED'))}));

