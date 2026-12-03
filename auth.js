/* Login do Patinhas Shop.
   Atenção: as contas ficam salvas no navegador (localStorage), então só existem
   neste aparelho/navegador. Para um login de verdade, é preciso um servidor. */
(function () {
    var USUARIOS = 'patinhas_usuarios';
    var SESSAO = 'patinhas_sessao';
    var enc = new TextEncoder();

    function ler(chave, padrao) {
        try {
            var v = localStorage.getItem(chave);
            return v ? JSON.parse(v) : padrao;
        } catch (e) { return padrao; }
    }
    function gravar(chave, valor) {
        try { localStorage.setItem(chave, JSON.stringify(valor)); return true; }
        catch (e) { return false; }
    }
    function sessao() { return ler(SESSAO, null); }

    function hex(buf) {
        return Array.from(new Uint8Array(buf)).map(function (b) {
            return b.toString(16).padStart(2, '0');
        }).join('');
    }

    // A senha nunca é guardada em texto puro: salvamos só o hash com "sal".
    async function gerarHash(senha, sal) {
        if (window.crypto && crypto.subtle) {
            var chave = await crypto.subtle.importKey('raw', enc.encode(senha), 'PBKDF2', false, ['deriveBits']);
            var bits = await crypto.subtle.deriveBits(
                { name: 'PBKDF2', salt: enc.encode(sal), iterations: 100000, hash: 'SHA-256' }, chave, 256);
            return hex(bits);
        }
        var h = 5381, txt = sal + senha; // navegador sem Web Crypto: hash simples
        for (var i = 0; i < txt.length; i++) h = ((h * 33) ^ txt.charCodeAt(i)) >>> 0;
        return 'x' + h.toString(16);
    }

    function novoSal() {
        var a = new Uint8Array(16);
        crypto.getRandomValues(a);
        return hex(a);
    }

    async function cadastrar(nome, email, senha, confirmar) {
        nome = nome.trim();
        email = email.trim().toLowerCase();
        if (nome.length < 2) return 'Digite seu nome.';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Digite um e-mail válido.';
        if (senha.length < 6) return 'A senha precisa ter pelo menos 6 caracteres.';
        if (senha !== confirmar) return 'As senhas não são iguais.';
        var usuarios = ler(USUARIOS, {});
        if (usuarios[email]) return 'Já existe uma conta com esse e-mail. Use a aba Entrar.';
        var sal = novoSal();
        usuarios[email] = { nome: nome, sal: sal, hash: await gerarHash(senha, sal) };
        if (!gravar(USUARIOS, usuarios) || !gravar(SESSAO, { email: email, nome: nome }))
            return 'Não foi possível salvar a conta neste navegador.';
        return null;
    }

    async function entrar(email, senha) {
        email = email.trim().toLowerCase();
        var u = ler(USUARIOS, {})[email];
        if (!u || (await gerarHash(senha, u.sal)) !== u.hash) return 'E-mail ou senha incorretos.';
        gravar(SESSAO, { email: email, nome: u.nome });
        return null;
    }

    function sair() {
        try { localStorage.removeItem(SESSAO); } catch (e) { }
        location.reload();
    }

    // Topo: troca "Entrar / Cadastrar" por "Olá, Nome" + Sair
    function atualizarTopo() {
        var link = document.getElementById('link-conta');
        var s = sessao();
        if (!link || !s) return;
        link.textContent = ' Olá, ' + s.nome.split(' ')[0]; // Atenção aqui
        var btn = document.createElement('a');
        btn.href = '#';
        btn.className = 'conta-sair';
        btn.textContent = 'Sair';
        btn.addEventListener('click', function (e) { e.preventDefault(); sair(); });
        link.after(btn);
    }

    function destino() {
        var v = new URLSearchParams(location.search).get('voltar') || '';
        return /^(carrinho|produtos|index|quemsomos)\.html$/.test(v) ? v : 'index.html';
    }

    // Página login.html
    function iniciarPaginaLogin() {
        var painel = document.getElementById('painel-form');
        if (!painel) return;
        var s = sessao();
        var jaLogado = document.getElementById('painel-logado');
        if (s) {
            painel.hidden = true;
            jaLogado.hidden = false;
            document.getElementById('nome-logado').textContent = s.nome;
            document.getElementById('botao-sair').addEventListener('click', sair);
            return;
        }

        var formLogin = document.getElementById('form-login');
        var formCadastro = document.getElementById('form-cadastro');
        var abas = document.querySelectorAll('.aba');

        abas.forEach(function (aba) {
            aba.addEventListener('click', function () {
                var cadastro = aba.dataset.alvo === 'cadastro';
                formLogin.hidden = cadastro;
                formCadastro.hidden = !cadastro;
                abas.forEach(function (a) { a.setAttribute('aria-selected', String(a === aba)); });
            });
        });

        function enviar(form, acao) {
            form.addEventListener('submit', async function (e) {
                e.preventDefault();
                var msg = form.querySelector('.msg');
                var botao = form.querySelector('button[type=submit]');
                botao.disabled = true;
                msg.textContent = '';
                var erro = await acao();
                botao.disabled = false;
                if (erro) { msg.textContent = erro; return; }
                location.href = destino();
            });
        }

        enviar(formLogin, function () {
            return entrar(document.getElementById('login-email').value, document.getElementById('login-senha').value);
        });
        enviar(formCadastro, function () {
            return cadastrar(
                document.getElementById('cad-nome').value,
                document.getElementById('cad-email').value,
                document.getElementById('cad-senha').value,
                document.getElementById('cad-confirmar').value);
        });
    }

    atualizarTopo();
    iniciarPaginaLogin();
})();