import assert from 'node:assert/strict';
const endpoint=process.env.DEMO_URL||'https://sheets-contact-mcp-demo.pages.dev/mcp';
async function rpc(method,params={}){
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json, text/event-stream'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
 if(!response.ok) throw Error('HTTP '+response.status);
 const body=await response.json();if(body.error) throw Error(body.error.message);return body.result;
}
const tools=await rpc('tools/list');
assert.deepEqual(tools.tools.map(t=>t.name),['search_contacts','add_contact']);
console.log('1. Discovered tools:',tools.tools.map(t=>t.name).join(', '));
const found=await rpc('tools/call',{name:'search_contacts',arguments:{query:'Ada'}});
const rows=JSON.parse(found.content[0].text);
assert.equal(rows[0].email,'ada@example.com');
console.log('2. Search result:',JSON.stringify(rows));
const added=await rpc('tools/call',{name:'add_contact',arguments:{name:'Demo Contact',email:'demo@example.com'}});
const result=JSON.parse(added.content[0].text);
assert.equal(result.persisted,false);
console.log('3. Simulated add:',JSON.stringify(result));
console.log('PASS: public demo only. No Google Sheet was accessed.');
