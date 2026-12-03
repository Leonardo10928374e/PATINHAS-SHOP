/* Carrinho do Patinhas Shop.
   Os itens ficam salvos no navegador (localStorage) de quem está comprando. */
(function () {
    var CHAVE = 'patinhas_carrinho';
    var FRETE_GRATIS = 19900; // em centavos, igual ao aviso do topo do site
    var brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

    function ler() {
        try {
            var lista = JSON.parse(localStorage.getItem(CHAVE) || '[]');
            if (!Array.isArray(lista)) return [];
            return lista.filter(function (i) {
                return i && typeof i.id === 'string' && typeof i.nome === 'string' &&
                    Number.isInteger(i.preco) && i.preco >= 0 && Number.isInteger(i.qtd) && i.qtd > 0;
            }).map(function (i) {
                return {
                    id: i.id, nome: i.nome, preco: i.preco, qtd: Math.min(i.qtd, 99),
                    img: /^img\/[\w.-]+$/.test(i.img || '') ? i.img : ''
                };
            });
        } catch (e) { return []; }
    }

    function gravar(lista) {
        try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch (e) { }
        atualizarContador();
    }

    function subtotal(lista) {
        return lista.reduce(function (s, i) { return s + i.preco * i.qtd; }, 0);
    }

    function atualizarContador() {
        var n = ler().reduce(function (s, i) { return s + i.qtd; }, 0);
        document.querySelectorAll('.contador').forEach(function (c) {
            c.textContent = n > 99 ? '99+' : n;
        });
    }

    // Lê nome, preço e foto direto do card do produto
    function lerProduto(botao) {
        var card = botao.closest('.produto');
        var nome = card.querySelector('h3').textContent.trim();
        var texto = card.querySelector('.preco').textContent.replace(/[^\d,]/g, '').replace(',', '.');
        var img = card.querySelector('.produto-img img');
        var id = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return {
            id: id, nome: nome, preco: Math.round(parseFloat(texto) * 100),
            img: img ? img.getAttribute('src') : '', qtd: 1
        };
    }

    function adicionar(produto) {
        var lista = ler();
        var existente = lista.find(function (i) { return i.id === produto.id; });
        if (existente) existente.qtd = Math.min(existente.qtd + 1, 99);
        else lista.push(produto);
        gravar(lista);
    }

    // Aviso "foi para o carrinho"
    var aviso, temporizador;
    function criarAviso() {
        aviso = document.createElement('div');
        aviso.className = 'aviso-carrinho';
        aviso.setAttribute('role', 'status');
        document.body.appendChild(aviso);
    }
    function avisar(nome) {
        var texto = document.createElement('span');
        texto.textContent = '✓ ' + nome + ' foi para o carrinho';
        var link = document.createElement('a');
        link.href = 'carrinho.html';
        link.textContent = 'Ver carrinho';
        aviso.textContent = '';
        aviso.append(texto, link);
        aviso.classList.add('visivel');
        clearTimeout(temporizador);
        temporizador = setTimeout(function () { aviso.classList.remove('visivel'); }, 3500);
    }

    document.addEventListener('click', function (e) {
        var botao = e.target.closest('[data-add-carrinho]');
        if (!botao) return;
        e.preventDefault();
        var produto = lerProduto(botao);
        if (!produto.nome || !(produto.preco >= 0)) return;
        adicionar(produto);
        avisar(produto.nome);
    });

    // Página carrinho.html
    function montarLinha(item) {
        var li = document.createElement('li');
        li.className = 'item-carrinho';
        li.dataset.id = item.id;

        var img = document.createElement('img');
        img.src = item.img;
        img.alt = '';

        var info = document.createElement('div');
        var nome = document.createElement('strong');
        nome.className = 'item-nome';
        nome.textContent = item.nome;
        var unit = document.createElement('span');
        unit.className = 'item-unit';
        unit.textContent = brl.format(item.preco / 100) + ' cada';
        info.append(nome, unit);

        var qtd = document.createElement('div');
        qtd.className = 'qtd';
        var menos = botaoAcao('−', 'menos', 'Diminuir quantidade de ' + item.nome);
        menos.disabled = item.qtd <= 1;
        var valor = document.createElement('span');
        valor.textContent = item.qtd;
        var mais = botaoAcao('+', 'mais', 'Aumentar quantidade de ' + item.nome);
        mais.disabled = item.qtd >= 99;
        qtd.append(menos, valor, mais);

        var direita = document.createElement('div');
        direita.className = 'item-direita';
        var total = document.createElement('span');
        total.className = 'item-total';
        total.textContent = brl.format(item.preco * item.qtd / 100);
        var remover = botaoAcao('Remover', 'remover', 'Remover ' + item.nome + ' do carrinho');
        remover.className = 'item-remover';
        direita.append(total, remover);

        li.append(img, info, qtd, direita);
        return li;
    }

    function botaoAcao(texto, acao, rotulo) {
        var b = document.createElement('button');
        b.type = 'button';
        b.dataset.acao = acao;
        b.textContent = texto;
        b.setAttribute('aria-label', rotulo);
        return b;
    }

    function iniciarPaginaCarrinho() {
        var listaEl = document.getElementById('lista-itens');
        if (!listaEl) return;
        var vazio = document.getElementById('carrinho-vazio');
        var cheio = document.getElementById('carrinho-cheio');
        var msgFinal = document.getElementById('msg-final');

        function desenhar() {
            var lista = ler();
            vazio.hidden = lista.length > 0;
            cheio.hidden = lista.length === 0;
            listaEl.textContent = '';
            lista.forEach(function (i) { listaEl.appendChild(montarLinha(i)); });
            var total = subtotal(lista);
            document.getElementById('res-subtotal').textContent = brl.format(total / 100);
            document.getElementById('res-total').textContent = brl.format(total / 100);
            var frete = document.getElementById('msg-frete');
            var ganhou = total >= FRETE_GRATIS;
            frete.className = 'msg-frete' + (ganhou ? ' ok' : '');
            frete.textContent = ganhou ? 'Você ganhou frete grátis!' :
                'Faltam ' + brl.format((FRETE_GRATIS - total) / 100) + ' para o frete grátis.';
            msgFinal.textContent = '';
        }

        listaEl.addEventListener('click', function (e) {
            var botao = e.target.closest('button[data-acao]');
            if (!botao) return;
            var id = botao.closest('li').dataset.id;
            var lista = ler();
            var item = lista.find(function (i) { return i.id === id; });
            if (!item) return;
            if (botao.dataset.acao === 'mais') item.qtd = Math.min(item.qtd + 1, 99);
            if (botao.dataset.acao === 'menos') item.qtd = Math.max(item.qtd - 1, 1);
            if (botao.dataset.acao === 'remover') lista = lista.filter(function (i) { return i.id !== id; });
            gravar(lista);
            desenhar();
        });

        document.getElementById('btn-esvaziar').addEventListener('click', function () {
            gravar([]);
            desenhar();
        });

        document.getElementById('btn-finalizar').addEventListener('click', function () {
            var logado = false;
            try { logado = !!localStorage.getItem('patinhas_sessao'); } catch (e) { }
            if (!logado) { location.href = 'login.html?voltar=carrinho.html'; return; }
            msgFinal.textContent = 'O pagamento ainda não está disponível nesta versão do site.';
        });

        window.addEventListener('storage', desenhar);
        desenhar();
    }

    criarAviso();
    atualizarContador();
    window.addEventListener('storage', atualizarContador);
    iniciarPaginaCarrinho();
})();