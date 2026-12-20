# Maria Caetana

A app da família (calendário, listas, contas, saúde, documentos, contactos, tarefas e refeições), para instalar no Android e no iPhone a partir do browser.

- **Código e endereço da app:** este repositório, servido pelo GitHub Pages.
- **Dados e contas de acesso:** Firebase (Firestore + Authentication), no plano gratuito.

## Ficheiros

| Ficheiro | Para que serve |
|---|---|
| `index.html` | A app |
| `shim.js` | Liga a app ao Firebase (entrada, dados, fotos, ficheiros, importar a cópia) |
| `firebase-config.js` | Os dados do projeto Firebase e os emails com acesso |
| `firestore.rules` | Regras de segurança: só os dois emails da família leem e escrevem |
| `sw.js` | Guarda a app no telemóvel para abrir sem internet |
| `manifest.webmanifest`, `icons/` | Nome e ícone da app instalada |

## Pôr a funcionar (uma vez)

1. **Firebase** (console.firebase.google.com, projeto `maria-caetana`):
   - Authentication → Sign-in method: ativar **Google** e **Email/Password**.
   - Authentication → Settings → Authorized domains: juntar **`gomesfaria.github.io`**.
   - Firestore Database → Rules: colar o conteúdo de `firestore.rules`, com os dois emails, e **Publicar**.
2. **`firebase-config.js`:** colar o `firebaseConfig` do projeto e os dois emails em `EMAILS_PERMITIDOS`.
3. **GitHub Pages:** Settings → Pages → Deploy from a branch → `main` / raiz.
   A app fica em `https://gomesfaria.github.io/maria-caetana/`.

## Instalar no telemóvel

- **Android (Chrome):** abrir o endereço → menu ⋮ → **Instalar app**.
- **iPhone (Safari):** abrir o endereço → botão Partilhar → **Adicionar ao ecrã principal**.

Cada um entra com a sua conta Google, ou com email e palavra-passe (é pedido para confirmar o email na primeira vez).

## Passar os dados da versão anterior

Na versão anterior: **Minha família → Exportar tudo**. Na app nova: **Minha família → Importar cópia** e escolher esse ficheiro.
As fotos dos documentos não vêm na cópia; juntam-se outra vez em cada documento.

## Atualizar a app

Depois de mudar o código, aumentar `VERSAO` em `sw.js` (por exemplo `mc-v2`) para os telemóveis receberem a versão nova.

## Ainda por fazer

- Notificações no telemóvel (consultas, contas a pagar, documentos a expirar).
- Faturas do email a entrar sozinhas em "Faturas do email por confirmar".
- Sincronizar com o Google Calendar.
