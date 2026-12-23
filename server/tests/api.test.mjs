// Run it with: npm run api:test   (see run.sh)
const B=process.argv[2]+'/api/', B0=process.argv[3]+'/api/'; let ok=0,bad=0;
const t=(n,c,x='')=>{c?ok++:(bad++,console.log('FAIL',n,JSON.stringify(x)?.slice(0,300)))};
const call=async(m,p,b,tok,base=B)=>{const r=await fetch(base+p,{method:m,headers:{...(b!==undefined&&!(b instanceof FormData)?{'Content-Type':'application/json'}:{}),...(tok?{Authorization:'Bearer '+tok}:{})},body:b===undefined?undefined:b instanceof FormData?b:JSON.stringify(b)});const ct=r.headers.get('content-type')||'';return{s:r.status,h:r.headers,d:ct.includes('json')?await r.json():Buffer.from(await r.arrayBuffer())}};
let r=await call('GET','state'); const st=r.d;
t('visitor state',r.s===200&&st.books.length===8&&st.session===null&&!st.users.length&&!st.messages.length&&!st.orders.length&&st.categories.length===6,r);
t('empty maps are objects',JSON.stringify([st.library,st.favorites,st.progress])==='[{},{},{}]',st.library);
t('arabic intact',st.settings.name.ar==='مكتبة الماهر');
// accounts
t('bad email',(await call('POST','register',{email:'x',password:'12345678'})).s===422);
t('weak pw',(await call('POST','register',{email:'a@b.co',password:'1234567'})).d.error==='weak_password');
r=await call('POST','register',{email:'Amina@Example.com',password:'reader-pass',name:'أمينة',role:'admin'}); const U=r.d.token; t('register',r.s===200&&/^[a-f0-9]{64}$/.test(U),r);
t('dup email',(await call('POST','register',{email:'amina@example.com',password:'reader-pass'})).s===409);
r=await call('GET','state',undefined,U); const uid=r.d.session; t('role cannot be chosen',r.d.users.length===1&&r.d.users[0].role==='user'&&r.d.users[0].name==='أمينة',r.d.users); t('no hash leak',!JSON.stringify(r.d).includes('$2y$'));
t('wrong pw',(await call('POST','login',{email:'amina@example.com',password:'nope'})).d.error==='wrong_login');
t('unknown = same error',(await call('POST','login',{email:'zz@example.com',password:'nope'})).d.error==='wrong_login');
r=await call('POST','login',{email:'admin@maktabad.test',password:'test-only-admin'}); const A=r.d.token; t('admin login',r.s===200,r);
r=await call('POST','register',{email:'other@example.com',password:'reader-pass'}); const O=r.d.token;
// admin routes closed
const adm=[['POST','admin/books',{}],['POST','admin/books/1',{}],['DELETE','admin/books/1'],['POST','admin/categories',{}],['POST','admin/categories/quran',{}],['DELETE','admin/categories/quran'],['POST','admin/settings',{}],['POST','admin/files',{}],['POST','admin/messages/1',{}],['DELETE','admin/messages/1']];
for(const[m,p,b]of adm){t('visitor '+m+p,(await call(m,p,b)).s===401);t('user '+m+p,(await call(m,p,b,U)).s===403);}
for(const[m,p,b]of[['POST','orders',{books:[1]}],['POST','favorites/1',{}],['POST','progress/1',{page:2}],['POST','me',{name:'x'}]])t('visitor '+p,(await call(m,p,b)).s===401);
// files + books
const fd=(bytes,name)=>{const f=new FormData();f.append('file',new Blob([bytes]),name);return f};
const pdf='%PDF-1.4 test body';
r=await call('POST','admin/files',fd(pdf,'كتاب.pdf'),A); const F=r.d; t('upload pdf',r.s===200&&F.kind==='PDF'&&F.name==='كتاب.pdf',r);
t('php refused',(await call('POST','admin/files',fd('<?php echo 1;','x.pdf'),A)).d.error==='bad_file');
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const book={title:{ar:'جديد',en:'New',so:''},author:{ar:'م'},description:{ar:"وصف ' OR 1=1"},price:3.5,category:'fiqh',pages:20,previewPages:5,colors:{c1:'#112233',c2:'url(x)',ink:'#ffffff'},status:'draft',cover:png,files:[F]};
r=await call('POST','admin/books',book,A); const id=r.d.id; t('create',r.s===200&&id>8,r);
r=await call('GET','state',undefined,A); let nb=r.d.books.find(b=>b.id===id); t('saved',nb&&nb.price===3.5&&nb.files.length===1&&nb.cover.startsWith('media/')&&nb.colors.c2==='#5e2a0d'&&nb.category==='fiqh'&&nb.description.ar==="وصف ' OR 1=1",nb);
t('cover served',(await call('GET',nb.cover)).h.get('content-type')==='image/png');
t('media traversal',(await call('GET','media/..%2f..%2f.env')).s===404);
t('draft hidden',!(await call('GET','state')).d.books.some(b=>b.id===id));
t('draft not buyable',(await call('POST','orders',{books:[id]},U)).d.error==='cart_changed');
t('svg refused',(await call('POST','admin/books/'+id,{...book,cover:'data:image/svg+xml;base64,PHN2Zz4='},A)).d.error==='bad_image');
t('no title',(await call('POST','admin/books',{...book,title:{}},A)).s===422); t('price 0',(await call('POST','admin/books',{...book,price:0},A)).d.error==='bad_price');
await call('POST','admin/books/'+id,{...nb,status:'published',cover:'http://x/api/'+nb.cover},A);
r=await call('GET','state'); t('published, cover+file kept',r.d.books.find(b=>b.id===id)?.cover===nb.cover&&r.d.books.find(b=>b.id===id).files.length===1);
t('file visitor',(await call('GET','files/'+F.key)).s===401); t('file non-buyer',(await call('GET','files/'+F.key,undefined,U)).s===403);
// buying
r=await call('POST','orders',{books:[id,1],total:0,method:'evc'},U); t('buy',r.s===200,r);
r=await call('GET','state',undefined,U); t('order total from server',r.d.orders[0].total===+(3.5+r.d.books.find(b=>b.id===1).price).toFixed(2)&&r.d.orders[0].demo===true,r.d.orders); t('library',r.d.library[uid].length===2,r.d.library);
t('buy twice',(await call('POST','orders',{books:[id]},U)).d.error==='cart_changed'); t('empty order',(await call('POST','orders',{books:[]},U)).s===422);
r=await call('GET','files/'+F.key,undefined,U); t('buyer reads file',r.s===200&&r.d.toString()===pdf&&r.h.get('content-type')==='application/pdf',r.s);
t('other user no file',(await call('GET','files/'+F.key,undefined,O)).s===403);
r=await call('GET','state',undefined,O); t('other sees nothing of Amina',!r.d.orders.length&&r.d.users.length===1&&!JSON.stringify(r.d).includes('amina@'));
const two=await Promise.all([call('POST','orders',{books:[2]},O),call('POST','orders',{books:[2]},O,process.argv[4]?process.argv[4]+'/api/':B)]); t('double click = one order',two.filter(x=>x.s===200).length===1,two.map(x=>x.s));
// favourites, progress
await call('POST','favorites/3',{},U);await call('POST','favorites/3',{},U); r=await call('GET','state',undefined,U); t('fav',JSON.stringify(r.d.favorites[uid])==='[3]',r.d.favorites);
await call('DELETE','favorites/3',undefined,U); await call('POST','progress/1',{page:99999},U); r=await call('GET','state',undefined,U); t('fav off + progress capped',JSON.stringify(r.d.favorites)==='{}'&&r.d.progress[uid][1]===r.d.books.find(b=>b.id===1).pages,r.d.progress);
t('missing book fav',(await call('POST','favorites/999',{},U)).s===404);
// delete sold / unsold
await call('DELETE','admin/books/'+id,undefined,A); r=await call('GET','state'); t('sold+deleted leaves shop',!r.d.books.some(b=>b.id===id)); r=await call('GET','state',undefined,U); t('buyer keeps it',r.d.books.find(b=>b.id===id)?.status==='deleted'); t('buyer still reads',(await call('GET','files/'+F.key,undefined,U)).s===200);
t('unsold deleted',(await call('DELETE','admin/books/8',undefined,A)).s===200&&!(await call('GET','state',undefined,A)).d.books.some(b=>b.id===8));
// categories, settings
r=await call('POST','admin/categories',{name:{ar:'تاريخ'}},A); t('cat',r.s===200); await call('DELETE','admin/categories/quran',undefined,A); r=await call('GET','state'); t('cat delete keeps books',r.d.books.find(b=>b.id===7)?.category===''&&r.d.categories.length===6,r.d.categories);
await call('POST','admin/settings',{...st.settings,logo:png,social:{x:'javascript:alert(1)',youtube:'https://youtube.com/a'}},A); r=await call('GET','state'); t('settings',r.d.settings.social.x===''&&r.d.settings.social.youtube==='https://youtube.com/a'&&r.d.settings.logo.startsWith('media/')&&r.d.settings.faq.length===4&&r.d.settings.name.ar==='مكتبة الماهر',r.d.settings.social);
// messages
t('msg invalid',(await call('POST','messages',{name:'a',message:'b'})).s===422);
r=await call('POST','messages',{name:'علي',phone:'61',message:'<b>س</b>'}); t('msg',r.s===200,r); r=await call('GET','state',undefined,A); const mid=r.d.messages[0].id; await call('POST','admin/messages/'+mid,{read:true},A); t('msg read',(await call('GET','state',undefined,A)).d.messages[0].read===true); await call('DELETE','admin/messages/'+mid,undefined,A); t('msg gone',!(await call('GET','state',undefined,A)).d.messages.length);
for(let i=0;i<5;i++)r=await call('POST','messages',{name:'a',phone:'1',message:'b'}); t('msg limit',r.s===429,r.s);
// sign-in limits, logout
for(let i=0;i<9;i++)r=await call('POST','login',{email:'other@example.com',password:'no'}); t('login limit',r.s===429,r.s);
await call('POST','logout',{},U); t('logout kills token',(await call('GET','state',undefined,U)).d.session===null&&(await call('POST','me',{name:'x'},U)).s===401);
t('404',(await call('GET','nope')).s===404); t('bad json',(await fetch(B+'login',{method:'POST',body:'{x'})).status===400);
r=await fetch(B+'state',{method:'OPTIONS',headers:{Origin:'https://localhost'}}); t('cors app',r.headers.get('access-control-allow-origin')==='https://localhost'); r=await fetch(B+'state',{headers:{Origin:'https://evil.test'}}); t('cors others',!r.headers.get('access-control-allow-origin'));
// forgot password, with a small SMTP server that keeps what it receives
const net=await import('node:net'), mails=[];
const smtp=net.createServer(c=>{let buf='',data=false;c.on('error',()=>{});c.write('220 test\r\n');c.on('data',d=>{buf+=d;for(;;){if(data){const e=buf.indexOf('\r\n.\r\n');if(e<0)return;mails.push(buf.slice(0,e));buf=buf.slice(e+5);data=false;c.write('250 ok\r\n');continue}const e=buf.indexOf('\r\n');if(e<0)return;const l=buf.slice(0,e);buf=buf.slice(e+2);if(/^DATA/i.test(l)){data=true;c.write('354 go\r\n')}else if(/^QUIT/i.test(l)){c.end('221 bye\r\n');return}else c.write('250 ok\r\n')}})});
await new Promise(ok=>smtp.listen(8194,'127.0.0.1',ok));
const texts=m=>[...m.matchAll(/base64\r\n\r\n([\s\S]*?)\r\n\r\n/g)].map(x=>Buffer.from(x[1],'base64').toString()), codeOf=m=>texts(m)[0].match(/\b\d{6}\b/)?.[0];
const forgot=(email,lang)=>call('POST','password/forgot',{email,lang}), reset=(email,code,password='brand-new-pass',base=B)=>call('POST','password/reset',{email,code,password},undefined,base);
const P='forgot@example.com', bad6=c=>String((+c+1)%1000000).padStart(6,'0');
const old=(await call('POST','register',{email:P,password:'reader-pass'})).d.token;
r=await forgot('Forgot@Example.com','so'); t('forgot',r.s===200&&mails.length===1,r); const c1=codeOf(mails[0]);
t('mail: address, language, both parts',/^To: <forgot@example\.com>$/m.test(mails[0].replaceAll('\r',''))&&texts(mails[0]).length===2&&texts(mails[0])[0].includes('daqiiqo')&&texts(mails[0])[1].includes(c1),mails[0]);
const same=await forgot('nobody@example.com','ar'); t('unknown email = same answer, no mail',same.s===200&&JSON.stringify(same.d)===JSON.stringify(r.d)&&mails.length===1,same);
t('wrong code',(await reset(P,bad6(c1))).d.error==='bad_code'); t('no code',(await reset(P,'')).d.error==='bad_code'); t('unknown email, same error',(await reset('nobody@example.com',c1)).d.error==='bad_code'); t("another account's code",(await reset('admin@maktabad.test',c1)).d.error==='bad_code');
t('weak new password',(await reset(P,c1,'short')).d.error==='weak_password'); t('old password still works',(await call('POST','login',{email:P,password:'reader-pass'})).s===200);
await forgot(P,'ar'); const c2=codeOf(mails[1]); t('arabic mail',texts(mails[1])[0].includes('كلمة المرور')); if(c1!==c2)t('new code replaces old',(await reset(P,c1)).d.error==='bad_code');
for(let i=0;i<5;i++)await reset(P,bad6(c2)); t('5 wrong tries end the code',(await reset(P,c2)).d.error==='bad_code');
await forgot(P,'en'); const c3=codeOf(mails[2]), ar=[...c3].map(d=>'٠١٢٣٤٥٦٧٨٩'[d]).join('');
const twice=await Promise.all([reset(P,ar),reset(P,ar,'brand-new-pass',process.argv[4]?process.argv[4]+'/api/':B)]); r=twice.find(x=>x.s===200); t('reset once, arabic digits',twice.filter(x=>x.s===200).length===1,twice);
t('signed in after reset',(await call('GET','state',undefined,r?.d.token)).d.users[0]?.email===P); t('other devices signed out',(await call('GET','state',undefined,old)).d.session===null);
t('new password works, old does not',(await call('POST','login',{email:P,password:'brand-new-pass'})).s===200&&(await call('POST','login',{email:P,password:'reader-pass'})).s===401);
t('code cannot be used again',(await reset(P,c3)).d.error==='bad_code'); t('forgot limit',(await forgot(P,'ar')).d.error==='too_many'&&mails.length===3);
t('email not set up',(await call('POST','password/forgot',{email:P},undefined,B0)).d.error==='mail_off');
smtp.close(); t('mail server down',(await forgot('other@example.com','ar')).d.error==='mail_failed');
// demo payments off
r=await call('POST','register',{email:'p@example.com',password:'reader-pass'},undefined,B0); t('no payment provider = no paid book',(await call('POST','orders',{books:[1]},r.d.token,B0)).d.error==='payment_off'&&!Object.keys((await call('GET','state',undefined,r.d.token,B0)).d.library).length);
console.log(ok+' passed, '+bad+' failed'); process.exitCode=bad?1:0;
