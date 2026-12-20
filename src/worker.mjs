import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {WebStandardStreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import {z} from 'zod';
import {contactSchema,demoStore,sheetsStore} from './contacts.mjs';
function makeServer(store){
 const server=new McpServer({name:'sheets-contact-bridge',version:'1.0.0'});
 const result=data=>({content:[{type:'text',text:JSON.stringify(data)}]});
 const safe=fn=>async args=>{try{return result(await fn(args));}catch{return {isError:true,content:[{type:'text',text:'Contact operation failed. Check connector configuration and permissions.'}]};}};
 server.registerTool('search_contacts',{description:'Search up to 50 contacts by name, email or company.',inputSchema:{query:z.string().max(120)}},safe(async({query})=>store.search(query)));
 server.registerTool('add_contact',{description:'Append one contact. In the public demo this is a simulation only.',inputSchema:contactSchema.shape},safe(async args=>store.add(contactSchema.parse(args))));
 return server;
}
export default {async fetch(request,env={}){
 const url=new URL(request.url);
 if(url.pathname==='/') return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Sheets Contact MCP Bridge</title><main style="font:18px/1.5 system-ui;max-width:48rem;margin:3rem auto;padding:1rem"><h1>Sheets Contact MCP Bridge</h1><p>A small MCP connector for searching and adding CRM contacts. The public demo uses synthetic data. Adds are simulated and never persisted.</p><p>Streamable HTTP endpoint <code>/mcp</code>. Tools <code>search_contacts</code> and <code>add_contact</code>. Delete and bulk operations are unavailable.</p><p>For a private, tested Google Sheets integration and setup guide, email <a href="mailto:jeremy@jeremycarter.ca">jeremy@jeremycarter.ca</a> for a scoped C$150 offer.</p></main></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
 if(url.pathname!=='/mcp') return new Response('Not found',{status:404});
 const origin=request.headers.get('origin');
 if(origin && origin!==url.origin) return new Response('Origin denied',{status:403});
 const privateMode=env.PRIVATE_MODE==='true';
 if(privateMode && (!env.CONNECTOR_TOKEN || request.headers.get('authorization')!=='Bearer '+env.CONNECTOR_TOKEN)) return new Response('Unauthorized',{status:401});
 if(request.method!=='POST') return new Response('Method not allowed',{status:405,headers:{Allow:'POST'}});
 if(Number(request.headers.get('content-length')||0)>32768) return new Response('Too large',{status:413});
 const body=await request.text(); if(body.length>32768) return new Response('Too large',{status:413});
 try{
  const server=makeServer(privateMode?sheetsStore(env):demoStore());
  const transport=new WebStandardStreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  await server.connect(transport);
  return await transport.handleRequest(new Request(request,{body}));
 }catch{return new Response('Connector unavailable',{status:503});}
}};
