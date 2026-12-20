import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
import {contactSchema,sheetsStore,searchContacts} from './contacts.mjs';
const call=(method,params={},env={},headers={})=>worker.fetch(new Request('https://example.test/mcp',{
 method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream',...headers},
 body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})
}),env);
test('lists only the two bounded tools',async()=>{
 const r=await call('tools/list');assert.equal(r.status,200);
 const data=await r.json();assert.deepEqual(data.result.tools.map(t=>t.name),['search_contacts','add_contact']);
});
test('search and simulated add use synthetic data',async()=>{
 let r=await call('tools/call',{name:'search_contacts',arguments:{query:'Ada'}});
 assert.match((await r.json()).result.content[0].text,/Ada Example/);
 r=await call('tools/call',{name:'add_contact',arguments:{name:'Test',email:'test@example.com'}});
 assert.equal(JSON.parse((await r.json()).result.content[0].text).persisted,false);
});
test('private mode rejects missing credentials and cross-origin calls',async()=>{
 assert.equal((await call('tools/list',{}, {PRIVATE_MODE:'true',CONNECTOR_TOKEN:'secret'})).status,401);
 assert.equal((await call('tools/list',{}, {},{Origin:'https://other.test'})).status,403);
});
test('validates input and blocks unapproved writes',async()=>{
 assert.equal(contactSchema.safeParse({name:'x',email:'bad'}).success,false);
 const store=sheetsStore({GOOGLE_CLIENT_ID:'x',GOOGLE_CLIENT_SECRET:'x',GOOGLE_REFRESH_TOKEN:'x',SPREADSHEET_ID:'x'},()=>{throw Error('unexpected network')});
 await assert.rejects(store.add({name:'x'}),/disabled/);
 assert.equal(searchContacts([{name:'Ada'}],'ada').length,1);
});
test('sheets append uses RAW and one row',async()=>{
 const calls=[];
 const store=sheetsStore({GOOGLE_CLIENT_ID:'x',GOOGLE_CLIENT_SECRET:'x',GOOGLE_REFRESH_TOKEN:'x',SPREADSHEET_ID:'x',ALLOW_ADD_CONTACT:'true'},async(url,opts)=>{
  calls.push([url,opts]);return Response.json(url.includes('oauth2')?{access_token:'test'}:{updates:{updatedRows:1}});
 });
 await store.add({name:'Test',email:'test@example.com',company:''});
 assert.match(calls[1][0],/valueInputOption=RAW/);
 assert.equal(JSON.parse(calls[1][1].body).values.length,1);
});
