import {z} from 'zod';
export const contactSchema=z.object({name:z.string().trim().min(1).max(120),email:z.string().email().max(254),company:z.string().trim().max(120).default('')});
const demo=[{name:'Ada Example',email:'ada@example.com',company:'Example Studio'},{name:'Lin Example',email:'lin@example.com',company:'Example Works'}];
export function searchContacts(rows,query){
 const q=query.trim().toLowerCase();
 return rows.filter(r=>[r.name,r.email,r.company].some(v=>String(v??'').toLowerCase().includes(q))).slice(0,50);
}
export function demoStore(){return {
 async search(q){return searchContacts(demo,q);},
 async add(contact){return {contact,mode:'simulation',persisted:false};}
};}
export function sheetsStore(env,fetcher=fetch){
 const {GOOGLE_CLIENT_ID,GOOGLE_CLIENT_SECRET,GOOGLE_REFRESH_TOKEN,SPREADSHEET_ID,SHEET_NAME='Contacts'}=env;
 if(!GOOGLE_CLIENT_ID||!GOOGLE_CLIENT_SECRET||!GOOGLE_REFRESH_TOKEN||!SPREADSHEET_ID) throw Error('Google Sheets configuration is incomplete');
 const range=encodeURIComponent("'" + SHEET_NAME.replaceAll("'","''") + "'!A2:C10001");
 const base='https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(SPREADSHEET_ID)+'/values/';
 async function token(){
  const r=await fetcher('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:GOOGLE_CLIENT_ID,client_secret:GOOGLE_CLIENT_SECRET,refresh_token:GOOGLE_REFRESH_TOKEN,grant_type:'refresh_token'})});
  if(!r.ok) throw Error('Google authentication failed');
  const data=await r.json(); if(!data.access_token) throw Error('Google authentication failed');return data.access_token;
 }
 async function request(url,options={}){
  const access=await token();
  const r=await fetcher(url,{...options,headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'}});
  if(!r.ok) throw Error('Google Sheets request failed ('+r.status+')');
  return r.json();
 }
 return {
  async search(q){const data=await request(base+range);const rows=(data.values??[]).map(r=>({name:r[0]??'',email:r[1]??'',company:r[2]??''}));return searchContacts(rows,q);},
  async add(contact){
   if(env.ALLOW_ADD_CONTACT!=='true') throw Error('Contact writes are disabled');
   const target=encodeURIComponent("'"+SHEET_NAME.replaceAll("'","''")+"'!A:C");
   await request(base+target+':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',{method:'POST',body:JSON.stringify({values:[[contact.name,contact.email,contact.company]]})});
   return {contact,persisted:true};
  }
 };
}
