const socket = io();
const $ = id => document.getElementById(id);
let nome = '', canal = 'geral', foto = '', pendente = '';
let comunidadeAtual='principal', comunidades=[];
try { foto = localStorage.getItem('callaqui-foto') || ''; } catch(e) {} 
const cores = ['#5865f2','#9b59b6','#168b83','#b66b35','#c34e79'];
function avatar(n, foto) { const a = document.createElement('div'); a.className = 'avatar'; a.textContent = n.slice(0,2).toUpperCase(); a.style.background = cores[n.charCodeAt(0)%cores.length]; aplicarFoto(a,n,foto); return a; }
function rolar(){ $('feed').scrollTop = $('feed').scrollHeight; }
function aviso(texto){ const li = document.createElement('li'); li.className = 'notice'; li.textContent = '• '+texto; $('mensagens').appendChild(li); rolar(); }
function mostrar(dados){ const li = document.createElement('li'); li.className='message'; li.appendChild(avatar(dados.nome,dados.foto)); const div=document.createElement('div'); const b=document.createElement('b'); b.textContent=apelidos[dados.id] || dados.nome; const time=document.createElement('time'); time.textContent=new Date(dados.hora).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}); const p=document.createElement('p'); p.textContent=dados.mensagem; div.append(b,time,p); li.appendChild(div); $('mensagens').appendChild(li); rolar(); }
$('login').addEventListener('submit', event => {event.preventDefault(); const valor=$('nome').value.trim(); if(!valor || !socket.connected) return; nome=valor; $('me').textContent=nome; aplicarFoto($('meAvatar'),nome,foto); socket.emit('entrar',nome,foto,perfilConta); $('entrada').hidden=true; $('mensagem').focus();});
$('chat').addEventListener('submit', event => {event.preventDefault(); const mensagem=$('mensagem').value.trim(); if(!nome || !mensagem || !socket.connected) return; socket.emit('chat message',{mensagem}); $('mensagem').value=''; $('mensagem').focus();});
document.querySelectorAll('.channel').forEach(botao=>botao.onclick=()=>{if(nome && socket.connected) socket.emit('trocar canal',botao.dataset.canal);});
socket.on('canal', dados=>{comunidadeAtual=dados.comunidade; canal=dados.canal; renderComunidades(); $('titulo').textContent='# '+canal; $('welcome').textContent='Bem-vindo ao #'+canal+'!'; $('mensagem').placeholder='Conversar em #'+canal; $('mensagens').replaceChildren(); document.querySelectorAll('.channel').forEach(b=>b.classList.toggle('active',b.dataset.canal===canal)); dados.mensagens.forEach(mostrar);});
socket.on('chat message', dados=>{if(dados.comunidade===comunidadeAtual && dados.canal===canal) mostrar(dados);});
socket.on('aviso', texto=>{if(nome) aviso(texto);});
socket.on('usuarios', usuarios=>{$('count').textContent=usuarios.length; listaOnline=usuarios; renderAmigos(); $('usuarios').replaceChildren(); usuarios.forEach(u=>{const li=document.createElement('li'); const a=avatar(u.nome,u.foto); a.classList.add('online'); const span=document.createElement('span'); span.textContent=(apelidos[u.id] || u.nome)+(u.id===socket.id?' (você)':''); span.title=u.bio || ''; a.dataset.status=u.status; li.append(a,span); if(u.id!==socket.id){li.tabIndex=0; li.onclick=()=>{$('amigosDialog').showModal();}; li.onkeydown=e=>{if(e.key==='Enter')li.click();};} $('usuarios').appendChild(li);});});
socket.on('connect',()=>{$('status').textContent=perfilConta.status; $('erro').textContent=''; if(nome){socket.emit('entrar',nome,foto,perfilConta); comunidadeAtual='principal'; canal='geral';}});
socket.on('disconnect',()=>{$('status').textContent='Desconectado'; $('erro').textContent='Conexão perdida. Reconectando…';});
$('sair').onclick=()=>location.reload();

function aplicarFoto(el,n,f) {
  el.textContent=n.slice(0,2).toUpperCase();
  if(f && /^data:image\/(jpeg|png|webp);base64,/.test(f)) { const img=document.createElement('img'); img.src=f; img.alt=''; el.replaceChildren(img); }
}
$('meAvatar').onclick=()=>{if(!nome)return; pendente=foto; aplicarFoto($('preview'),nome,foto); $('arquivoFoto').value=''; $('fotoErro').textContent=''; $('perfil').showModal();};
$('arquivoFoto').onchange=()=>{
  const arquivo=$('arquivoFoto').files[0]; if(!arquivo)return;
  if(!['image/jpeg','image/png','image/webp'].includes(arquivo.type)||arquivo.size>10000000){$('fotoErro').textContent='Escolha JPG, PNG ou WebP de até 10 MB.';return;}
  const url=URL.createObjectURL(arquivo), img=new Image(); $('salvarFoto').disabled=true;
  img.onload=()=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const lado=Math.min(img.width,img.height);canvas.getContext('2d').drawImage(img,(img.width-lado)/2,(img.height-lado)/2,lado,lado,0,0,128,128);pendente=canvas.toDataURL('image/jpeg',0.85);aplicarFoto($('preview'),nome,pendente);URL.revokeObjectURL(url);$('salvarFoto').disabled=false;$('fotoErro').textContent='';};
  img.onerror=()=>{URL.revokeObjectURL(url);$('salvarFoto').disabled=false;$('fotoErro').textContent='Não foi possível abrir a imagem.';};img.src=url;
};
function salvarPerfil(f){foto=f;try{localStorage.setItem('callaqui-foto',foto);}catch(e){} aplicarFoto($('meAvatar'),nome,foto);socket.emit('editar foto',foto);$('perfil').close();}
$('salvarFoto').onclick=()=>salvarPerfil(pendente);
$('removerFoto').onclick=()=>salvarPerfil('');
$('novoGrupo').onclick=()=>{if(!nome)return;$('grupoNome').value='';$('grupoErro').textContent='';$('grupoDialog').showModal();};
$('cancelarGrupo').onclick=()=>$('grupoDialog').close();
$('grupoForm').onsubmit=e=>{e.preventDefault();if(!socket.connected){$('grupoErro').textContent='Sem conexão.';return;}socket.timeout(5000).emit('criar grupo',$('grupoNome').value,(erro,r)=>{if(erro||r.erro){$('grupoErro').textContent=erro?'Servidor não respondeu.':r.erro;return;}$('grupoDialog').close();socket.emit('trocar canal',r.grupo);});};
function renderComunidades(){
 const lista=$('listaComunidades'), seletor=$('seletorComunidade'); lista.replaceChildren(); seletor.replaceChildren();
 comunidades.forEach(c=>{const b=document.createElement('button');b.className='server';b.classList.toggle('selected',c.id===comunidadeAtual);b.textContent=c.nome.slice(0,2).toUpperCase();b.title=c.nome;b.setAttribute('aria-label',c.nome);b.onclick=()=>socket.emit('trocar comunidade',c.id);lista.append(b);const o=document.createElement('option');o.value=c.id;o.textContent=c.nome;seletor.append(o);});
 seletor.value=comunidadeAtual;
 const c=comunidades.find(c=>c.id===comunidadeAtual);if(!c)return;
 $('nomeComunidade').textContent=c.nome;$('listaCanais').replaceChildren();
 c.canais.forEach(g=>{const b=document.createElement('button');b.className='channel';b.classList.toggle('active',g===canal);b.dataset.canal=g;b.textContent='# ';const span=document.createElement('span');span.textContent=g;b.append(span);b.onclick=()=>socket.emit('trocar canal',g);$('listaCanais').append(b);});
}
socket.on('comunidades', dados=>{comunidades=dados;renderComunidades();});
$('seletorComunidade').onchange=()=>socket.emit('trocar comunidade',$('seletorComunidade').value);
function abrirComunidade(){if(!nome)return;$('comunidadeNome').value='';$('comunidadeErro').textContent='';$('comunidadeDialog').showModal();}
$('novaComunidade').onclick=abrirComunidade;$('novaComunidadeMobile').onclick=abrirComunidade;
$('cancelarComunidade').onclick=()=>$('comunidadeDialog').close();
$('comunidadeForm').onsubmit=e=>{e.preventDefault();if(!socket.connected){$('comunidadeErro').textContent='Sem conexão.';return;}socket.timeout(5000).emit('criar comunidade',$('comunidadeNome').value,(erro,r)=>{if(erro||r.erro){$('comunidadeErro').textContent=erro?'Servidor não respondeu.':r.erro;return;}$('comunidadeDialog').close();});};


function ler(chave, padrao){try{return JSON.parse(localStorage.getItem(chave)) ?? padrao;}catch(e){return padrao;}}
function guardar(chave, valor){try{localStorage.setItem(chave,JSON.stringify(valor));}catch(e){return false;}return true;}
let perfilConta=ler('ca-conta',{nome:'',bio:'',status:'Disponível'}), apelidos=ler('ca-apelidos',{}), listaOnline=[], relacoes={amigos:[],pedidos:[]}, enviados=new Set();
$('nome').value=perfilConta.nome || '';
$('login').addEventListener('submit',()=>{if(nome){perfilConta.nome=nome;guardar('ca-conta',perfilConta);}});
$('abrirAmigos').onclick=()=>{if(nome){renderAmigos();$('amigosDialog').showModal();}};
socket.on('amigos',dados=>{relacoes=dados;dados.amigos.forEach(id=>enviados.delete(id));renderAmigos();});
socket.on('disconnect',()=>{relacoes={amigos:[],pedidos:[]};enviados.clear();});
function renderAmigos(){
 const lista=$('listaAmigos');lista.replaceChildren();
 const pessoas=listaOnline.filter(u=>u.id!==socket.id);
 if(!pessoas.length){lista.textContent='Nenhum outro participante online.';return;}
 pessoas.forEach(u=>{
 const item=document.createElement('div');item.className='friend-card';
 const cab=document.createElement('div');cab.className='friend-head';const info=document.createElement('div');const b=document.createElement('b');b.textContent=apelidos[u.id]||u.nome;const detalhe=document.createElement('small');detalhe.textContent=u.nome+' · '+(u.status||'Disponível')+(u.bio?' · '+u.bio:'');info.append(b,detalhe);cab.append(avatar(u.nome,u.foto),info);item.append(cab);
 function botao(texto,acao){const btn=document.createElement('button');btn.type='button';btn.textContent=texto;btn.onclick=()=>{if(!socket.connected)return;if(acao==='enviar')enviados.add(u.id);else enviados.delete(u.id);socket.emit('amizade',acao,u.id);renderAmigos();};item.append(btn);}
 if(relacoes.amigos.includes(u.id)){const campo=document.createElement('input');campo.placeholder='Apelido do amigo';campo.maxLength=30;campo.value=apelidos[u.id]||'';campo.setAttribute('aria-label','Apelido de '+u.nome);campo.onchange=()=>{apelidos[u.id]=campo.value.trim();guardar('ca-apelidos',apelidos);renderAmigos();socket.emit('trocar canal',canal);};item.append(campo);botao('Remover amigo','remover');}
 else if(relacoes.pedidos.includes(u.id)){botao('Aceitar solicitação','aceitar');botao('Recusar','recusar');}
 else if(enviados.has(u.id))botao('Cancelar solicitação','cancelar');else botao('Adicionar amigo','enviar');
 lista.append(item);
 });
}
$('conta').onclick=()=>{if(!nome)return;$('contaNome').value=nome;$('bio').value=perfilConta.bio;$('presenca').value=perfilConta.status;$('contaDialog').showModal();};
$('contaForm').onsubmit=e=>{e.preventDefault();const n=$('contaNome').value.trim();if(!n)return;nome=n;perfilConta={nome,bio:$('bio').value,status:$('presenca').value};guardar('ca-conta',perfilConta);$('me').textContent=nome;$('status').textContent=perfilConta.status;aplicarFoto($('meAvatar'),nome,foto);socket.emit('editar conta',perfilConta);$('contaDialog').close();};
$('contaFoto').onclick=()=>{$('contaDialog').close();$('meAvatar').click();};
let fundo=ler('ca-fundo',{cor:'#313338',imagem:''});
function aplicarFundo(){const main=document.querySelector('main');main.style.backgroundColor=fundo.cor;main.style.backgroundImage=fundo.imagem?'linear-gradient(#15161acc,#15161acc), url("'+fundo.imagem+'")':'none';$('corFundo').value=fundo.cor;}
aplicarFundo();$('abrirFundo').onclick=()=>{$('fundoDialog').showModal();};
function salvarFundo(){aplicarFundo();$('fundoErro').textContent=guardar('ca-fundo',fundo)?'':'Não foi possível salvar no navegador.';}
$('corFundo').oninput=()=>{fundo.cor=$('corFundo').value;fundo.imagem='';salvarFundo();};
$('resetFundo').onclick=()=>{fundo={cor:'#313338',imagem:''};$('imagemFundo').value='';salvarFundo();};
$('imagemFundo').onchange=()=>{const f=$('imagemFundo').files[0];if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>10000000){$('fundoErro').textContent='Escolha uma imagem de até 10 MB.';return;}const url=URL.createObjectURL(f),img=new Image();img.onload=()=>{const c=document.createElement('canvas'),escala=Math.min(1,1280/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*escala));c.height=Math.max(1,Math.round(img.height*escala));c.getContext('2d').drawImage(img,0,0,c.width,c.height);fundo.imagem=c.toDataURL('image/jpeg',.75);URL.revokeObjectURL(url);salvarFundo();};img.onerror=()=>{URL.revokeObjectURL(url);$('fundoErro').textContent='Imagem inválida.';};img.src=url;};
