/* Favoritos do Patinhas Shop.
   Os favoritos ficam salvos no navegador (localStorage), neste aparelho. */
(function () {
    var CHAVE = 'patinhas_favoritos';
    var brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

    function ler() {
        try {
            var lista = JSON.parse(localStorage.getItem(CHAVE) || '[]');
            if (!Array.isArray(lista)) return [];
            return lista.filter(function (i) {
                return i && typeof i.id === 'string' && typeof i.nome === 'string' &&
                    Number.isInteger(i.preco) && i.preco >= 0;
            }).map(function (i) {
                return {
                    id: i.id, nome: i.nome, preco: i.preco,
                    peso: typeof i.peso === 'string' ? i.peso : '',
                    parcela: typeof i.parcela === 'string' ? i.parcela : '',
                    img: /^img\/[\w.-]+$/.test(i.img || '') ? i.img : ''
                };
            });
        } catch (e) { return []; }
    }

    function gravar(lista) {
        try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch (e) { }
        atualizar();
    }

    // Mesmo identificador que o carrinho usa para o produto
    function idDe(nome) {
        return nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    }

    // Lê nome, preço, foto e peso direto do card do produto
    function lerProduto(card) {
        var nome = card.querySelector('h3').textContent.trim();
        var texto = card.querySelector('.preco').textContent.replace(/[^\d,]/g, '').replace(',', '.');
        var img = card.querySelector('.produto-img img');
        var info = card.querySelectorAll('.produto-info span');
        var parcela = card.querySelector('small');
        return {
            id: idDe(nome), nome: nome, preco: Math.round(parseFloat(texto) * 100),
            img: img ? img.getAttribute('src') : '',
            peso: info.length > 1 ? info[1].textContent.trim() : '',
            parcela: parcela ? parcela.textContent.trim() : ''
        };
    }

    function alternar(produto) {
        var lista = ler();
        var pos = lista.findIndex(function (i) { return i.id === produto.id; });
        if (pos >= 0) lista.splice(pos, 1);
        else lista.push(produto);
        gravar(lista);
    }

    // Deixa cada coração cheio (favorito) ou vazio
    function pintar() {
        var ids = ler().map(function (i) { return i.id; });
        document.querySelectorAll('.favorito').forEach(function (b) {
            var card = b.closest('.produto');
            if (!card) return;
            var nome = card.querySelector('h3').textContent.trim();
            var fav = ids.indexOf(idDe(nome)) >= 0;
            b.textContent = fav ? '♥' : '♡';
            b.classList.toggle('ativo', fav);
            b.setAttribute('aria-pressed', String(fav));
            b.setAttribute('aria-label', (fav ? 'Remover dos favoritos: ' : 'Favoritar: ') + nome);
        });
    }

    function atualizarContador() {
        var n = ler().length;
        document.querySelectorAll('.contador-fav').forEach(function (c) {
            c.textContent = n > 99 ? '99+' : n;
        });
    }

    function atualizar() {
        atualizarContador();
        pintar();
    }

    // Página favoritos.html
    function montarCard(item) {
        var card = document.createElement('article');
        card.className = 'produto';

        var caixaImg = document.createElement('div');
        caixaImg.className = 'produto-img';
        var img = document.createElement('img');
        img.src = item.img;
        img.alt = item.nome;
        caixaImg.appendChild(img);

        var coracao = document.createElement('button');
        coracao.type = 'button';
        coracao.className = 'favorito';

        var info = document.createElement('div');
        info.className = 'produto-info';
        var tipo = document.createElement('span');
        tipo.textContent = 'SUPLEMENTO PREMIUM';
        var peso = document.createElement('span');
        peso.textContent = item.peso;
        info.append(tipo, peso);

        var titulo = document.createElement('h3');
        titulo.textContent = item.nome;
        var preco = document.createElement('p');
        preco.className = 'preco';
        preco.textContent = brl.format(item.preco / 100);
        var parcela = document.createElement('small');
        parcela.textContent = item.parcela;

        var comprar = document.createElement('a');
        comprar.href = '#';
        comprar.className = 'botao botao-dourado botao-total';
        comprar.setAttribute('data-add-carrinho', '');
        comprar.textContent = 'ADICIONAR AO CARRINHO';

        card.append(caixaImg, coracao, info, titulo, preco, parcela, comprar);
        return card;
    }

    var listaEl = document.getElementById('lista-favoritos');
    function desenhar() {
        if (!listaEl) return;
        var lista = ler();
        document.getElementById('favoritos-vazio').hidden = lista.length > 0;
        listaEl.hidden = lista.length === 0;
        listaEl.textContent = '';
        lista.forEach(function (i) { listaEl.appendChild(montarCard(i)); });
        pintar();
    }

    document.addEventListener('click', function (e) {
        var botao = e.target.closest('.favorito');
        if (!botao) return;
        var card = botao.closest('.produto');
        if (!card) return;
        e.preventDefault();
        var produto = lerProduto(card);
        if (!produto.nome || !(produto.preco >= 0)) return;
        alternar(produto);
        desenhar();
    });

    window.addEventListener('storage', function () { atualizar(); desenhar(); });
    atualizar();
    desenhar();
})();