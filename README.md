# CallAqui
Chat acadêmico inspirado no Discord. Node.js, Express, HTTP e Socket.io.

## Local
Execute `npm install` e `npm start`. Abra http://localhost:3000 em duas abas e entre com apelidos diferentes. Envie mensagens e troque de canal para testar.

## GitHub e Render
Crie um repositório no GitHub e envie os arquivos desta pasta (sem node_modules). No Render, crie um Web Service conectado ao repositório, runtime Node, Build Command `npm ci`, Start Command `npm start`. Abra a URL fornecida pelo Render e compartilhe com a turma.

## Limitações
Demonstração sem autenticação: qualquer pessoa com o link pode entrar. Use apelidos e mensagens fictícias. Histórico de até 100 mensagens por canal em memória, perdido ao reiniciar. Não inclui mensagens privadas ou chamadas de voz.

## Perfil e grupos
Clique no avatar no rodapé para escolher, salvar ou remover uma foto. A foto fica no navegador e é compartilhada com os usuários conectados. Use uma imagem não sensível. Clique em + junto aos canais para criar um grupo público. Grupos e mensagens ficam em memória e são perdidos quando o servidor reinicia. Mensagens antigas conservam o avatar do momento do envio.

## Versão 3
Amigos online: envie, aceite, recuse ou remova amizades pelo menu Amigos. Amizades e solicitações duram enquanto os participantes estão conectados; apelidos locais são associados ao ID da sessão. Minha conta permite nome, descrição, status e foto. Aparência permite cor ou imagem local. Preferências ficam no navegador; não há autenticação nem banco de dados. Use somente em demonstração supervisionada com participantes conhecidos.

## Versão 4 — organização
Todos os arquivos do navegador estão em `public/`. O Express entrega HTML, CSS e JS pela mesma porta. Não abra o HTML diretamente nem use Live Server: execute `npm ci` e `npm start` na pasta que contém `package.json`. Se o estilo antigo aparecer, pressione Ctrl+F5. O arquivo `render.yaml` permite configurar um Blueprint no Render; alternativamente use Web Service com Root Directory vazio se package.json estiver na raiz do repositório. HTTP é módulo nativo do Node.js, sem instalação separada.

## Comunidades
Use + na barra de servidores para criar uma comunidade pública. Cada comunidade tem seus próprios canais e histórico temporário. Use + em canais de texto para criar grupos. No celular, use o seletor e + na barra lateral. Tudo é sincronizado em tempo real e reinicia com o servidor. Não há controle de acesso privado.
