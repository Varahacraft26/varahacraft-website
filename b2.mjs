// Backblaze B2 (S3-compatible API) store adapter.
// Implements the same {get,list,put,del,head} interface the site previously
// got from @vercel/blob, so storage.mjs/auth.mjs need no changes.
// No SDK dependency: requests are signed with AWS Signature Version 4
// using node:crypto only.
//
// Known B2 limitation: the S3 API does not support conditional writes
// (If-None-Match / If-Match on PutObject return 501), so create-only and
// compare-and-swap puts are emulated with a HEAD probe before the PUT.
// That is best-effort: two writers racing in the probe->PUT window can
// still both succeed (B2 keeps both as versions; latest wins). Callers
// already re-read and verify after failed saves.
import {createHash,createHmac} from 'node:crypto';

const sha256=data=>createHash('sha256').update(data).digest('hex');
const hmac=(key,data)=>createHmac('sha256',key).update(data).digest();
// RFC 3986 strict encoding, as SigV4 requires.
const enc=value=>encodeURIComponent(value).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
const encodePath=path=>path.split('/').map(enc).join('/');

function canonicalQuery(searchParams){
 return [...searchParams.entries()]
  .map(([k,v])=>[enc(k),enc(v)])
  .sort(([a],[b])=>a<b?-1:a>b?1:0)
  .map(([k,v])=>k+'='+v).join('&');
}

// Pure SigV4 header signing, exported for known-answer tests.
function authorization({method,url,headers,payloadHash,region,service='s3',accessKey,secretKey,date}){
 const amzDate=date.toISOString().replace(/[:-]|\.\d{3}/g,'');
 const day=amzDate.slice(0,8);
 const signed=Object.entries(headers).map(([k,v])=>[k.toLowerCase(),String(v).trim().replace(/\s+/g,' ')]).sort(([a],[b])=>a<b?-1:1);
 const signedHeaders=signed.map(([k])=>k).join(';');
 const canonical=[method,encodePath(url.pathname),canonicalQuery(url.searchParams),
  signed.map(([k,v])=>k+':'+v+'\n').join(''),signedHeaders,payloadHash].join('\n');
 const scope=`${day}/${region}/${service}/aws4_request`;
 const toSign=['AWS4-HMAC-SHA256',amzDate,scope,sha256(canonical)].join('\n');
 let key=hmac('AWS4'+secretKey,day);
 for(const part of [region,service,'aws4_request'])key=hmac(key,part);
 const signature=createHmac('sha256',key).update(toSign).digest('hex');
 return {amzDate,header:`AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`};
}

const xmlText=(xml,tag)=>{
 const match=xml.match(new RegExp('<'+tag+'>([\\s\\S]*?)</'+tag+'>'));
 return match?match[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&'):null;
};
const precondition=message=>{const error=new Error('precondition failed: '+message);error.name='BlobPreconditionFailedError';return error};

function createB2Store(env=process.env,fetchImpl=fetch){
 const clean=value=>String(value||'').trim();
 const keyId=clean(env.B2_KEY_ID),applicationKey=clean(env.B2_APPLICATION_KEY),bucket=clean(env.B2_BUCKET_NAME);
 const region=clean(env.B2_REGION)||'us-east-005';
 const endpoint=(clean(env.B2_ENDPOINT)||`s3.${region}.backblazeb2.com`).replace(/^https?:\/\//,'').replace(/\/+$/,'');
 if(!keyId||!applicationKey||!bucket||!endpoint)return null;
 const base=`https://${endpoint}/${enc(bucket)}`;
 const objectUrl=path=>new URL(base+'/'+encodePath(path));

 async function request(method,url,{headers={},body,payloadHash}={}){
  const date=new Date();
  const all={host:url.host,'x-amz-content-sha256':payloadHash||'UNSIGNED-PAYLOAD','x-amz-date':date.toISOString().replace(/[:-]|\.\d{3}/g,''),...headers};
  const {header}=authorization({method,url,headers:all,payloadHash:all['x-amz-content-sha256'],region,accessKey:keyId,secretKey:applicationKey,date});
  const init={method,headers:{...all,authorization:header}};
  if(body!==undefined){init.body=body;if(body&&typeof body==='object'&&typeof body.getReader==='function')init.duplex='half'}
  return fetchImpl(url,init);
 }
 async function fail(op,response){
  const text=await response.text().catch(()=>'');
  const code=xmlText(text,'Code')||'UnknownError';
  throw new Error(`B2 ${op} failed (${response.status} ${code}) keyIdLen=${keyId.length} keyIdPrefix=${keyId.slice(0,3)} region=${region} endpoint=${endpoint}`);
 }
 const meta=(path,response)=>({
  pathname:path,
  etag:response.headers.get('etag'),
  size:Number(response.headers.get('content-length'))||0,
  uploadedAt:response.headers.get('last-modified')?new Date(response.headers.get('last-modified')):new Date(0),
  contentType:response.headers.get('content-type')
 });

 async function head(path){
  const response=await request('HEAD',objectUrl(path));
  if(response.status===404)return null;
  if(!response.ok)await fail('head',response);
  return meta(path,response);
 }

 return {
  async get(path,opts={}){
   const headers={};
   if(opts.headers?.Range)headers.range=opts.headers.Range;
   const response=await request('GET',objectUrl(path),{headers});
   if(response.status===404)return null;
   if(!response.ok)await fail('get',response);
   return {stream:response.body,blob:meta(path,response),headers:response.headers};
  },
  async head(path){return head(path)},
  async put(path,body,opts={}){
   // Emulated preconditions (see header note): B2 S3 has no conditional PUT.
   if(opts.allowOverwrite===false||opts.ifMatch){
    const existing=await head(path);
    if(existing&&opts.allowOverwrite===false&&!opts.ifMatch)throw precondition('object already exists');
    if(opts.ifMatch&&existing?.etag!==opts.ifMatch)throw precondition('etag does not match');
   }
   let payload=body,payloadHash='UNSIGNED-PAYLOAD';
   const headers={};
   if(typeof body==='string'||body instanceof Uint8Array||body instanceof ArrayBuffer){
    payload=typeof body==='string'?Buffer.from(body):Buffer.from(body);
    payloadHash=sha256(payload);
    headers['content-length']=String(payload.length);
   }
   if(opts.contentType)headers['content-type']=opts.contentType;
   // opts.ttlDays is ignored: B2 has no per-object TTL; expiry is enforced
   // by the records themselves (owner sessions, shares, brief staging).
   const response=await request('PUT',objectUrl(path),{headers,body:payload,payloadHash});
   if(!response.ok)await fail('put',response);
   return {pathname:path,etag:response.headers.get('etag'),size:payload?.length??0,uploadedAt:new Date()};
  },
  async del(path){
   const response=await request('DELETE',objectUrl(path));
   if(!response.ok&&response.status!==404)await fail('delete',response);
  },
  async list({prefix='',limit=1000,cursor}={}){
   const url=new URL(base);
   url.searchParams.set('list-type','2');
   if(prefix)url.searchParams.set('prefix',prefix);
   url.searchParams.set('max-keys',String(Math.min(Math.max(limit,1),1000)));
   if(cursor)url.searchParams.set('continuation-token',cursor);
   const response=await request('GET',url);
   if(!response.ok)await fail('list',response);
   const xml=await response.text();
   const blobs=[...xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)].map(([,item])=>({
    pathname:xmlText(item,'Key'),
    size:Number(xmlText(item,'Size'))||0,
    etag:xmlText(item,'ETag'),
    uploadedAt:xmlText(item,'LastModified')?new Date(xmlText(item,'LastModified')):new Date(0)
   })).filter(v=>v.pathname);
   const hasMore=xmlText(xml,'IsTruncated')==='true';
   return {blobs,hasMore,cursor:hasMore?xmlText(xml,'NextContinuationToken'):undefined};
  },
  // Presigned PUT for direct browser upload. Content-Type and
  // Content-Length are signed, so the browser cannot change either.
  presignPut(path,{contentType,size,expiresSeconds=900}={}){
   const url=objectUrl(path);
   const date=new Date();
   const amzDate=date.toISOString().replace(/[:-]|\.\d{3}/g,'');
   const day=amzDate.slice(0,8);
   const headers={host:url.host};
   if(contentType)headers['content-type']=contentType;
   if(size)headers['content-length']=String(size);
   const signedHeaders=Object.keys(headers).sort().join(';');
   url.searchParams.set('X-Amz-Algorithm','AWS4-HMAC-SHA256');
   url.searchParams.set('X-Amz-Credential',`${keyId}/${day}/${region}/s3/aws4_request`);
   url.searchParams.set('X-Amz-Date',amzDate);
   url.searchParams.set('X-Amz-Expires',String(expiresSeconds));
   url.searchParams.set('X-Amz-SignedHeaders',signedHeaders);
   const {header}=authorization({method:'PUT',url,headers,payloadHash:'UNSIGNED-PAYLOAD',region,accessKey:keyId,secretKey:applicationKey,date});
   url.searchParams.set('X-Amz-Signature',header.match(/Signature=([a-f0-9]+)/)[1]);
   return url.href;
  }
 };
}
export {createB2Store,authorization};
