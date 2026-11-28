# IMTELC Connect

Rede social escolar do IMTELC (classes 10ª a 13ª): chat colectivo em tempo real, mensagens privadas, pedidos de amizade, perfis e painel de administração.

## Pôr online no Render
1. Cria um repositório no GitHub e envia todos estes ficheiros (botão **Add file → Upload files**).
2. No Render: **New → Web Service**, escolhe o repositório.
   - Runtime: Node
   - Build Command: `npm install`
   - Start Command: `npm start`
3. Em **Environment**, cria 3 variáveis:
   - `DATABASE_URL`: no Neon, projeto *imtelc-connect* → **Connect** → copia a connection string
   - `JWT_SECRET`: uma frase longa e secreta qualquer
   - `ADMIN_USERNAME`: o nome de utilizador que vais usar como administrador (ex.: `admin`)
4. Quando estiver online, **cria a conta com esse mesmo utilizador**: ela fica automaticamente como administradora.

Nunca coloques a DATABASE_URL dentro do código nem no GitHub.
