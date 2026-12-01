/* Assistente de comandos do IMTELC Connect. Não grava nem envia mensagens. */
(() => {
  'use strict';

  const commands = [
    ['ajuda', 'Ver os comandos disponíveis'],
    ['regras', 'Consultar as regras da comunidade'],
    ['eventos', 'Ver os próximos eventos com data marcada'],
    ['objetivos', 'Entender para que serve o IMTELC Connect']
  ];
  const known = new Set(commands.map(([key]) => key));
  let dialog, heading, kicker, content, revision = 0;

  function el(tag, text, css) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (css) node.className = css;
    return node;
  }

  function button(text, action, css) {
    const node = el('button', text, css);
    node.type = 'button';
    node.addEventListener('click', action);
    return node;
  }

  function close() {
    revision++;
    if (dialog?.open) dialog.close();
    content?.replaceChildren();
  }

  function init() {
    dialog = el('dialog');
    dialog.id = 'imtelc-bots';
    dialog.setAttribute('aria-labelledby', 'imtelc-bots-title');
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      close();
    });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape') event.stopPropagation();
    });
    kicker = el('div', 'Resposta privada', 'ib-kicker');
    heading = el('h2', null, 'ib-title');
    heading.id = 'imtelc-bots-title';
    heading.tabIndex = -1;
    const dismiss = button('×', close, 'ib-close');
    dismiss.setAttribute('aria-label', 'Fechar o assistente');
    const header = el('div', null, 'ib-header');
    const titles = el('div');
    titles.append(kicker, heading);
    header.append(titles, dismiss);
    content = el('div', null, 'ib-content');
    dialog.append(header, content);
    document.body.append(dialog);
  }

  function list(parent, lines) {
    const ul = el('ul', null, 'ib-list');
    for (const text of lines) ul.append(el('li', text));
    parent.append(ul);
  }

  function link(text, action) {
    if (typeof action === 'function') {
      content.append(button(text, () => { close(); action(); }, 'ib-link'));
    }
  }

  function showCommands(options) {
    const ul = el('ul', null, 'ib-commands');
    for (const [key, description] of commands) {
      const li = el('li');
      const shortcut = button(null, () => show(key, '', options));
      shortcut.append(el('code', '/' + key), el('span', description));
      li.append(shortcut);
      ul.append(li);
    }
    content.append(ul);
  }

  async function showEvents(options, id) {
    const result = el('div');
    result.setAttribute('aria-live', 'polite');
    result.setAttribute('aria-atomic', 'true');
    content.append(result);
    result.append(el('p', 'A consultar os eventos…'));
    link('Abrir Eventos', options.openEvents);
    try {
      const events = await options.getEvents();
      if (id !== revision || !dialog.open) return;
      if (!Array.isArray(events)) throw new Error('Lista não disponível');
      const now = Date.now();
      const upcoming = events
        .filter(event => event && typeof event.title === 'string' && event.title.trim() && event.starts_at)
        .map(event => ({title: event.title, time: new Date(event.starts_at).getTime()}))
        .filter(event => event.time >= now)
        .sort((a, b) => a.time - b.time)
        .slice(0, 3);
      if (upcoming.length === 0) {
        result.replaceChildren(el('p', 'Não há próximos eventos com data marcada. Consulta a área de Eventos para veres os restantes avisos.'));
        return;
      }
      const date = new Intl.DateTimeFormat('pt-PT', {dateStyle: 'medium', timeStyle: 'short'});
      const ul = el('ul', null, 'ib-events');
      for (const event of upcoming) {
        const li = el('li');
        const time = el('time', date.format(event.time));
        time.dateTime = new Date(event.time).toISOString();
        li.append(el('strong', event.title), time);
        ul.append(li);
      }
      result.replaceChildren(ul);
    } catch {
      if (id === revision && dialog.open) {
        result.replaceChildren(el('p', 'Não foi possível consultar os eventos agora. Tenta novamente mais tarde.'));
      }
    }
  }

  function show(key, args, options) {
    if (!dialog) init();
    const id = ++revision;
    const recognized = known.has(key);
    kicker.textContent = recognized ? `Resposta privada · /${key}` : 'Resposta privada';
    heading.textContent = !recognized ? 'Comando desconhecido'
      : args ? 'Usa o comando sem texto extra'
      : {ajuda: 'Assistente IMTELC', regras: 'Regras da comunidade', eventos: 'Próximos eventos', objetivos: 'Objetivos do IMTELC Connect'}[key];
    content.replaceChildren();
    if (!dialog.open) dialog.showModal();

    if (!recognized || args) {
      content.append(el('p', 'Nada foi enviado para a conversa. Escolhe um destes comandos:'));
      showCommands(options);
    } else if (key === 'ajuda') {
      content.append(el('p', 'Escreve um comando na caixa de mensagem ou escolhe um abaixo. Só tu vês a resposta: nada é enviado para a conversa.'));
      showCommands(options);
      link('Abrir o guia completo', options.openGuide);
    } else if (key === 'regras') {
      list(content, [
        'Trata todas as pessoas com respeito. Não insultes, pratiques bullying nem assedies.',
        'Não publiques spam, publicidade ou conteúdo impróprio.',
        'Não partilhes dados pessoais de outras pessoas sem autorização.'
      ]);
      link('Ver o guia e os canais de ajuda', options.openGuide);
    } else if (key === 'objetivos') {
      list(content, [
        'Aproximar os membros da comunidade escolar do IMTELC.',
        'Organizar conversas e partilhas nos chats colectivos, grupos e conversas privadas.',
        'Facilitar o acesso a eventos, atividades e comunicados.'
      ]);
      link('Aprender a usar o IMTELC Connect', options.openGuide);
    } else {
      void showEvents(options, id);
    }
    dialog.scrollTop = 0;
    heading.focus();
  }

  // Reconhece comandos apenas no início de uma nova mensagem. URLs, caminhos
  // com barras adicionais e texto comum continuam a seguir o fluxo do chat.
  function handle(text, options = {}) {
    const match = /^\/([\p{L}][\p{L}\p{N}_-]*)(?:\s+([\s\S]+))?$/u.exec(text.trim());
    if (!match) return false;
    show(match[1].toLowerCase(), match[2], options);
    return true;
  }

  window.IMTELCBots = Object.freeze({handle, close});
})();
