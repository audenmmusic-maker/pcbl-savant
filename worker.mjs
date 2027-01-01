// Fixed public tab. CSV preserves text records, SV/SVO, percentages and numbers
// in the same column without Google Visualization's type inference.
const source='https://docs.google.com/spreadsheets/d/1-wyh_XRSgYGF8GIynNH1ZYvm__1bf0m7bs0WNNWRmuk/export?format=csv&gid=308503953';
export default {async fetch(request,env){
 if(new URL(request.url).pathname!=='/api/pcbl-stats.csv')return env.ASSETS.fetch(request);
 if(request.method!=='GET')return new Response(null,{status:405});
 const res=await fetch(source,{redirect:'follow'});
 if(!res.ok||!res.headers.get('content-type')?.includes('text/csv'))return new Response('Sheet unavailable',{status:502});
 return new Response(res.body,{headers:{'content-type':'text/csv; charset=UTF-8','cache-control':'public, max-age=60','x-content-type-options':'nosniff'}});
}};
