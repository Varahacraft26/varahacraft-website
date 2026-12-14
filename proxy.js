import {NextResponse} from 'next/server';
import {gate,staticSafety} from './engine/security.mjs';
export function proxy(req){
 const denied=gate(req);
 if(denied)return denied;
 const res=NextResponse.next();
 for(const [k,v] of Object.entries(staticSafety)) res.headers.set(k,v);
 return res;
}
export const config={matcher:'/assets/:path*'};
