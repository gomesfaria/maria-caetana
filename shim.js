/* Maria Caetana — ligação ao Firebase.
   A app foi escrita para correr dentro do Claude (window.claude.use). Este ficheiro dá-lhe
   o mesmo "use" mas guardado no Firebase: base de dados (Firestore), fotos, ficheiros e sessão. */
(() => {
  const cfg = window.FIREBASE_CONFIG || {};
  const PERMITIDOS = (window.EMAILS_PERMITIDOS || []).map(e => String(e).trim().toLowerCase()).filter(Boolean);
  const configurado = !!(cfg.apiKey && cfg.projectId && window.firebase);

  const quandoDom = () => document.readyState === 'loading'
    ? new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }))
    : Promise.resolve();

  let pronto; const ready = new Promise(r => (pronto = r));

  /* ---------- ecrã de entrada ---------- */
  const el = id => document.getElementById(id);
  function ecra(modo, msg) {
    quandoDom().then(() => {
      const box = el('login'); if (!box) return;
      box.hidden = modo === 'dentro';
      for (const k of ['lgForm', 'lgVerif', 'lgSemAcesso', 'lgSemConfig']) el(k).hidden = true;
      if (modo === 'form') el('lgForm').hidden = false;
      if (modo === 'verificar') el('lgVerif').hidden = false;
      if (modo === 'semacesso') el('lgSemAcesso').hidden = false;
      if (modo === 'semconfig') el('lgSemConfig').hidden = false;
      el('lgMsg').textContent = msg || '';
    });
  }
  const erroPt = e => ({
    'auth/invalid-email': 'Esse email não é válido.',
    'auth/missing-password': 'Escreva a palavra-passe.',
    'auth/weak-password': 'A palavra-passe precisa de pelo menos 6 caracteres.',
    'auth/email-already-in-use': 'Já existe uma conta com esse email. Use "Entrar".',
    'auth/invalid-credential': 'Email ou palavra-passe errados.',
    'auth/wrong-password': 'Email ou palavra-passe errados.',
    'auth/user-not-found': 'Não há conta com esse email. Use "Criar conta".',
    'auth/too-many-requests': 'Demasiadas tentativas. Espere uns minutos.',
    'auth/popup-closed-by-user': 'A janela da Google foi fechada antes de terminar.',
    'auth/network-request-failed': 'Sem internet. Ligue-se e tente outra vez.',
    'auth/unauthorized-domain': 'Este endereço ainda não está autorizado no Firebase (Authentication → Settings → Authorized domains).'
  })[e && e.code] || 'Não foi possível entrar. Tente outra vez.';

  if (!configurado) {
    ecra('semconfig');
    window.claude = { use: async () => null };
    return;
  }

  firebase.initializeApp(cfg);
  const auth = firebase.auth();
  const db = firebase.firestore();
  /* guarda uma cópia no telemóvel: a app abre e funciona sem internet */
  db.enablePersistence({ synchronizeTabs: true }).catch(() => {});

  const emailPermitido = u => !PERMITIDOS.length || PERMITIDOS.includes(String(u.email || '').toLowerCase());

  auth.onAuthStateChanged(u => {
    if (!u) return ecra('form');
    if (!emailPermitido(u)) return ecra('semacesso');
    if (!u.emailVerified) return ecra('verificar');
    ecra('dentro');
    pronto();
  });

  quandoDom().then(() => {
    const val = id => (el(id).value || '').trim();
    el('lgGoogle').addEventListener('click', async () => {
      const p = new firebase.auth.GoogleAuthProvider();
      try { await auth.signInWithPopup(p); }
      catch (e) {
        if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) {
          try { await auth.signInWithRedirect(p); } catch (e2) { ecra('form', erroPt(e2)); }
        } else ecra('form', erroPt(e));
      }
    });
    el('lgForm').addEventListener('submit', async ev => {
      ev.preventDefault();
      const criar = ev.submitter && ev.submitter.value === 'criar';
      const em = val('lgEmail').toLowerCase(), pw = el('lgPass').value;
      if (PERMITIDOS.length && !PERMITIDOS.includes(em)) return ecra('form', 'Este email não tem acesso à app.');
      try {
        if (criar) {
          const r = await auth.createUserWithEmailAndPassword(em, pw);
          await r.user.sendEmailVerification();
        } else await auth.signInWithEmailAndPassword(em, pw);
      } catch (e) { ecra('form', erroPt(e)); }
    });
    el('lgJaConfirmei').addEventListener('click', async () => {
      const u = auth.currentUser; if (!u) return;
      await u.reload();
      if (u.emailVerified) { await u.getIdToken(true); ecra('dentro'); pronto(); }
      else ecra('verificar', 'Ainda não aparece confirmado. Abra o link do email e tente outra vez.');
    });
    el('lgReenviar').addEventListener('click', async () => {
      try { await auth.currentUser.sendEmailVerification(); ecra('verificar', 'Email enviado outra vez.'); }
      catch (e) { ecra('verificar', erroPt(e)); }
    });
    for (const id of ['lgSair1', 'lgSair2']) el(id).addEventListener('click', () => auth.signOut());
  });

  window.__sair = () => auth.signOut().then(() => location.reload());
  window.__email = () => (auth.currentUser && auth.currentUser.email) || '';

  /* ---------- fotos e PDF dos documentos (guardados no Firestore) ---------- */
  const blobs = {};
  const VAZIO = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
  function dataUrlParaBlob(u) {
    const [cab, b64] = String(u).split(','); const tipo = (cab.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
    const bin = atob(b64), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: tipo });
  }
  const paraDataUrl = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(b); });
  let blobsLigado = false;
  function ligarBlobs() {
    if (blobsLigado) return; blobsLigado = true;
    db.collection('blobs').onSnapshot(s => {
      s.docChanges().forEach(c => {
        const id = c.doc.id;
        if (blobs[id]) { URL.revokeObjectURL(blobs[id]); delete blobs[id]; }
        if (c.type !== 'removed') { try { blobs[id] = URL.createObjectURL(dataUrlParaBlob(c.doc.data().data)); } catch (e) {} }
      });
      if (typeof window.renderAll === 'function') try { window.renderAll(); } catch (e) {}
    }, () => {});
  }
  window.__blobUrl = id => blobs[id] || VAZIO;

  /* reduz fotos até caberem num registo do Firestore (máximo ~700 KB) */
  const LIMITE = 700000;
  async function reduzir(file) {
    let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { return file; }
    for (const [lado, q] of [[1800, .82], [1400, .75], [1100, .7], [900, .65]]) {
      const sc = Math.min(1, lado / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
      if (b && b.size <= LIMITE) return b;
    }
    return file;
  }
  const assets = {
    async upload(blob, opts) {
      const tipo = (opts && opts.type) || blob.type || '';
      if (!/^image\/(jpeg|png|webp|gif)$/.test(tipo) && tipo !== 'application/pdf') throw { code: 'unsupported_type' };
      const b = tipo.startsWith('image/') ? await reduzir(blob) : blob;
      if (b.size > LIMITE) throw { code: 'too_large' };
      const ref = db.collection('blobs').doc();
      await ref.set({ data: await paraDataUrl(b), tipo: b.type || tipo, criado: Date.now() });
      blobs[ref.id] = URL.createObjectURL(b);
      return { id: ref.id, url: blobs[ref.id], sizeBytes: b.size, contentType: b.type || tipo };
    },
    async delete(id) { await db.collection('blobs').doc(id).delete(); return { deleted: true }; },
    async list() { return { assets: [], usage: {} }; }
  };

  /* ---------- guardar ficheiros (cópia de segurança, Excel) ---------- */
  const downloads = {
    async save({ filename, data }) {
      const tipo = /\.json$/.test(filename) ? 'application/json' : /\.csv$/.test(filename) ? 'text/csv' : 'application/octet-stream';
      const b = data instanceof Blob ? data : new Blob([data], { type: tipo });
      const u = URL.createObjectURL(b), a = document.createElement('a');
      a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 30000);
      return { status: 'saved' };
    }
  };

  /* ---------- importar a cópia da versão anterior ---------- */
  const COLECOES = ['eventos', 'datas', 'compras', 'despensa', 'listas', 'itens', 'movimentos', 'fixos', 'objetivos', 'faturas', 'tarefas', 'ementa', 'documentos', 'contactos', 'medicoes', 'vacinas', 'tomas', 'medicamentos', 'mensagens'];
  window.__importar = async file => {
    const j = JSON.parse(await file.text());
    if (!j || j.app !== 'Maria Caetana') throw new Error('formato');
    const ops = [];
    for (const c of COLECOES) for (const d of (j[c] || [])) {
      if (!d || !d.id) continue;
      const { id, ...dados } = d;
      if (c === 'documentos') dados.fotos = []; /* as fotos não vêm na cópia: juntam-se outra vez */
      ops.push([db.collection(c).doc(String(id)), dados]);
    }
    const nm = j.nomes || {};
    if (j.nomes) ops.push([db.doc('config/familia'), j.nomes]);
    if (j.orcamento && Object.keys(j.orcamento).length) ops.push([db.doc('config/orcamento'), j.orcamento]);
    if (j.categoriasProprias && Object.keys(j.categoriasProprias).length) ops.push([db.doc('config/categorias'), j.categoriasProprias]);
    const fichas = { 'Maria Caetana': 'saude/perfil', [nm.a || 'Rui']: 'saude/a', [nm.b || 'Ana']: 'saude/b' };
    for (const [k, v] of Object.entries(j.fichasSaude || {})) if (fichas[k] && v && Object.keys(v).length) ops.push([db.doc(fichas[k]), v]);
    for (let i = 0; i < ops.length; i += 400) {
      const lote = db.batch(); ops.slice(i, i + 400).forEach(([r, d]) => lote.set(r, d)); await lote.commit();
    }
    return ops.length;
  };

  /* ---------- o mesmo "use" que a app usava no Claude ---------- */
  const user = { can: async () => true, isOwner: () => true, canEdit: () => true, id: async () => (auth.currentUser || {}).uid };
  window.claude = {
    use: async nome => {
      if (nome === 'db') { await ready; ligarBlobs(); return db; }
      if (nome === 'assets') { await ready; return assets; }
      if (nome === 'downloads') return downloads;
      if (nome === 'user') return user;
      return null;
    }
  };
})();
