/* Formulário de contato (Quem somos): valida e mostra a mensagem de agradecimento.
   Atenção: este formulário ainda não envia o texto para lugar nenhum; para receber
   as mensagens de verdade é preciso um servidor ou um serviço de formulários. */
(function () {
    var form = document.querySelector('.formulario');
    if (!form) return;
    var nome = document.getElementById('nome');
    var email = document.getElementById('email');
    var mensagem = document.getElementById('mensagem');

    var aviso = document.createElement('p');
    aviso.className = 'aviso-form';
    aviso.setAttribute('role', 'alert');
    form.insertBefore(aviso, form.querySelector('button[type=submit]'));

    // Painel de agradecimento (fica escondido até enviar)
    var sucesso = document.createElement('div');
    sucesso.className = 'sucesso';
    sucesso.setAttribute('role', 'status');
    sucesso.innerHTML =
        '<svg viewBox="0 0 52 52" aria-hidden="true">' +
        '<circle class="anel" cx="26" cy="26" r="23" transform="rotate(-90 26 26)"/>' +
        '<path class="visto" d="M14.100 27.200l7.100 7.200 16.700-16.800"/></svg>';
    var titulo = document.createElement('h3');
    titulo.tabIndex = -1;
    titulo.textContent = 'Mensagem enviada!';
    var texto = document.createElement('p');
    var outra = document.createElement('button');
    outra.type = 'button';
    outra.className = 'botao botao-borda botao-total';
    outra.textContent = 'Enviar outra mensagem';
    sucesso.append(titulo, texto, outra);
    form.appendChild(sucesso);

    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (e) {
        e.preventDefault();
        var erro = null, campo = null;
        if (nome.value.trim().length < 2) { erro = 'Digite seu nome.'; campo = nome; }
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { erro = 'Digite um e-mail válido.'; campo = email; }
        else if (!mensagem.value.trim()) { erro = 'Escreva sua mensagem.'; campo = mensagem; }
        if (erro) { aviso.textContent = erro; campo.focus(); return; }

        aviso.textContent = '';
        var primeiro = nome.value.trim().split(/\s+/)[0];
        texto.textContent = 'Obrigado, ' + primeiro + '! Recebemos sua mensagem e vamos responder o mais rápido possível pelo e-mail informado.';
        form.classList.add('enviado');
        titulo.focus();
    });

    outra.addEventListener('click', function () {
        form.reset();
        form.classList.remove('enviado');
        nome.focus();
    });
})();