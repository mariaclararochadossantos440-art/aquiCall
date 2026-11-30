const express = require('express');
const app = express();
const path = require('path');
const http = require('http').createServer(app);
const io = require('socket.io')(http);
app.use(express.static(path.join(__dirname, 'public')));
const comunidades = [{id:'principal', nome:'CallAqui', canais:['geral','bate-papo','projetos','avisos']}];
const chave = (id, canal) => id + ':' + canal;
let proximoId = 1;
function comunidade(id) { return comunidades.find(c => c.id === id); }
const usuarios = new Map();
const amizades = new Map();
const pedidos = new Map();
const historico = Object.create(null);
function fotoValida(foto) { return typeof foto === "string" && foto.length <= 180000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(foto); }
comunidades[0].canais.forEach(canal => historico[chave('principal', canal)] = []);
function online() { io.emit('usuarios', Array.from(usuarios.values())); }
io.on('connection', socket => {
  socket.on('entrar', (nome, foto, perfil = {}) => {
    if (typeof nome !== 'string' || !nome.trim() || nome.length > 30 || usuarios.has(socket.id)) return;
    usuarios.set(socket.id, {id: socket.id, nome: nome.trim(), foto: fotoValida(foto) ? foto : "", bio: String(perfil?.bio || "").slice(0,160), status: ["Disponível","Ocupado","Ausente"].includes(perfil?.status) ? perfil.status : "Disponível"});
    amizades.set(socket.id, new Set()); pedidos.set(socket.id, new Set());
    socket.emit('comunidades', comunidades);
    trocar('principal', 'geral');
    io.emit('aviso', nome.trim() + ' entrou no CallAqui.'); online();
  });
  function atualizarAmigos(id) {
    io.to(id).emit('amigos', {amigos: [...(amizades.get(id) || [])], pedidos: [...(pedidos.get(id) || [])]});
  }
  socket.on('amizade', (acao, id) => {
    if (!usuarios.has(socket.id) || !usuarios.has(id) || id === socket.id) return;
    const meus = amizades.get(socket.id), outros = amizades.get(id);
    if (acao === 'enviar' && !meus.has(id) && !pedidos.get(socket.id).has(id)) pedidos.get(id).add(socket.id);
    if (acao === 'aceitar' && pedidos.get(socket.id).delete(id)) { meus.add(id); outros.add(socket.id); }
    if (acao === 'recusar') pedidos.get(socket.id).delete(id);
    if (acao === 'cancelar') pedidos.get(id).delete(socket.id);
    if (acao === 'remover') { meus.delete(id); outros.delete(socket.id); }
    atualizarAmigos(socket.id); atualizarAmigos(id);
  });
  socket.on('editar conta', dados => {
    const u = usuarios.get(socket.id);
    if (!u || typeof dados?.nome !== 'string' || !dados.nome.trim() || dados.nome.length > 30) return;
    u.nome = dados.nome.trim(); u.bio = String(dados.bio || '').slice(0,160);
    u.status = ['Disponível','Ocupado','Ausente'].includes(dados.status) ? dados.status : 'Disponível';
    online();
  });
  socket.on('editar foto', foto => {
    if (!usuarios.has(socket.id) || (foto !== '' && !fotoValida(foto))) return;
    usuarios.get(socket.id).foto = foto;
    online();
  });
  function trocar(id, canal) {
    const c = comunidade(id);
    if (!usuarios.has(socket.id) || !c || !c.canais.includes(canal)) return;
    if (socket.data.sala) socket.leave(socket.data.sala);
    socket.data.comunidade = id; socket.data.canal = canal;
    socket.data.sala = chave(id, canal); socket.join(socket.data.sala);
    socket.emit('canal', {comunidade:id, canal, mensagens:historico[socket.data.sala]});
  }
  socket.on('criar comunidade', (nome, resposta) => {
    if (typeof resposta !== 'function') return;
    if (!usuarios.has(socket.id) || typeof nome !== 'string') return resposta({erro:'Entre no chat primeiro.'});
    nome = nome.trim();
    if (!nome || nome.length > 30 || comunidades.length >= 30 || comunidades.some(c=>c.nome.toLowerCase()===nome.toLowerCase())) return resposta({erro:'Nome inválido, repetido ou limite atingido.'});
    const id = 'com-' + proximoId++;
    comunidades.push({id, nome, canais:['geral']}); historico[chave(id,'geral')] = [];
    io.emit('comunidades', comunidades); trocar(id,'geral'); resposta({id});
  });
  socket.on('trocar comunidade', id => trocar(id,'geral'));
  socket.on('criar grupo', (nome, resposta) => {
    if (typeof resposta !== 'function') return;
    const c = comunidade(socket.data.comunidade);
    if (!usuarios.has(socket.id) || !c || typeof nome !== 'string') return resposta({erro:'Entre no chat primeiro.'});
    const grupo = nome.trim().toLowerCase().replace(/\s+/g, '-');
    if (!/^[\p{L}\p{N}_-]{1,30}$/u.test(grupo) || c.canais.includes(grupo) || c.canais.length >= 50) return resposta({erro:'Nome inválido, repetido ou limite de grupos atingido.'});
    c.canais.push(grupo); historico[chave(c.id,grupo)] = [];
    io.emit('comunidades', comunidades); resposta({grupo});
  });
  socket.on('trocar canal', canal => trocar(socket.data.comunidade, canal));
  socket.on('chat message', data => {
    if (!usuarios.has(socket.id) || typeof data?.mensagem !== 'string') return;
    const mensagem = data.mensagem.trim();
    if (!mensagem || mensagem.length > 1000) return;
    const canal = socket.data.canal;
    const dados = {id: socket.id, nome: usuarios.get(socket.id).nome, foto: usuarios.get(socket.id).foto, mensagem, canal, comunidade: socket.data.comunidade, hora: new Date().toISOString()};
    const lista = historico[socket.data.sala]; lista.push(dados); if (lista.length > 100) lista.shift();
    io.to(socket.data.sala).emit('chat message', dados);
  });
  socket.on('disconnect', () => {
    if (!usuarios.has(socket.id)) return;
    const nome = usuarios.get(socket.id).nome; usuarios.delete(socket.id);
    amizades.delete(socket.id); pedidos.delete(socket.id);
    for (const id of usuarios.keys()) { amizades.get(id).delete(socket.id); pedidos.get(id).delete(socket.id); atualizarAmigos(id); }
    io.emit('aviso', nome + ' saiu do CallAqui.'); online();
  });
});
const porta = process.env.PORT || 3000;
http.listen(porta, '0.0.0.0', () => console.log('CallAqui: http://localhost:' + porta));
