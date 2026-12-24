import assert from 'node:assert/strict';
import {createB2Store,authorization} from './b2.mjs';

// AWS SigV4 known-answer (IAM ListUsers example from AWS documentation).
{
 const {header}=authorization({
  method:'GET',
  url:new URL('https://iam.amazonaws.com/?Action=ListUsers&Version=2010-05-08'),
  headers:{'content-type':'application/x-www-form-urlencoded; charset=utf-8',host:'iam.amazonaws.com','x-amz-date':'20150830T123600Z'},
  payloadHash:'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  region:'us-east-1',service:'iam',accessKey:'AKIDEXAMPLE',
  secretKey:'wJalrXUtnFEMI/K7MDENG+bPxRfiCYEXAMPLEKEY',
  date:new Date('2015-08-30T12:36:00Z')
 });
 assert.match(header,/Signature=5d672d79c15b13162d9279b0855cfba6789a8edb4c82c400e06b5924a6f2b5d7$/);
}

// In-memory S3-shaped mock: no network, no real credentials.
const objects=new Map();
let lastRequest;
const mockFetch=async(url,init={})=>{
 lastRequest={url:String(url),init};
 assert.match(init.headers.authorization,/^AWS4-HMAC-SHA256 Credential=test-key\/\d{8}\/us-east-005\/s3\/aws4_request/);
 const u=new URL(url);
 const key=decodeURIComponent(u.pathname.replace(/^\/varahacraft-storage\/?/,''));
 if(init.method==='GET'&&u.searchParams.get('list-type')==='2'){
  const prefix=u.searchParams.get('prefix')||'';
  const max=Number(u.searchParams.get('max-keys')||1000);
  const after=u.searchParams.get('continuation-token')||'';
  const keys=[...objects.keys()].filter(k=>k.startsWith(prefix)&&k>after).sort();
  const page=keys.slice(0,max),truncated=keys.length>max;
  const xml='<?xml version="1.0"?><ListBucketResult>'+page.map(k=>{
   const o=objects.get(k);
   return `<Contents><Key>${k}</Key><Size>${o.body.length}</Size><ETag>"${o.etag}"</ETag><LastModified>${o.modified}</LastModified></Contents>`;
  }).join('')+`<IsTruncated>${truncated}</IsTruncated>`+(truncated?`<NextContinuationToken>${page.at(-1)}</NextContinuationToken>`:'')+'</ListBucketResult>';
  return new Response(xml,{headers:{'content-type':'application/xml'}});
 }
 if(init.method==='PUT'){
  const body=Buffer.from(init.body);
  const etag='etag-'+objects.size+'-'+body.length;
  objects.set(key,{body,etag,modified:new Date().toISOString(),type:init.headers['content-type']});
  return new Response(null,{headers:{etag:'"'+etag+'"'}});
 }
 const object=objects.get(key);
 if(init.method==='HEAD'){
  if(!object)return new Response(null,{status:404});
  return new Response(null,{headers:{etag:'"'+object.etag+'"','content-length':String(object.body.length),'last-modified':object.modified,'content-type':object.type||'application/octet-stream'}});
 }
 if(init.method==='GET'){
  if(!object)return new Response('<Error><Code>NoSuchKey</Code></Error>',{status:404});
  const range=init.headers.range;
  if(range){
   const [,start,end]=range.match(/bytes=(\d*)-(\d*)/);
   const from=start?Number(start):0,to=end?Number(end):object.body.length-1;
   return new Response(object.body.subarray(from,to+1),{status:206,headers:{etag:'"'+object.etag+'"','content-range':`bytes ${from}-${to}/${object.body.length}`,'content-length':String(to-from+1)}});
  }
  return new Response(object.body,{headers:{etag:'"'+object.etag+'"','content-length':String(object.body.length),'last-modified':object.modified}});
 }
 if(init.method==='DELETE'){objects.delete(key);return new Response(null,{status:204})}
 throw Error('Unexpected mock request '+init.method);
};

const env={B2_KEY_ID:'test-key',B2_APPLICATION_KEY:'test-secret',B2_BUCKET_NAME:'varahacraft-storage',B2_ENDPOINT:'s3.us-east-005.backblazeb2.com',B2_REGION:'us-east-005'};
assert.equal(createB2Store({}),null);
const store=createB2Store(env,mockFetch);

await store.put('site/commits-v2/0001.json','{"a":1}',{access:'private',contentType:'application/json',allowOverwrite:false});
await assert.rejects(store.put('site/commits-v2/0001.json','{}',{allowOverwrite:false}),/precondition failed/);
const got=await store.get('site/commits-v2/0001.json',{access:'private',useCache:false});
assert.equal(await new Response(got.stream).text(),'{"a":1}');
assert.ok(got.blob.etag);
await assert.rejects(store.put('site/commits-v2/0001.json','{}',{allowOverwrite:true,ifMatch:'"stale"'}),/precondition failed/);
await store.put('site/commits-v2/0001.json','{"a":2}',{allowOverwrite:true,ifMatch:got.blob.etag,contentType:'application/json'});

await store.put('media/abcdefghij1234.mp4',Buffer.from('0123456789'),{access:'private',contentType:'video/mp4'});
const ranged=await store.get('media/abcdefghij1234.mp4',{access:'private',headers:{Range:'bytes=2-5'}});
assert.equal(lastRequest.init.headers.range,'bytes=2-5');
assert.equal(await new Response(ranged.stream).text(),'2345');
assert.equal(ranged.headers.get('content-range'),'bytes 2-5/10');
assert.equal(await store.get('media/missing-file.mp4'),null);
assert.equal((await store.head('media/abcdefghij1234.mp4')).size,10);
assert.equal(await store.head('media/missing-file.mp4'),null);

for(let i=0;i<3;i++)await store.put('traffic/2026-12-2'+i+'.json','{}',{allowOverwrite:false});
let page=await store.list({prefix:'traffic/',limit:2});
assert.equal(page.blobs.length,2);assert.equal(page.hasMore,true);
page=await store.list({prefix:'traffic/',limit:2,cursor:page.cursor});
assert.equal(page.blobs.length,1);assert.equal(page.hasMore,false);
assert.equal(page.blobs[0].pathname,'traffic/2026-12-22.json');

await store.del('media/abcdefghij1234.mp4');
assert.equal(await store.get('media/abcdefghij1234.mp4'),null);
await store.del('media/abcdefghij1234.mp4'); // delete is idempotent

const presigned=new URL(store.presignPut('media/abcdefghij1234.mp4',{contentType:'video/mp4',size:12345}));
assert.equal(presigned.host,'s3.us-east-005.backblazeb2.com');
assert.equal(presigned.pathname,'/varahacraft-storage/media/abcdefghij1234.mp4');
assert.equal(presigned.searchParams.get('X-Amz-Expires'),'900');
assert.equal(presigned.searchParams.get('X-Amz-SignedHeaders'),'content-length;content-type;host');
assert.match(presigned.searchParams.get('X-Amz-Signature'),/^[a-f0-9]{64}$/);
assert(!presigned.href.includes('test-secret'));

console.log('B2 SigV4 known-answer, adapter CRUD, preconditions, range, list pagination and presigned PUT passed with a mocked S3 endpoint.');
