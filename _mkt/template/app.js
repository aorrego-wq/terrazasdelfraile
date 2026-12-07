/* Tablero de marketing: lee data.json (generado cada mañana) y arma todas las secciones. */
(function(){
'use strict';
var D=null, RANGE=30, CAMP='__all', TAB='resumen', charts=[];
var $=function(s){return document.querySelector(s)};
var fmt=function(n){return (Math.round(n)||0).toLocaleString('es-CL')};
var clp=function(n){return '$'+fmt(n)};
var pct=function(n){return isFinite(n)?(n*100).toFixed(1).replace('.',',')+'%':'—'};
var cpa=function(s,c){return c>0?clp(s/c):'—'};
var esc=function(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
var sum=function(a,k){return a.reduce(function(t,x){return t+(+x[k]||0)},0)};
var css=function(v){return getComputedStyle(document.documentElement).getPropertyValue(v).trim()};

function cutoff(){ if(!D.data_to) return '0000'; var d=new Date(D.data_to+'T12:00:00'); d.setDate(d.getDate()-RANGE+1); return d.toISOString().slice(0,10); }
function inRange(rows){ var c=cutoff(); return rows.filter(function(r){return r.d>=c && (CAMP==='__all' || (CAMP==='__active'? isActive(r.c) : r.c===CAMP))}); }
var activeSet={};
function isActive(c){return !!activeSet[c]}
function group(rows,key){ var m={}; rows.forEach(function(r){var k=typeof key==='function'?key(r):r[key]; (m[k]=m[k]||[]).push(r)}); return m; }

function kpi(l,v,h){return '<div class="card kpi"><div class="l">'+l+'</div><div class="v">'+v+'</div>'+(h?'<div class="h">'+h+'</div>':'')+'</div>'}
function table(head,rows,numCols){numCols=numCols||[];
  return '<div class="scroll"><table class="tbl"><thead><tr>'+head.map(function(h,i){return '<th'+(numCols.indexOf(i)>=0?' class="n"':'')+'>'+h+'</th>'}).join('')+'</tr></thead><tbody>'+
    (rows.length?rows.map(function(r){return '<tr>'+r.map(function(c,i){return '<td'+(numCols.indexOf(i)>=0?' class="n"':'')+'>'+c+'</td>'}).join('')+'</tr>'}).join(''):'<tr><td colspan="'+head.length+'" class="empty">Sin datos en este período</td></tr>')+'</tbody></table></div>'}
function card(html){return '<div class="card">'+html+'</div>'}
function pill(t,c){return '<span class="pill '+(c||'')+'">'+t+'</span>'}
function bar(p){return '<div class="bar"><i style="width:'+Math.max(0,Math.min(100,p*100))+'%"></i></div>'}

function chart(id,cfg){ var el=document.getElementById(id); if(!el||!window.Chart) return;
  var c=new Chart(el,cfg); charts.push(c); }
function destroyCharts(){ charts.forEach(function(c){c.destroy()}); charts=[]; }

/* ---------------- secciones ---------------- */
function totals(rows){ var s=sum(rows,'s'),i=sum(rows,'i'),lc=sum(rows,'lc'),conv=sum(rows,'conv');
  return {s:s,i:i,lc:lc,conv:conv,ctr:i?lc/i:NaN,cpm:i?s/i*1000:NaN,lpv:sum(rows,'lpv'),vc:sum(rows,'vc'),plead:sum(rows,'plead'),lead:sum(rows,'lead'),fr:sum(rows,'fr')}; }

function leadsInRange(){ var L=(D.leads&&D.leads.rows)||[]; var c=cutoff(); return L.filter(function(r){return String(r.fecha||'').slice(0,10)>=c}); }

function secResumen(){
  var rows=inRange(D.meta.daily), t=totals(rows), L=leadsInRange();
  var h='<h2>Resumen · últimos '+RANGE+' días</h2><div class="grid kpis">'+
    kpi('Inversión Meta',clp(t.s),fmt(t.i)+' impresiones')+
    kpi('Conversaciones WhatsApp',fmt(t.conv),'costo '+cpa(t.s,t.conv)+' c/u')+
    kpi('Leads de formularios',D.leads.status==='ok'?fmt(L.length):'—',D.leads.status==='ok'?'planilla Leads web':'planilla no conectada aún')+
    kpi('Clics al enlace',fmt(t.lc),'CTR '+pct(t.ctr))+
    kpi('Visitas al sitio desde anuncios',fmt(t.lpv),'según el píxel')+
    kpi('CPM',isFinite(t.cpm)?clp(t.cpm):'—','costo por mil impresiones')+
  '</div>';
  h+='<h2>Inversión y conversaciones por día</h2>'+card('<div class="chart"><canvas id="cDaily"></canvas></div>');
  var top=(D.brand.findings||[]).filter(function(f){return f.sev==='critica'||f.sev==='alta'}).slice(0,4);
  if(top.length) h+='<h2>Lo urgente</h2>'+top.map(findHtml).join('')+'<p><a class="btn" href="#" data-go="errores">Ver todos los errores y mejoras</a></p>';
  $('#main').innerHTML=h;
  var byDay=group(rows,'d'), days=Object.keys(byDay).sort();
  chart('cDaily',{type:'bar',data:{labels:days.map(function(d){return d.slice(5)}),datasets:[
    {type:'bar',label:'Inversión',data:days.map(function(d){return sum(byDay[d],'s')}),backgroundColor:css('--accent')+'99',yAxisID:'y'},
    {type:'line',label:'Conversaciones',data:days.map(function(d){return sum(byDay[d],'conv')}),borderColor:css('--ok'),backgroundColor:css('--ok'),tension:.3,yAxisID:'y1'}]},
    options:{maintainAspectRatio:false,interaction:{mode:'index',intersect:false},scales:{y:{position:'left',ticks:{callback:function(v){return '$'+fmt(v)}}},y1:{position:'right',grid:{drawOnChartArea:false},beginAtZero:true}}}});
}

function secCampanas(){
  var rows=inRange(D.meta.daily), byC=group(rows,'c');
  var cr=Object.keys(byC).map(function(c){var r=byC[c],t=totals(r),last=r.slice().sort(function(a,b){return a.d<b.d?1:-1})[0];
    var buds={}; r.filter(function(x){return x.d===last.d}).forEach(function(x){buds[x.as]=x.bud});
    var bud=Object.keys(buds).reduce(function(a,k){return a+(+buds[k]||0)},0);
    return {c:c,t:t,act:isActive(c),bud:bud}}).sort(function(a,b){return b.t.s-a.t.s});
  var h='<h2>Campañas</h2>'+card(table(['Campaña','Estado','Presupuesto/día','Inversión','Impresiones','Clics','CTR','Conversaciones','Costo/conv.','Visitas sitio'],
    cr.map(function(x){return [esc(x.c),x.act?pill('Activa','ok'):pill('Pausada'),x.bud?clp(x.bud):'—',clp(x.t.s),fmt(x.t.i),fmt(x.t.lc),pct(x.t.ctr),fmt(x.t.conv),cpa(x.t.s,x.t.conv),fmt(x.t.lpv)]}),[2,3,4,5,6,7,8,9]));
  var byA=group(rows,function(r){return r.c+'||'+r.ad});
  var ar=Object.keys(byA).map(function(k){var r=byA[k],t=totals(r),st=r.slice().sort(function(a,b){return a.d<b.d?1:-1})[0].st;return {c:k.split('||')[0],ad:k.split('||')[1],t:t,st:st}}).sort(function(a,b){return b.t.s-a.t.s});
  h+='<h2>Anuncios</h2>'+card(table(['Anuncio','Campaña','Estado','Inversión','CTR','Conversaciones','Costo/conv.','Reproducciones video'],
    ar.map(function(x){return [esc(x.ad),'<span class="muted">'+esc(x.c)+'</span>',x.st==='ACTIVE'?pill('Activo','ok'):pill({PAUSED:'Pausado',ADSET_PAUSED:'Conjunto pausado',CAMPAIGN_PAUSED:'Campaña pausada',ARCHIVED:'Archivado',DELETED:'Eliminado'}[x.st]||x.st||'—'),clp(x.t.s),pct(x.t.ctr),fmt(x.t.conv),cpa(x.t.s,x.t.conv),fmt(sum(byA[x.c+'||'+x.ad],'vv'))]}),[3,4,5,6,7]));
  $('#main').innerHTML=h;
}

function dimTable(rows,key,label,limit){
  var g=group(rows,key),tot=sum(rows,'s')||1;
  var r=Object.keys(g).map(function(k){var s=sum(g[k],'s'),cv=sum(g[k],'conv');return [k,s,cv]}).sort(function(a,b){return b[1]-a[1]}).slice(0,limit||50);
  return table([label,'Inversión','% inversión','','Conversaciones','Costo/conv.'],r.map(function(x){return [esc(x[0]).replace(' Region','').replace('Santiago Metropolitan','Región Metropolitana'),clp(x[1]),pct(x[1]/tot),bar(x[1]/tot),fmt(x[2]),cpa(x[1],x[2])]}),[1,2,4,5]);
}
function secAudiencia(){
  var age=inRange(D.meta.age), reg=inRange(D.meta.region), plat=inRange(D.meta.platform);
  var h='<h2>Edad y género</h2><div class="grid two">'+card('<h3>Conversaciones por edad</h3><div class="chart"><canvas id="cAge"></canvas></div>')+card('<h3>Por género</h3>'+dimTable(age,function(r){return {female:'Mujeres',male:'Hombres'}[r.g]||'Sin dato'},'Género'))+'</div>';
  h+='<h2>Región</h2>'+card(dimTable(reg,'rg','Región',16));
  h+='<h2>Plataforma</h2>'+card(dimTable(plat,function(r){return {facebook:'Facebook',instagram:'Instagram',audience_network:'Audience Network',whatsapp:'WhatsApp',threads:'Threads',messenger:'Messenger'}[r.p]||r.p},'Plataforma'));
  $('#main').innerHTML=h;
  var g=group(age,'a'), ks=Object.keys(g).filter(function(k){return k!=='Unknown'}).sort();
  chart('cAge',{type:'bar',data:{labels:ks,datasets:[{label:'Conversaciones',data:ks.map(function(k){return sum(g[k],'conv')}),backgroundColor:css('--ok')},{label:'Inversión (miles $)',data:ks.map(function(k){return Math.round(sum(g[k],'s')/1000)}),backgroundColor:css('--accent')+'88'}]},options:{maintainAspectRatio:false}});
}

function secRemarketing(){
  var rx=D.brand.remarketing_regex?new RegExp(D.brand.remarketing_regex.replace('(?i)',''),'i'):null;
  var rows=rx?inRange(D.meta.daily).filter(function(r){return rx.test(r.c)}):[];
  var t=totals(rows), A=D.brand.audiences||[];
  var h='<h2>Remarketing</h2>';
  if(!rows.length && !A.length){ h+=card('<p class="empty">Esta marca aún no tiene campañas ni públicos de remarketing. Con los eventos del píxel ya instalados se pueden crear cuando haya suficiente tráfico (mínimo 100 personas por público).</p>'); $('#main').innerHTML=h; return; }
  var cap=inRange(D.meta.daily).filter(function(r){return !rx||!rx.test(r.c)}), tc=totals(cap);
  h+='<div class="grid kpis">'+kpi('Inversión remarketing',clp(t.s))+kpi('Conversaciones',fmt(t.conv),'costo '+cpa(t.s,t.conv))+kpi('Personas alcanzadas (suma diaria)',fmt(sum(rows,'r')))+kpi('Frecuencia aprox.',sum(rows,'r')?(t.i/sum(rows,'r')).toFixed(1).replace('.',','):'—','impresiones por persona')+kpi('Comparado con captación',cpa(tc.s,tc.conv),'costo por conversación en captación')+'</div>';
  h+='<h2>Públicos usados</h2>'+card(table(['Público','ID','Regla','Se usa en'],A.map(function(a){return [esc(a.name),'<code>'+a.id+'</code>',esc(a.rule),esc(a.used_in)]})));
  h+='<p class="muted">El tamaño de cada público se ve en Administrador de anuncios → Públicos (Meta no lo entrega por la conexión de datos).</p>';
  $('#main').innerHTML=h;
}

function secLeads(){
  var h='<h2>Leads de formularios</h2>';
  if(D.leads.status!=='ok'){
    h+=card('<p><b>La planilla de leads todavía no está conectada.</b> Los formularios del sitio ya están preparados para enviar una copia de cada lead; falta publicar el script de Google:</p><ol class="steps"><li>Crea una planilla en Google Sheets llamada <b>Leads web</b> (con la cuenta que será dueña de los datos).</li><li>Menú <b>Extensiones → Apps Script</b>, pega el archivo <code>leads-apps-script.gs</code> (está en Documentos › La Procesadora › Tableros MKT) y guarda.</li><li><b>Implementar → Nueva implementación → Aplicación web</b> · Ejecutar como: <i>Yo</i> · Acceso: <i>Cualquier usuario</i>. Autoriza y copia la URL que termina en <code>/exec</code>.</li><li>Envía esa URL a Claude: la activa en los 3 sitios y en este tablero.</li></ol><p class="muted">Mientras tanto, los leads siguen llegando por correo.</p>');
    $('#main').innerHTML=h; return; }
  var L=leadsInRange().slice().sort(function(a,b){return a.fecha<b.fecha?1:-1});
  var byP=group(L,function(r){return r.proyecto_o_linea||'—'}), byS=group(L,function(r){return r.utm_source||(r.referrer?'referido/orgánico':'directo')});
  h+='<div class="grid kpis">'+kpi('Leads en el período',fmt(L.length))+kpi('Aceptan publicidad',fmt(L.filter(function(r){return /^s[ií]/i.test(r.acepta_publicidad)}).length))+kpi('Con simulación de crédito',fmt(L.filter(function(r){return r.simulacion}).length))+kpi('Desde anuncios (UTM)',fmt(L.filter(function(r){return r.utm_source}).length))+'</div>';
  h+='<div class="grid two">'+card('<h3>Por proyecto / línea</h3>'+table(['Proyecto','Leads'],Object.keys(byP).map(function(k){return [esc(k),fmt(byP[k].length)]}),[1]))+card('<h3>Por origen</h3>'+table(['Origen','Leads'],Object.keys(byS).map(function(k){return [esc(k),fmt(byS[k].length)]}),[1]))+'</div>';
  h+='<h2>Detalle</h2><p><button class="btn" id="csv">Descargar CSV</button></p>'+card(table(['Fecha','Nombre','Teléfono','Correo','Proyecto/línea','Formulario','Origen','Mensaje','Publicidad'],L.map(function(r){return [esc(String(r.fecha).slice(0,16).replace('T',' ')),esc(r.nombre)+(r.empresa?'<br><span class="muted">'+esc(r.empresa)+'</span>':''),r.telefono?'<a href="https://wa.me/'+String(r.telefono).replace(/\D/g,'')+'" target="_blank" rel="noopener">'+esc(r.telefono)+'</a>':'',r.email?'<a href="mailto:'+esc(r.email)+'">'+esc(r.email)+'</a>':'',esc(r.proyecto_o_linea),esc(r.formulario),esc([r.utm_source,r.utm_campaign].filter(Boolean).join(' · ')||'—'),esc(String(r.mensaje||'').slice(0,140)),esc(r.acepta_publicidad)]})));
  $('#main').innerHTML=h;
  $('#csv').onclick=function(){ var cols=Object.keys(L[0]||{}); var csv=[cols.join(';')].concat(L.map(function(r){return cols.map(function(c){return '"'+String(r[c]==null?'':r[c]).replace(/"/g,'""')+'"'}).join(';')})).join('\n');
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'})); a.download='leads-'+D.brand.dashboard+'.csv'; a.click(); };
}

function secPixeles(){
  var P=D.brand.pixels||[], rows=inRange(D.meta.daily), t=totals(rows);
  var h='<h2>Píxeles de Meta</h2><div class="grid two">'+P.map(function(p){return card('<div style="display:flex;justify-content:space-between;gap:8px"><b>'+esc(p.name)+'</b>'+(p.status==='ok'?pill('Funcionando','ok'):pill('Con errores','bad'))+'</div><div class="muted">ID <code>'+p.id+'</code> · '+esc(p.scope)+'</div><p>'+esc(p.note)+'</p>')}).join('')+'</div>';
  if(D.brand.pixel_rules) h+='<h2>Reglas automáticas a borrar en Meta</h2>'+card('<p>Estas reglas se crearon en el Administrador de eventos (sin código) y generan conversiones falsas. Bórralas en <b>Administrador de eventos → '+esc(P[0].name)+' → Configuración → Configuración de eventos</b>.</p>'+table(['Evento que dispara','Cuándo'],D.brand.pixel_rules.map(function(r){return [pill(r[0],r[0]==='Lead'||r[0]==='CompleteRegistration'?'bad':'warn'),esc(r[1])]})));
  h+='<h2>Eventos del píxel atribuidos a anuncios · últimos '+RANGE+' días</h2><div class="grid kpis">'+kpi('Visitas al sitio (landing page view)',fmt(t.lpv))+kpi('Vistas de contenido (ViewContent)',fmt(t.vc))+kpi('Leads del píxel',fmt(t.plead))+kpi('Leads totales Meta',fmt(t.lead),'incluye formularios de Meta')+'</div>';
  h+='<p class="muted">Solo se ven aquí los eventos de personas que llegaron desde un anuncio. Las campañas a WhatsApp no llevan gente al sitio, por eso estos números son bajos. El total de eventos (incluidas visitas orgánicas) está en el Administrador de eventos de Meta y, desde ahora, en GA4.</p>';
  h+='<h2>Catálogo de eventos configurados</h2><p class="muted">★ = evento estándar de Meta (sirve para optimizar campañas). El resto son personalizados (sirven para públicos de remarketing).</p>'+(D.brand.events||[]).map(function(g){return '<details class="ev"><summary>'+esc(g[0])+' · '+g[1].length+'</summary>'+table(['Evento','Cuándo se registra','Para qué sirve'],g[1].map(function(e){return ['<code>'+esc(e[0])+'</code>',esc(e[1]),esc(e[2])]}))+'</details>'}).join('');
  $('#main').innerHTML=h;
}

var FALSE_POS=/facebook\.com|instagram\.com|fonts\.(googleapis|gstatic)\.com/;
function secSitio(){
  var A=D.audit||{}, pages=A.pages||[], base='https://'+D.brand.domain;
  var lm={}; pages.forEach(function(p){lm[p.url.replace(base,'').replace(/^https?:\/\/[^/]+/,'')||'/']=p});
  var h='<h2>Landings y páginas clave</h2>'+card(table(['Página','Para qué','Google','Estado','Peso HTML','Píxel','Formulario'],(D.brand.landings||[]).map(function(l){var p=lm[l.url]||lm[l.url+'/']||lm[l.url.replace(/\/$/,'')]||{};return ['<a href="'+base+l.url+'" target="_blank" rel="noopener">'+esc(l.url)+'</a>',esc(l.purpose),l.index?pill('Indexable','ok'):pill('noindex'),p.code?(p.code===200?pill('200 OK','ok'):pill(p.code,'bad')):'—',p.kb?p.kb+' KB':'—',p.pixel===true?pill('Sí','ok'):(p.pixel===false?pill('No','bad'):'—'),p.forms!=null?fmt(p.forms):'—']})));
  var bad=(A.bad||[]).filter(function(b){return !FALSE_POS.test(b[0])});
  h+='<h2>Enlaces con error</h2>'+card(table(['Código','Enlace','Aparece en'],bad.map(function(b){var real=b[1]===404||b[1]===410;return [real?pill(b[1],'bad'):pill(b[1]||'sin respuesta','warn'),'<a href="'+esc(b[0])+'" target="_blank" rel="noopener">'+esc(b[0].slice(0,90))+'</a>',esc((b[2]||[]).map(function(u){return u.replace(base,'')}).join(', '))]}))+'<p class="muted">404 = el enlace no existe. 403/429/sin respuesta = el sitio externo bloquea robots; normalmente funciona para personas. Revisión del '+(D.generated_at||'').slice(0,10)+'.</p>');
  h+='<h2>Archivos pesados (más de 500 KB)</h2>'+card(table(['Archivo','Peso'],(A.heavy||[]).map(function(x){return ['<a href="'+esc(x[0])+'" target="_blank" rel="noopener">'+esc(x[0].replace(base,''))+'</a>',fmt(x[1])+' KB']}),[1]));
  h+='<h2>Todas las páginas revisadas</h2>'+card(table(['Página','Estado','HTML','Imágenes','Sin texto alt.','Píxel'],pages.map(function(p){return [esc(p.url.replace(base,'')||'/'),p.code===200?pill('200','ok'):pill(p.code,'bad'),p.kb+' KB',fmt(p.imgs),p.noalt?pill(p.noalt,'warn'):'0',p.pixel?pill('Sí','ok'):pill('No','bad')]}),[2,3]));
  $('#main').innerHTML=h;
}

function secGA4(){
  var G=D.ga4||{}, h='<h2>Google Analytics 4</h2>';
  var st={ok:pill('Conectado','ok'),instalado:pill('Instalado · falta conectar a Windsor','warn'),no_instalado:pill('No instalado','bad')}[G.status]||pill(G.status);
  h+=card('<p>'+st+(G.id?' &nbsp;ID de medición <code>'+esc(G.id)+'</code>':'')+(G.tag?' · etiqueta <code>'+esc(G.tag)+'</code>':'')+'</p><p>'+esc(G.note||'')+'</p>');
  if(G.status==='no_instalado') h+=card('<h3>Cómo instalarlo</h3><ol class="steps"><li>En <b>analytics.google.com</b> → Administrar → Crear → Propiedad, con el dominio <b>'+esc(D.brand.domain)+'</b>.</li><li>En "Configurar una etiqueta de Google", copia el código y envíalo a Claude (o el ID G-XXXXXXX).</li><li>Claude lo instala en todas las páginas y conecta los eventos que ya existen.</li></ol>');
  if(G.status==='instalado') h+=card('<h3>Para ver los datos aquí</h3><ol class="steps"><li>En Windsor.ai abre el conector <b>Google Analytics 4</b> y agrega la propiedad (ID '+esc(G.id||'')+').</li><li>Desde el día siguiente este tablero muestra visitas, usuarios, fuentes de tráfico, páginas y eventos.</li></ol>');
  if(G.rows&&G.rows.length){ var g=group(G.rows.filter(function(r){return r.date>=cutoff()}),'date'),days=Object.keys(g).sort();
    h+='<div class="grid kpis">'+kpi('Sesiones',fmt(G.rows.filter(function(r){return r.date>=cutoff()}).reduce(function(t,r){return t+(+r.sessions||0)},0)))+'</div>'+card('<div class="chart"><canvas id="cGa"></canvas></div>');
    $('#main').innerHTML=h; chart('cGa',{type:'line',data:{labels:days,datasets:[{label:'Sesiones',data:days.map(function(d){return sum(g[d],'sessions')}),borderColor:css('--accent')}]},options:{maintainAspectRatio:false}}); return; }
  $('#main').innerHTML=h;
}

function findHtml(f){return '<div class="find '+f.sev+'"><div class="t">'+pill({critica:'Crítico',alta:'Alto',media:'Medio',baja:'Bajo'}[f.sev],{critica:'crit',alta:'bad',media:'warn',baja:''}[f.sev])+' '+esc(f.title)+'</div><div>'+esc(f.detail)+'</div><div class="o">Quién: '+esc(f.owner)+'</div></div>'}
function secErrores(){
  var F=D.brand.findings||[], order={critica:0,alta:1,media:2,baja:3};
  var h='<h2>Errores detectados y pendientes</h2>'+F.slice().sort(function(a,b){return order[a.sev]-order[b.sev]}).map(findHtml).join('');
  h+='<h2>Mejoras ya implementadas</h2>'+card('<ul>'+(D.brand.done||[]).map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>');
  $('#main').innerHTML=h;
}

var SECS={resumen:secResumen,campanas:secCampanas,audiencia:secAudiencia,remarketing:secRemarketing,leads:secLeads,pixeles:secPixeles,sitio:secSitio,ga4:secGA4,errores:secErrores};
function render(){ destroyCharts(); try{ SECS[TAB](); }catch(e){ $('#main').innerHTML='<p class="empty">Error al mostrar esta sección: '+esc(e.message)+'</p>'; console.error(e); }
  document.querySelectorAll('#tabs button').forEach(function(b){b.classList.toggle('on',b.dataset.t===TAB)});
  document.querySelectorAll('[data-go]').forEach(function(a){a.onclick=function(e){e.preventDefault();TAB=a.dataset.go;render();scrollTo(0,0)}}); }

function init(d){
  D=d; var B=D.brand;
  document.title='Marketing · '+B.name;
  document.documentElement.style.setProperty('--accent',B.accent||'#1f5f8b');
  $('#brandName').textContent=B.name+' · Marketing';
  $('#brandSub').textContent=B.owner+' · '+B.domain+' · datos al '+(D.data_to||'—')+' (actualizado '+D.generated_at+')';
  // campañas activas = las que gastaron en los últimos 2 días con datos
  var last=D.data_to, prev=new Date(last+'T12:00:00'); prev.setDate(prev.getDate()-2); prev=prev.toISOString().slice(0,10);
  D.meta.daily.forEach(function(r){ if(r.d>=prev && r.s>0) activeSet[r.c]=1; });
  var camps=Object.keys(group(D.meta.daily,'c')).sort(function(a,b){return (isActive(b)?1:0)-(isActive(a)?1:0)||a.localeCompare(b)});
  $('#campSel').innerHTML='<option value="__all">Todas las campañas</option><option value="__active">Solo activas</option>'+camps.map(function(c){return '<option value="'+esc(c)+'">'+(isActive(c)?'● ':'')+esc(c)+'</option>'}).join('');
  $('#campSel').onchange=function(){CAMP=this.value;render()};
  document.querySelectorAll('#rangeSeg button').forEach(function(b){b.onclick=function(){RANGE=+b.dataset.r;document.querySelectorAll('#rangeSeg button').forEach(function(x){x.classList.toggle('on',x===b)});render()}});
  document.querySelectorAll('#tabs button').forEach(function(b){b.onclick=function(){TAB=b.dataset.t;render()}});
  $('#foot').innerHTML='Fuentes: Meta Ads vía Windsor.ai (cuenta '+esc(B.meta_account)+') · planilla Leads web · GA4 · revisión técnica del sitio. Las conversaciones son "conversaciones de mensajería iniciadas" según Meta.';
  render();
}
function boot(){ if(!window.Chart){ return setTimeout(boot,50) } Chart.defaults.animation=false; Chart.defaults.font.family=getComputedStyle(document.body).fontFamily; Chart.defaults.color=css('--muted'); fetch('data.json',{cache:'no-store'}).then(function(r){return r.json()}).then(init).catch(function(e){$('#main').innerHTML='<p class="empty">No se pudieron cargar los datos ('+esc(e.message)+').</p>'}); }
boot();
})();
