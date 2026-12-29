// Precision Photo Studio: geometry-preserving, spatially bounded hybrid compositing.
// The old C image is a genuine generative reference, NOT a source of furniture pixels.
// These conservative author-reviewed safe-background polygons are tied to the exact original bytes.
// New/unverified sources must use full-frame non-generative protection; no guessed segmentation.
export const REVISION='precision-78-r1';
export const profiles={
 kitchen:{photoId:'MK-GLOSS-WALNUT-KITCHEN-01',sourceSha:'a1ac6d4d86b63d11bd794e16d9d56057c28754d68711ed9513e43631ca8ab343',referenceSha:'b7085a71f1a068ff96f25c004fb91bfabc98740b000f10bb3f829402d02268ae',title:'Кухня с островом',gamma:.88,gains:[.98,.995,1.055],lift:.035,local:.01,mode:'blend',alpha:.34,polygons:[[[.927,.09],[.987,.09],[.987,.69],[.917,.69]]]},
 wardrobe:{photoId:'MK-STRIPED-BEDROOM-01',sourceSha:'9ba8d6fe15e088f29467702aad8ab9a537487862e97e358fced923e2f579ab0e',referenceSha:'b579972fbe17233446a62bc61ebd22240eff93d32bad9945dfd25a106c0c61e1',title:'Встроенный белый шкаф',gamma:.59,gains:[1.005,1.02,1.035],lift:.055,local:.08,flash:22,mode:'blend',alpha:.32,polygons:[[[.715,.065],[.811,.065],[.792,.73],[.703,.73]]]},
 bedroom:{photoId:'MK-WHITE-BEDROOM-FURNITURE-01',sourceSha:'6c75425c0fcaba782c17f1ab7f5a5f2a8f399452011270f1b8cdd8dddafba55d',referenceSha:'120625db150dfcb4d929d6c59508c5e4acc1ea545b348f7e1b1bf3d06b1a6770',title:'Классический белый комод',gamma:.59,gains:[1.035,1.02,1.005],lift:.065,local:.035,mode:'illumination',alpha:.55,polygons:[[[.035,.025],[.965,.025],[.965,.095],[.035,.095]],[[.018,.12],[.095,.12],[.023,.34],[.018,.34]],[[.92,.13],[.982,.13],[.982,.34],[.972,.34]]]}
};
const clamp=(x,lo=0,hi=255)=>Math.max(lo,Math.min(hi,x));
const lum=(a,i)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];
const pointDist=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)};
export function maskValue(x,y,w,h,polygons,feather=28){
 let m=0;for(const normalized of polygons||[]){const poly=normalized.map(([u,v])=>[u*w,v*h]);let inside=false,dist=Infinity;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;dist=Math.min(dist,pointDist(x,y,a,b));}
 if(inside&&dist>1e-6){const t=clamp(dist/feather,0,1);m=Math.max(m,t*t*(3-2*t));}}return m;
}
const validate=p=>{if(!p||!Number.isInteger(p.width)||!Number.isInteger(p.height)||p.width<1||p.height<1||p.width*p.height>2500000||p.data.length!==p.width*p.height*4)throw Error('IMAGE_DIMENSIONS_REQUIRED');};
export function chooseProfile(example,sourceSha,referenceSha){const p=profiles[example];if(!p||sourceSha!==p.sourceSha)return {title:'Безопасная обработка оригинала',gamma:.86,gains:[1,1,1],lift:.02,local:0,mode:'fallback',alpha:0,polygons:[],maskVerified:false};return {...p,maskVerified:true,...(referenceSha===p.referenceSha?{}:{mode:'fallback',alpha:0,polygons:[]})};}
// Grid luminance means of the existing generative reference; the original high-frequency
// wallpaper pattern survives. Do not copy reference pattern in textured background mode.
function meanGrid(im,cols=24,rows=14){const v=new Float64Array(cols*rows),n=new Uint32Array(v.length);
 for(let y=0;y<im.height;y+=4)for(let x=0;x<im.width;x+=4){const k=Math.min(rows-1,Math.floor(y*rows/im.height))*cols+Math.min(cols-1,Math.floor(x*cols/im.width));v[k]+=lum(im.data,(y*im.width+x)*4);n[k]++}
 for(let i=0;i<v.length;i++)v[i]/=n[i]||1;return{v,cols,rows};}
function sampleGrid({v,cols,rows},x,y){const a=clamp(x*cols-.5,0,cols-1),b=clamp(y*rows-.5,0,rows-1),i=Math.floor(a),j=Math.floor(b),k=Math.min(cols-1,i+1),l=Math.min(rows-1,j+1),t=a-i,u=b-j;return(v[j*cols+i]*(1-t)+v[j*cols+k]*t)*(1-u)+(v[l*cols+i]*(1-t)+v[l*cols+k]*t)*u}
export function renderPrecision(source,reference,profile){
 validate(source);if(reference)validate(reference);const {width:w,height:h,data}=source,n=w*h,baseline=new Uint8Array(n*4),out=new Uint8Array(n*4),mask=new Uint8Array(n),gamma=profile.gamma||1;
 // Luminance-based deterministic tone adjustment, no spatial transform or invented details.
 const lut=Array.from({length:256},(_,i)=>255*Math.pow(i/255,gamma));let originalMean=0,finalMean=0;
 for(let y=0;y<h;y++){const yy=y/h;for(let x=0;x<w;x++){const i=(y*w+x)*4,xx=x/w,L=lum(data,i),base=lut[Math.round(L)],hotspot=Math.exp(-((xx-.43)**2/.08+(yy-.49)**2/.12)),T=base+(profile.lift+profile.local*(1-hotspot))*base*(1-base/255)-(profile.flash||0)*Math.exp(-((xx-.43)**2/.025+(yy-.65)**2/.08))*base/255,scale=(T+1)/(L+1);
 for(let k=0;k<3;k++)baseline[i+k]=Math.round(clamp(data[i+k]*scale*profile.gains[k]));baseline[i+3]=255;originalMean+=L;}}
 const bgAllowed=reference&&profile.maskVerified&&profile.alpha>0&&profile.polygons.length>0;
 const refGrid=bgAllowed&&profile.mode==='illumination'?meanGrid(reference):null,baseGrid=refGrid?meanGrid({data:baseline,width:w,height:h}):null;
 // Precompute polygon bounding boxes, avoid any reference sampling on protected pixels.
 const boxes=(profile.polygons||[]).map(p=>({p,x0:Math.min(...p.map(v=>v[0]))*w,x1:Math.max(...p.map(v=>v[0]))*w,y0:Math.min(...p.map(v=>v[1]))*h,y1:Math.max(...p.map(v=>v[1]))*h}));
 let edited=0,eligible=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=i*4;let weight=0;
 if(bgAllowed)for(const box of boxes){if(x>box.x0&&x<box.x1&&y>box.y0&&y<box.y1)weight=Math.max(weight,maskValue(x+.5,y+.5,w,h,[box.p]));}
 mask[i]=Math.round(weight*255);const a=mask[i]/255*profile.alpha;out[j]=baseline[j];out[j+1]=baseline[j+1];out[j+2]=baseline[j+2];out[j+3]=255;
 if(a>0){eligible++;const u=(x+.5)/w,v=(y+.5)/h;
  if(profile.mode==='illumination'){const delta=clamp(sampleGrid(refGrid,u,v)-sampleGrid(baseGrid,u,v),-24,24)*a;for(let k=0;k<3;k++)out[j+k]=Math.round(clamp(baseline[j+k]+delta));}
  else {const rx=clamp(Math.round(u*reference.width-.5),0,reference.width-1),ry=clamp(Math.round(v*reference.height-.5),0,reference.height-1),r=(ry*reference.width+rx)*4;
   // Difference cap and edge protection in the allowed background. Never import new strong edges.
   const g=(im,idx,step)=>Math.abs(lum(im.data,idx+step)-lum(im.data,idx-step));
   const bmag=x>0&&x<w-1&&y>0&&y<h-1?g({data:baseline},j,4)+g({data:baseline},j,w*4):999;
   const rmag=rx>0&&rx<reference.width-1&&ry>0&&ry<reference.height-1?g(reference,r,4)+g(reference,r,reference.width*4):999;
   const strength=a*clamp(1-Math.max(bmag,rmag)/45,0,1);
   for(let k=0;k<3;k++)out[j+k]=Math.round(clamp(baseline[j+k]+clamp(reference.data[r+k]-baseline[j+k],-42,42)*strength));
  }
  if(out[j]!==baseline[j]||out[j+1]!==baseline[j+1]||out[j+2]!==baseline[j+2])edited++;
 }finalMean+=lum(out,j);}
 return {width:w,height:h,data:out,baseline,mask,stats:{protectedFraction:1-eligible/n,allowedFraction:eligible/n,affectedByReferenceFraction:edited/n,originalMean:originalMean/n,finalMean:finalMean/n,method:edited>0?'HYBRID_AI_REFERENCE_COMPOSITE':'NON_GENERATIVE_ORIGINAL_ONLY'}};
}
// The independent checker reads original/expected tone, output and mask. Strong gradients
// are compared at the same coordinate, not by naive semantic counts. A mask is not a guarantee.
export function preliminaryGate(source,rendered,decoded){
 validate(source);validate(decoded);
 if(source.width!==decoded.width||source.height!==decoded.height||rendered.width!==source.width||rendered.height!==source.height)return {status:'REVISION_REQUIRED',reason:'DIMENSIONS_CHANGED',publicRelease:false};
 const w=source.width,h=source.height,n=w*h,{baseline,mask,data}=rendered;let protectedPixels=0,rawMismatch=0,totalError=0,large=0,strong=0,edgeMatch=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x,i=p*4;if(mask[p]!==0)continue;protectedPixels++;let err=0;
 for(let c=0;c<3;c++){if(data[i+c]!==baseline[i+c])rawMismatch++;err+=Math.abs(decoded.data[i+c]-baseline[i+c]);}totalError+=err/3;if(err/3>24)large++;
 if(x>1&&x<w-2&&y>1&&y<h-2&&mask[p-1]===0&&mask[p+1]===0&&mask[p-w]===0&&mask[p+w]===0){const dx=lum(baseline,i+4)-lum(baseline,i-4),dy=lum(baseline,i+w*4)-lum(baseline,i-w*4),m=Math.hypot(dx,dy);if(m>=22){strong++;const ax=lum(decoded.data,i+4)-lum(decoded.data,i-4),ay=lum(decoded.data,i+w*4)-lum(decoded.data,i-w*4),am=Math.hypot(ax,ay);if(am>=.4*m&&(dx*ax+dy*ay)/(m*am)>=.8)edgeMatch++;}}
 }
 const metrics={protectedPixels,protectedRawChannelMismatches:rawMismatch,meanProtectedEncodingError:totalError/Math.max(1,protectedPixels),largeProtectedErrorFraction:large/Math.max(1,protectedPixels),strongEdges:strong,protectedEdgeMatch:strong?edgeMatch/strong:null,protectedFraction:protectedPixels/n};
 const ok=protectedPixels/n>=.65&&rawMismatch===0&&metrics.meanProtectedEncodingError<=5&&metrics.largeProtectedErrorFraction<=.015&&strong>=100&&metrics.protectedEdgeMatch>=.92;
 return {status:ok?'PRECHECK_PASS_OWNER_QA_REQUIRED':'REVISION_REQUIRED',metrics,publicRelease:false,semantic:{handles:'VISUAL_QA_REQUIRED',elementCount:'VISUAL_QA_REQUIRED',geometry:'PIXEL_PROVENANCE_AND_EDGE_CHECK',texture:'PIXEL_PROVENANCE_AND_EDGE_CHECK',lighting:'VISUAL_QA_REQUIRED',artifacts:'VISUAL_QA_REQUIRED'}};
}
export function diagnostic(source,rendered,kind){
 const width=Math.min(768,source.width),height=Math.round(source.height*width/source.width),d=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const sx=Math.floor(x*source.width/width),sy=Math.floor(y*source.height/height),p=sy*source.width+sx,i=p*4,j=(y*width+x)*4,m=rendered.mask[p]/255;
 if(kind==='mask'){// Cyan: original protected, gold: region allowed for AI influence.
 const v=lum(source.data,i)*.32;d[j]=clamp(v+m*180);d[j+1]=clamp(v+(1-m)*105+m*95);d[j+2]=clamp(v+(1-m)*155); }
 else {const delta=(Math.abs(source.data[i]-rendered.data[i])+Math.abs(source.data[i+1]-rendered.data[i+1])+Math.abs(source.data[i+2]-rendered.data[i+2]))/3;const v=clamp(delta*3);d[j]=v;d[j+1]=clamp(v*.6);d[j+2]=28;}
 d[j+3]=255;}return {width,height,data:d};
}
