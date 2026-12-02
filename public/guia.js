// Guia de membros: catálogo e respostas locais, sem acesso à conta nem ao conteúdo das conversas.
(() => {
  'use strict';

  const config = () => typeof window.IS_set === 'function';
  const extendedChat = () => typeof window.ConnectChat?.toolbar === 'function';
  const topics = [
    {
      id: 'entrar', group: 'Primeiros passos', title: 'Criar conta ou iniciar sessão',
      summary: 'Usa o formulário inicial para te juntares à comunidade escolar.',
      keys: 'registar cadastro login entrar sessão inscrição criar conta utilizador username',
      steps: [
        'Se ainda não tens conta, toca em «Criar conta nova». Preenche o nome, a classe, a sala e os restantes campos do formulário.',
        'Escolhe um utilizador com 3 a 20 letras ou números (também pode conter ponto e sublinhado) e uma palavra-passe com pelo menos 6 caracteres. Toca em «Criar conta».',
        'Se já tens conta, escolhe «Já tenho conta», escreve o utilizador e a palavra-passe e toca em «Entrar».'
      ],
      tip: 'Se não conseguires entrar, confirma que estás a usar o teu utilizador, não o nome completo. Nunca escrevas a palavra-passe neste guia.'
    },
    {
      id: 'acesso', group: 'Primeiros passos', title: 'Resolver problemas de acesso',
      summary: 'O guia não recupera contas nem verifica o estado da tua sessão.',
      keys: 'esqueci esquecer esquecida esquecime recuperar recuperação redefinir senha palavra-passe não consigo entrar conta suspensa banida erro login acesso',
      steps: [
        'Se a sessão expirou, volta a entrar no formulário inicial.',
        'Se te esqueceste da palavra-passe ou o ecrã diz que a conta foi suspensa, fala com a direção da escola por um canal que já conheças.'
      ]
    },
    {
      id: 'privado', group: 'Conversas', title: 'Enviar uma mensagem privada',
      summary: 'Encontra alguém na área Pessoas e abre uma conversa a dois.',
      keys: 'chat privado dm pv mensagem direta iniciar começo começar escrever escrevo enviar envio mensagem privada falar pessoa contacto primeira mensagem',
      steps: [
        'Abre «Pessoas». Usa «Procurar por nome» ou os filtros de classe para encontrar a pessoa.',
        'Entra em «Ver perfil» e toca em «Enviar mensagem».',
        'Escreve na caixa «Mensagem» e toca no botão de enviar.'
      ],
      tip: 'A opção de envio pode depender das regras de privacidade ou das restrições da conta.'
    },
    {
      id: 'colectivo', group: 'Conversas', title: 'Usar o chat colectivo',
      summary: 'O chat colectivo é partilhado com a comunidade, não é uma conversa privada.',
      keys: 'chat geral coletivo colectivo público comunidade falar todos',
      steps: [
        'Abre «Chats» e escolhe «Chat colectivo».',
        'Lê a conversa e escreve na caixa «Mensagem» para participar.',
        'Para falar só com uma pessoa, abre o perfil dela em «Pessoas» e usa «Enviar mensagem».'
      ],
      tip: 'Não publiques contactos, palavras-passe ou outra informação privada no chat colectivo.'
    },
    {
      id: 'grupos', group: 'Conversas', title: 'Criar ou gerir um grupo',
      summary: 'Conversa com várias pessoas. A gestão do grupo depende das tuas permissões.',
      keys: 'grupo grupos novo grupo criar grupo membros adicionar grupo setor sair grupo',
      steps: [
        'Em «Chats», toca no botão de nova conversa (canto inferior direito) e escolhe «Novo grupo». Escreve o nome, selecciona os membros e toca em «Criar».',
        'Abre o grupo e toca no nome, no topo, para veres a informação e a lista de membros.',
        'Se administras o grupo, usa «Editar grupo» ou «Adicionar membros». No fundo da informação do grupo, encontras «Sair do grupo».'
      ]
    },
    {
      id: 'mensagens', group: 'Conversas', title: 'Responder, editar ou reencaminhar',
      summary: 'Toca numa mensagem para veres as acções disponíveis.',
      keys: 'responder respondo resposta citar resposta citação editar edito corrigir copiar reencaminhar reencaminho encaminhar encaminhamento apagar apago eliminar deletar excluir',
      steps: [
        'Toca na mensagem, escolhe «Responder», escreve a resposta e envia. A mensagem original fica referenciada.',
        'Para enviar uma cópia para outra conversa, usa «Reencaminhar» e escolhe o destino.',
        'Se a mensagem de texto for tua, podes escolher «Editar», corrigir o texto e voltar a enviar.'
      ],
      tip: '«Apagar para mim» não apaga a mensagem para as outras pessoas. «Apagar para todos» só aparece quando tens permissão.'
    },
    {
      id: 'audio', group: 'Conversas', title: 'Enviar áudio ou stickers',
      summary: 'Usa o microfone ou abre o painel de stickers junto à caixa de mensagem.',
      keys: 'audio áudio microfone voz gravação gravar gravo nota de voz som sticker stickers figurinha figurinhas',
      steps: [
        'Toca no microfone e permite o acesso no navegador, se for pedido. Cada gravação pode durar até um minuto.',
        'Toca novamente no botão de envio para terminares e enviares a gravação; usa o caixote do lixo para cancelar.',
        'Para enviar um sticker, abre «Stickers» e escolhe um. Usa «Criar» nesse painel para transformar uma imagem tua num sticker.'
      ],
      tip: 'Se o microfone não funcionar, confirma a permissão nas definições do navegador e do dispositivo.'
    },
    {
      id: 'temporarias', group: 'Conversas', title: 'Usar mensagens temporárias',
      summary: 'A duração escolhida aplica-se às novas mensagens dessa conversa.',
      keys: 'temporárias temporária temporizador duração desaparece temporario expira tempo temporarias apagar automaticamente',
      steps: [
        'Abre a conversa, toca em «⋮» e procura «Mensagens temporárias».',
        'Escolhe uma duração ou «Desligado». A regra não altera mensagens enviadas antes de a activares.',
        'Nos grupos só os administradores do grupo podem alterar a duração; no chat colectivo, só a administração.'
      ],
      tip: 'As mensagens temporárias não impedem que alguém copie o texto ou faça uma captura do ecrã.'
    },
    {
      id: 'historico', group: 'Conversas', title: 'Pesquisar no histórico da conversa',
      summary: 'Procura texto só no chat aberto ou consulta mensagens anteriores por data.',
      keys: 'pesquisar mensagens pesquiso localizo procuro procurar mensagens pesquisar no chat procurar mensagem busca no chat busca mensagens pesquisa de mensagens pesquisa na conversa encontrar mensagem localizar mensagem separadores por data divisores de data histórico conversa',
      when: extendedChat,
      steps: [
        'Abre o chat onde queres pesquisar e toca em «Pesquisar» na barra da conversa.',
        'Escreve uma palavra ou frase em «Texto da mensagem» e toca em «Pesquisar». Os resultados são apenas dessa conversa.',
        'Para percorrer o histórico na própria conversa, usa os separadores como «Hoje» e «Ontem». Se aparecer «Carregar mensagens anteriores», toca para ver mensagens mais antigas.'
      ],
      tip: '«Procurar conversa», na lista de chats, procura pelo nome da conversa e não pelo texto das mensagens.'
    },
    {
      id: 'favoritas', group: 'Conversas', title: 'Guardar e consultar mensagens favoritas',
      summary: 'Usa a estrela para voltares a mensagens importantes da conversa.',
      keys: 'estrela salvar mensagem mensagens favoritas favorita favoritar favoritas favorito favoritos mensagens marcadas mensagens com estrela guardar mensagem',
      when: extendedChat,
      steps: [
        'Toca na mensagem para abrir as opções e escolhe «Marcar como favorita».',
        'Toca em «Favoritas» na barra da conversa para ver as mensagens que marcaste nesse chat.',
        'Para desfazer a marcação, volta ao menu da mensagem e escolhe «Retirar dos favoritos».'
      ],
      tip: 'As marcações só ficam disponíveis para esta conta e neste navegador.'
    },
    {
      id: 'organizar', group: 'Conversas', title: 'Procurar e fixar conversas',
      summary: 'Encontra um chat pelo nome ou fixa-o para voltares mais facilmente.',
      keys: 'procurar conversa pesquisa de chats encontrar chat fixar fixo desafixar desafixo pin fixadas filtro rascunho rascunhos não lidas',
      when: extendedChat,
      steps: [
        'Em «Chats», prime sem largar a conversa que queres no topo da lista.',
        'Toca em «Afixar conversa». Para desfazer, prime outra vez e toca em «Desafixar conversa».',
        'Se começares a escrever sem enviar, o rascunho volta a aparecer quando abrires a mesma conversa neste navegador.'
      ],
      tip: 'As conversas fixadas e os rascunhos ficam associados a esta conta neste navegador.'
    },
    {
      id: 'amigos', group: 'Comunidade', title: 'Encontrar pessoas e adicionar amigos',
      summary: 'Envia, aceita ou recusa pedidos de amizade.',
      keys: 'pessoas amigos amizade pedido pedidos pesquisar pessoa encontrar procurar nome classe aceitar recusar',
      steps: [
        'Abre «Pessoas» e pesquisa pelo nome ou filtra por classe.',
        'Toca em «Pedir amizade» no cartão da pessoa. O botão dá lugar a «Pedido enviado» até a pessoa responder.',
        'Em «Chats», procura «Pedidos de amizade» para aceitar ou recusar os pedidos que recebeste.'
      ]
    },
    {
      id: 'estados', group: 'Comunidade', title: 'Publicar ou ver um estado',
      summary: 'Os estados de foto ou texto ficam disponíveis durante 24 horas.',
      keys: 'estados estado status historia stories publicar foto estado texto visualizações',
      steps: [
        'Abre «Estados». Usa os botões de texto ou foto para criar uma publicação.',
        'Escreve o texto ou escolhe uma imagem e, se quiseres, acrescenta uma legenda. Toca no botão «Publicar».',
        'Toca no nome de outra pessoa na lista para veres o seu estado. Abre «O meu estado» para reveres os teus.'
      ]
    },
    {
      id: 'eventos', group: 'Comunidade', title: 'Consultar eventos escolares',
      summary: 'Vê o que foi publicado na área Eventos.',
      keys: 'evento eventos escola atividade atividades agenda calendário comunicados horário',
      steps: [
        'Abre «Eventos» na barra de navegação.',
        'Lê o título e a descrição de cada publicação. Se tiver data e hora, estas aparecem no cartão do evento.',
        'Se a lista estiver vazia, ainda não há eventos publicados. A publicação é reservada a membros autorizados.'
      ]
    },
    {
      id: 'perfil', group: 'Configurações', title: 'Editar o meu perfil',
      summary: 'Actualiza o teu nome, descrição e foto de perfil.',
      keys: 'editar perfil foto perfil avatar biografia descrição curso sala guardar foto',
      steps: () => [
        config() ? 'Abre «Config» → «Conta» → «Editar perfil».' : 'Abre «Perfil» e procura «Editar perfil».',
        'Actualiza os campos. Para trocar a foto, toca em «Escolher foto de perfil» e selecciona uma imagem.',
        'Toca em «Guardar» para aplicar as alterações.'
      ]
    },
    {
      id: 'senha', group: 'Configurações', title: 'Alterar a palavra-passe',
      summary: 'Se já tens sessão iniciada, muda a palavra-passe nas configurações da conta.',
      keys: 'alterar palavra-passe trocar palavra passe mudo senha mudar senha mudar palavra-passe trocar senha alterar senha',
      when: config,
      steps: [
        'Abre «Config» → «Conta» e escolhe «Alterar palavra-passe».',
        'Preenche o formulário com a palavra-passe actual e uma nova com pelo menos 6 caracteres. Confirma a alteração.'
      ],
      tip: 'Se já não consegues iniciar sessão, consulta «Resolver problemas de acesso».'
    },
    {
      id: 'privacidade', group: 'Configurações', title: 'Controlar a privacidade e os vistos',
      summary: 'Escolhe quem pode ver a tua foto e os teus estados ou enviar-te mensagens privadas.',
      keys: 'privacidade vistos recibos leitura vistos azuis quem pode ver online ocultar invisível',
      when: config,
      steps: [
        'Abre «Config» → «Privacidade».',
        'Em «Recibos de leitura» escolhe se mostras os tiques azuis. Em «Estados» escolhe quem vê os teus estados e se mostras a confirmação de visualização.',
        'Se desligares «Recibos de leitura», deixas de enviar e de ver os vistos azuis nas conversas privadas.'
      ]
    },
    {
      id: 'seguranca', group: 'Configurações', title: 'Bloquear, denunciar ou pedir ajuda',
      summary: 'Usa as ferramentas da app se precisares de protecção ou de contactar a escola.',
      keys: 'bloquear bloqueio desbloquear denunciar denuncia assédio bullying abuso não quero contacto spam reportar reportar problema segurança direção moderador ajuda humana',
      when: config,
      steps: [
        'Para bloquear ou denunciar alguém, abre o perfil da pessoa e procura «Segurança».',
        'Para reportar conteúdo, toca na mensagem e procura «Denunciar mensagem», quando estiver disponível. Escolhe o motivo que melhor descreve o problema.',
        'Para pedir ajuda humana, abre «Config» → «Ajuda e informações» → «Falar com a direção». Para falhas na app, existe também «Reportar um problema».'
      ],
      tip: 'O Guia de membros não envia denúncias, não lê conversas e não contacta a direção por ti.'
    },
    {
      id: 'notificacoes', group: 'Configurações', title: 'Gerir notificações',
      summary: 'Escolhe os tipos de aviso e confirma a permissão do dispositivo.',
      keys: 'notificação notificações avisos alerta push desativar alerta ativar notificações não recebo notificações som',
      when: config,
      steps: [
        'Abre «Config» → «Notificações».',
        'Se «Receber notificações» estiver disponível, activa a opção e aceita a permissão do navegador.',
        'Em «Avisar-me de», selecciona os tipos de aviso que pretendes. Se bloqueaste o pedido de permissão, verifica as definições do navegador.'
      ]
    },
    {
      id: 'aparencia', group: 'Configurações', title: 'Mudar o aspecto das conversas',
      summary: 'Personaliza o tema, o tamanho da letra e as animações.',
      keys: 'tema escuro claro aparência aspeto aspecto letra acessibilidade animações fundo wallpaper papel de parede chat prefs',
      when: config,
      steps: () => [
        'Abre «Config» → «Conversas».',
        'Escolhe «Tema» para alternar entre claro, escuro e automático. Usa «Tamanho da letra» para ajustar as mensagens.',
        ...(typeof window.IS_wpOpen === 'function' ? ['Usa «Fundo das conversas» para mudar o fundo.'] : []),
        'Se preferes menos movimento no ecrã, activa «Reduzir animações».'
      ]
    }
  ];

  const planned = [
    { title: 'Ferramentas de organização de conversas', keys: 'pesquisar mensagem pesquisar mensagens pesquisar no chat procurar mensagem busca no chat pesquisa de mensagens pesquisa na conversa encontrar mensagem pesquisa no chat localizar mensagem separadores por data divisores de data fixar conversa desafixar conversa rascunho' },
    { title: 'Mensagens com estrela', keys: 'estrela salvar mensagem mensagens favoritas favorita favoritar favoritas favorito favoritos mensagens marcadas mensagens com estrela guardar mensagem' }
  ];
  const contexts = {
    login: ['Antes de entrar', ['entrar', 'acesso'], [['Como crio uma conta?', 'entrar'], ['Esqueci-me da palavra-passe', 'acesso']]],
    chat: ['Lista de chats', ['privado', 'organizar', 'colectivo', 'grupos', 'amigos'], [['Como começo uma conversa?', 'privado'], ['Como crio um grupo?', 'grupos'], ['Como fixo uma conversa?', 'organizar']]],
    conversa: ['Nesta conversa', ['mensagens', 'historico', 'favoritas', 'audio', 'temporarias', 'seguranca'], [['Como respondo a uma mensagem?', 'mensagens'], ['Como gravo um áudio?', 'audio'], ['Como pesquiso mensagens?', 'historico'], ['Como marco uma favorita?', 'favoritas']]],
    grupo: ['Informação do grupo', ['grupos', 'mensagens', 'temporarias'], [['Como adiciono membros?', 'grupos'], ['Como altero a duração das mensagens?', 'temporarias']]],
    pessoas: ['Área Pessoas', ['amigos', 'privado', 'seguranca'], [['Como peço amizade?', 'amigos'], ['Como envio uma mensagem privada?', 'privado'], ['Como bloqueio alguém?', 'seguranca']]],
    estados: ['Área Estados', ['estados', 'privacidade'], [['Como publico um estado?', 'estados'], ['Quem pode ver os meus estados?', 'privacidade']]],
    eventos: ['Área Eventos', ['eventos'], [['Onde vejo os eventos?', 'eventos'], ['Como publico um estado?', 'estados']]],
    perfil: ['Perfil e configurações', ['perfil', 'senha', 'privacidade', 'notificacoes', 'aparencia', 'seguranca'], [['Como altero a foto?', 'perfil'], ['Como configuro avisos?', 'notificacoes'], ['Como falo com a direção?', 'seguranca']]]
  };

  const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const ignore = new Set('a o e as ao os um uma uns nas na nos no do dos da das de em me meu minha meus minhas teu para por com como qual quais consigo quero posso usar faco fazer onde quando que se ve vejo isso imtelc connect'.split(' '));
  const words = text => [...new Set(normalize(text).split(' ').filter(w => w.length > 1 && !ignore.has(w)))];
  const contains = (text, term) => (` ${text} `).includes(` ${term} `);
  const icon = {
    assistant: '<path d="M11 3.5l1.9 5.1 5.1 1.9-5.1 1.9L11 17.5l-1.9-5.1L4 10.5l5.1-1.9z"/><path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    bubble: '<path d="M4 5.5h16v11H9.5L5 20v-3.5H4z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9a2.8 2.8 0 0 1 5.5.6c0 1.9-2.7 2.4-2.7 4.2m0 2.4h.01"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    book: '<path d="M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v13"/>',
    ask: '<path d="M4 4h16v12h-7l-5 4v-4H4z"/><path d="M8 10h8"/>',
    search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>'
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function badge(name) {
    const node = element('span', 'imc-guia-icon');
    node.setAttribute('aria-hidden', 'true');
    node.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icon[name]}</svg>`;
    return node;
  }

  function button(text, className, fn, name) {
    const node = element('button', className);
    node.type = 'button';
    if (name) node.append(badge(name));
    if (text) node.append(element('span', 'imc-guia-text', text));
    node.addEventListener('click', fn);
    return node;
  }

  function mount() {
    const app = document.getElementById('app');
    const masthead = document.querySelector('body > header');
    const nav = document.getElementById('nav');
    const dialog = element('dialog');
    if (!app || !masthead || !nav || typeof dialog.showModal !== 'function' || document.getElementById('imc-guia')) return;
    dialog.id = 'imc-guia';
    dialog.setAttribute('aria-labelledby', 'imc-guia-title');
    const surface = element('div', 'imc-guia-surface');
    const top = element('div', 'imc-guia-top');
    const brand = element('div', 'imc-guia-brand');
    const title = element('h2', '', 'Guia de membros');
    title.id = 'imc-guia-title';
    const heading = element('div', 'imc-guia-heading');
    heading.append(element('p', 'imc-guia-eyebrow', 'IMTELC Connect'), title);
    brand.append(badge('assistant'), heading);
    const close = button('', 'imc-guia-close', () => dialog.close(), 'close');
    close.setAttribute('aria-label', 'Fechar ajuda');
    close.autofocus = true;
    top.append(brand, close);
    const mode = element('div', 'imc-guia-mode');
    mode.setAttribute('role', 'group');
    mode.setAttribute('aria-label', 'Modo de ajuda');
    const view = element('div', 'imc-guia-content');
    const guide = element('section', 'imc-guia-guides');
    guide.id = 'imc-guia-guides';
    const ask = element('section', 'imc-guia-ask');
    ask.id = 'imc-guia-ask';
    const guidesButton = button('Guias', '', () => setMode(false), 'book');
    const askButton = button('Perguntar', '', () => setMode(true), 'ask');
    guidesButton.setAttribute('aria-controls', guide.id);
    askButton.setAttribute('aria-controls', ask.id);
    mode.append(guidesButton, askButton);

    const contextLabel = element('p', 'imc-guia-context');
    const searchLabel = element('label', 'imc-guia-label', 'Pesquisar nos guias');
    const searchWrap = element('div', 'imc-guia-search');
    const search = element('input');
    search.type = 'search';
    search.id = 'imc-guia-search';
    search.maxLength = 160;
    search.autocomplete = 'off';
    search.placeholder = 'Ex.: áudio, grupos, privacidade';
    searchLabel.htmlFor = search.id;
    searchWrap.append(badge('search'), search);
    const count = element('p', 'imc-guia-caption');
    count.setAttribute('role', 'status');
    const results = element('div', 'imc-guia-results');
    guide.append(contextLabel, searchLabel, searchWrap, count, results);

    const intro = element('p', 'imc-guia-bubble', 'Olá! Posso indicar-te, passo a passo, como usar a app. Escolhe uma pergunta rápida ou escreve a tua.');
    const quick = element('div', 'imc-guia-quick');
    quick.setAttribute('role', 'group');
    quick.setAttribute('aria-label', 'Perguntas rápidas');
    const log = element('div', 'imc-guia-log');
    log.setAttribute('role', 'log');
    log.setAttribute('aria-label', 'Respostas do guia');
    log.setAttribute('aria-relevant', 'additions');
    ask.append(intro, quick, log);
    view.append(guide, ask);

    const form = element('form', 'imc-guia-form');
    const formRow = element('div', 'imc-guia-form-row');
    const questionLabel = element('label', 'imc-guia-label', 'A tua pergunta');
    const question = element('input');
    question.id = 'imc-guia-question';
    question.type = 'text';
    question.required = true;
    question.maxLength = 160;
    question.autocomplete = 'off';
    question.spellcheck = false;
    question.setAttribute('autocorrect', 'off');
    question.placeholder = 'Ex.: Como envio um áudio?';
    questionLabel.htmlFor = question.id;
    const submit = element('button', 'imc-guia-submit', 'Perguntar');
    submit.type = 'submit';
    formRow.append(question, submit);
    const privacy = element('p', 'imc-guia-caption', 'As perguntas não são enviadas nem guardadas. Não escrevas dados pessoais ou palavras-passe.');
    privacy.id = 'imc-guia-privacy';
    question.setAttribute('aria-describedby', privacy.id);
    form.setAttribute('autocomplete', 'off');
    form.append(questionLabel, formRow, privacy);
    surface.append(top, mode, view, form);
    dialog.append(surface);
    document.body.append(dialog);

    let selected = contexts.login;
    let opener;
    let scrollPositions = [0, 0];
    let asking;
    let responseFrame;
    const available = () => topics.filter(topic => !topic.when || topic.when());
    const contents = topic => typeof topic.steps === 'function' ? topic.steps() : topic.steps;

    function instructions(topic, concise) {
      const block = element('div', 'imc-guia-instructions');
      const list = element('ol');
      const steps = contents(topic);
      (concise ? steps.slice(0, 2) : steps).forEach(step => list.append(element('li', '', step)));
      block.append(list);
      if (!concise && topic.tip) block.append(element('p', 'imc-guia-tip', topic.tip));
      return block;
    }

    function drawGuides() {
      const tokens = words(search.value);
      const list = available();
      const fragment = document.createDocumentFragment();
      const sections = new Map();
      if (tokens.length) {
        const matched = list.filter(topic => {
          const haystack = normalize(`${topic.title} ${topic.keys} ${topic.summary} ${contents(topic).join(' ')}`);
          return tokens.every(token => haystack.includes(token));
        });
        sections.set('Resultados', matched);
        count.textContent = matched.length === 1 ? '1 guia encontrado' : `${matched.length} guias encontrados`;
        if (!matched.length) fragment.append(element('p', 'imc-guia-empty', 'Não encontrei guias para essa pesquisa. Tenta palavras mais curtas, como «áudio» ou «entrar», ou limpa a pesquisa.'));
      } else {
        const recommended = selected[1].map(id => list.find(topic => topic.id === id)).filter(Boolean);
        sections.set('Para este ecrã', recommended);
        list.filter(topic => !recommended.includes(topic)).forEach(topic => {
          if (!sections.has(topic.group)) sections.set(topic.group, []);
          sections.get(topic.group).push(topic);
        });
        count.textContent = `${list.length} guias passo a passo`;
      }

      sections.forEach((items, label) => {
        if (!items.length) return;
        fragment.append(element('h3', 'imc-guia-group', label));
        items.forEach(topic => {
          const details = element('details', 'imc-guia-card');
          details.dataset.topic = topic.id;
          const summary = element('summary', 'imc-guia-summary');
          const words = element('span');
          words.append(element('strong', '', topic.title), element('small', '', topic.summary));
          summary.append(words);
          details.append(summary, instructions(topic, false));
          fragment.append(details);
        });
      });
      results.replaceChildren(fragment);
    }

    function rank(text) {
      const normalized = normalize(text);
      const tokens = words(text);
      let best = null;
      let bestScore = 0;
      available().concat(extendedChat() ? [] : planned).forEach(topic => {
        const keys = normalize(`${topic.title} ${topic.keys}`);
        const title = normalize(topic.title);
        let score = tokens.reduce((total, term) => total + (contains(title, term) ? 3 : contains(keys, term) ? 2 : 0), 0);
        // Reward multi-word matches in the documented aliases, not arbitrary text snippets.
        const literal = normalized.split(' ');
        for (let i = 0; i < literal.length - 1; i++) {
          const pair = literal.slice(i, i + 2);
          if (pair.some(term => tokens.includes(term)) && contains(keys, pair.join(' '))) score += 3;
        }
        if (score && selected[1].includes(topic.id)) score += 0.25;
        if (score > bestScore) {
          bestScore = score;
          best = topic;
        }
      });
      return best;
    }

    function showTopic(id) {
      search.value = '';
      setMode(false);
      drawGuides();
      const detail = [...results.querySelectorAll('details')].find(node => node.dataset.topic === id);
      if (!detail) return;
      detail.open = true;
      detail.querySelector('summary').focus({ preventScroll: true });
      detail.scrollIntoView({ block: 'start' });
    }

    function answer(topic, prompt) {
      const exchange = element('div', 'imc-guia-exchange');
      const reply = element('div', 'imc-guia-bubble');
      // Do not echo or retain free text; show only the matched catalogue topic.
      exchange.append(element('p', 'imc-guia-user', prompt || (topic ? `Pergunta sobre: ${topic.title}` : 'Pergunta livre')));
      if (topic && topic.id) {
        reply.append(element('h3', '', topic.title), element('p', '', topic.summary), instructions(topic, true));
        reply.append(button('Ver o guia completo', 'imc-guia-link', () => showTopic(topic.id)));
      } else if (topic) {
        reply.append(element('h3', '', topic.title), element('p', '', 'Este guia ainda não tem instruções verificadas para essa função. Experimenta perguntar sobre enviar áudios, responder a mensagens ou criar grupos.'));
      } else {
        reply.append(element('p', '', 'Não encontrei uma resposta para isso. Tenta escrever o nome da função, como «criar grupo», «enviar áudio» ou «entrar na conta», ou escolhe uma pergunta rápida.'));
        reply.append(button('Ver os guias', 'imc-guia-link', () => setMode(false)));
      }
      exchange.append(reply);
      if (log.childElementCount >= 6) log.firstElementChild.remove();
      log.append(exchange);
      cancelAnimationFrame(responseFrame);
      responseFrame = requestAnimationFrame(() => {
        if (dialog.open && asking) {
          const delta = exchange.getBoundingClientRect().top - view.getBoundingClientRect().top;
          view.scrollTop += delta;
        }
      });
    }

    function setMode(showAsk) {
      if (asking !== undefined && asking !== showAsk) scrollPositions[Number(asking)] = view.scrollTop;
      asking = showAsk;
      guide.hidden = showAsk;
      ask.hidden = !showAsk;
      form.hidden = !showAsk;
      guidesButton.setAttribute('aria-pressed', String(!showAsk));
      askButton.setAttribute('aria-pressed', String(showAsk));
      view.scrollTop = scrollPositions[Number(showAsk)];
    }

    function launcher(inChat) {
      const control = button(inChat ? '' : 'Ajuda', `imc-guia-launch${inChat ? ' imc-guia-in-chat' : ' imc-guia-fab'}`, () => open(control), inChat ? 'help' : 'assistant');
      control.setAttribute('aria-label', inChat ? 'Ajuda nesta conversa' : 'Ajuda: Guia de membros');
      control.setAttribute('aria-haspopup', 'dialog');
      control.setAttribute('aria-controls', dialog.id);
      return control;
    }

    const mainLauncher = launcher(false);
    document.body.append(mainLauncher); // balão de chat no canto, fora das conversas

    function chatHeader() {
      return app.querySelector('.cv .ch');
    }

    // O balão só aparece fora das conversas e sobe quando há outro botão flutuante no canto.
    function attachToChat() {
      const inside = !!chatHeader(), loggedIn = nav.childElementCount > 0;
      mainLauncher.hidden = inside || !loggedIn;
      const list = typeof V !== 'undefined' && V === 'chat' && C === null, up = app.querySelector('.fab') ? 126 : list ? 70 : 0;
      mainLauncher.style.setProperty('--imc-up', up + 'px');
    }
    new MutationObserver(attachToChat).observe(nav, { childList: true });

    function open(control) {
      if (dialog.open) return;
      const active = nav.querySelector('button.on[onclick]');
      const screen = active && active.getAttribute('onclick').match(/go\('([a-z]+)'\)/);
      selected = chatHeader() ? contexts.conversa
        : app.querySelector('#pw') ? contexts.login
          : app.querySelector('button[onclick^="openGroup("]') ? contexts.grupo
            : (screen && contexts[screen[1]]) || (nav.childElementCount ? contexts.chat : contexts.login);
      opener = control;
      search.value = '';
      question.value = '';
      log.replaceChildren();
      scrollPositions = [0, 0];
      asking = undefined;
      contextLabel.textContent = selected[0];
      quick.replaceChildren(...selected[2].map(([prompt, id]) => {
        const topic = available().find(item => item.id === id);
        return topic && button(prompt, '', () => answer(topic, prompt));
      }).filter(Boolean));
      drawGuides();
      setMode(false);
      dialog.showModal();
      fit();
      close.focus({ preventScroll: true });
    }

    search.addEventListener('input', () => {
      drawGuides();
      view.scrollTop = 0;
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!question.value.trim()) {
        question.value = '';
        question.focus();
        question.reportValidity();
        return;
      }
      const topic = rank(question.value);
      question.value = '';
      answer(topic);
    });
    const fit = () => {
      if (!dialog.open) return;
      const vv = window.visualViewport;
      if (!vv) return;
      dialog.style.setProperty('--imc-guia-height', `${vv.height}px`);
      dialog.style.setProperty('--imc-guia-top', `${vv.offsetTop}px`);
    };

    // Native modality traps focus; keep the app's global Escape handlers out of the dialog.
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      dialog.close();
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      cancelAnimationFrame(responseFrame);
      question.value = search.value = '';
      log.replaceChildren();
      (opener && opener.isConnected ? opener : chatHeader()?.querySelector('.imc-guia-in-chat') || mainLauncher).focus({ preventScroll: true });
      opener = null;
    });

    window.visualViewport?.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('scroll', fit);
    new MutationObserver(attachToChat).observe(app, { childList: true });
    attachToChat();
    window.IMTELCGuide = {
      open() {
        const focused = document.activeElement;
        open(focused instanceof HTMLElement && focused !== document.body ? focused : chatHeader()?.querySelector('.imc-guia-in-chat') || mainLauncher);
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
