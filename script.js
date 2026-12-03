/*
 * script.js - JavaScript para site de página única
 *
 * COMO INTEGRAR NO SEU HTML
 *   1) Salve este arquivo como script.js e, antes de </body>, inclua uma tag de script com src="script.js"
 *   2) Ou cole todo este conteúdo dentro de uma tag de script, antes de </body>
 *
 * Cada recurso só funciona se o elemento correspondente existir no HTML.
 * Se algum estiver faltando, o restante continua funcionando normalmente.
 *
 * ATRIBUTOS RECONHECIDOS (data-*)
 *   data-header              Header: ganha sombra ao rolar a página (classe is-scrolled)
 *   data-menu-toggle         Botão que abre/fecha o menu mobile
 *   data-menu                Menu mobile. Use as classes "hidden md:flex" (Tailwind) para
 *                            ficar oculto no celular e visível no desktop
 *   data-reveal              Elemento que aparece com animação ao entrar na tela
 *   data-back-to-top         Botão "voltar ao topo" (aparece após rolar 400px)
 *   data-accordion           Container de perguntas/respostas (FAQ).
 *                            Use data-accordion="multiple" para permitir abrir vários itens
 *   data-accordion-item      Cada pergunta (contém o botão e a resposta)
 *   data-accordion-trigger   Botão da pergunta
 *   data-accordion-panel     Área da resposta
 *   data-open                Opcional, no item: deixa a pergunta aberta ao carregar
 *   data-contact-form        Formulário com os campos name, email e message
 *   data-error="name"        Elemento para a mensagem de erro de cada campo (name, email, message)
 *   data-form-status         Elemento para a mensagem de sucesso/erro do envio (dentro do form)
 *   data-year                Preenchido automaticamente com o ano atual
 *
 * CLASSES DE ESTADO (crie estilos no seu CSS para personalizar)
 *   is-visible  is-scrolled  is-active  is-open  is-invalid
 *
 * ENVIO DO FORMULÁRIO
 *   Sem o atributo action, o envio é apenas simulado (mostra a mensagem de sucesso).
 *   Com action="https://seu-endpoint", os dados são enviados por POST via fetch.
 */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Estilos das animações (injetados automaticamente) ---------- */
  function injectStyles() {
    const style = document.createElement('style');
    style.textContent = `
      [data-reveal] { opacity: 0; transform: translateY(24px); transition: opacity 0.6s ease, transform 0.6s ease; }
      [data-reveal].is-visible { opacity: 1; transform: none; }
      [data-back-to-top] { opacity: 0; pointer-events: none; transition: opacity 0.3s ease; }
      [data-back-to-top].is-visible { opacity: 1; pointer-events: auto; }
      [data-header].is-scrolled { box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08); }
      @media (prefers-reduced-motion: reduce) {
        [data-reveal], [data-back-to-top] { transition: none; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ---------- Header com sombra ao rolar ---------- */
  function initHeader() {
    const header = document.querySelector('[data-header]');
    if (!header) return;

    const update = () => header.classList.toggle('is-scrolled', window.scrollY > 10);
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ---------- Menu mobile ---------- */
  function initMenu() {
    const toggle = document.querySelector('[data-menu-toggle]');
    const menu = document.querySelector('[data-menu]');
    if (!toggle || !menu) return;

    const isOpen = () => !menu.classList.contains('hidden');
    const setOpen = (shouldOpen) => {
      menu.classList.toggle('hidden', !shouldOpen);
      toggle.setAttribute('aria-expanded', String(shouldOpen));
    };

    toggle.setAttribute('aria-expanded', String(isOpen()));
    toggle.addEventListener('click', () => setOpen(!isOpen()));

    // Fecha o menu ao clicar em um link ou pressionar ESC
    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        if (isOpen()) setOpen(false);
      });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isOpen()) setOpen(false);
    });
  }

  /* ---------- Rolagem suave para links âncora (href="#secao") ---------- */
  function getHeaderOffset() {
    const header = document.querySelector('[data-header]');
    if (!header) return 0;
    const position = getComputedStyle(header).position;
    return position === 'fixed' || position === 'sticky' ? header.offsetHeight : 0;
  }

  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener('click', (event) => {
        const id = link.getAttribute('href').slice(1);
        const target = id ? document.getElementById(id) : null;
        if (!target) return;

        event.preventDefault();
        const targetTop = target.getBoundingClientRect().top + window.scrollY - getHeaderOffset();
        window.scrollTo({ top: targetTop, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    });
  }

  /* ---------- Destaca no menu a seção visível na tela ---------- */
  function initActiveLinks() {
    const links = [...document.querySelectorAll('a[href^="#"]')].filter(
      (link) => link.getAttribute('href').length > 1
    );
    const sections = links
      .map((link) => document.getElementById(link.getAttribute('href').slice(1)))
      .filter(Boolean);
    if (!sections.length || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((link) => {
            const isActive = link.getAttribute('href') === '#' + entry.target.id;
            link.classList.toggle('is-active', isActive);
            if (isActive) {
              link.setAttribute('aria-current', 'true');
            } else {
              link.removeAttribute('aria-current');
            }
          });
        });
      },
      { rootMargin: '-40% 0px -55% 0px' }
    );

    sections.forEach((section) => observer.observe(section));
  }

  /* ---------- Animação ao rolar a página (data-reveal) ---------- */
  function initReveal() {
    const items = document.querySelectorAll('[data-reveal]');
    if (!items.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.15 }
    );

    items.forEach((el) => observer.observe(el));
  }

  /* ---------- Botão voltar ao topo ---------- */
  function initBackToTop() {
    const button = document.querySelector('[data-back-to-top]');
    if (!button) return;

    const update = () => button.classList.toggle('is-visible', window.scrollY > 400);
    window.addEventListener('scroll', update, { passive: true });
    button.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
    update();
  }

  /* ---------- Acordeão (FAQ) ---------- */
  function initAccordion() {
    document.querySelectorAll('[data-accordion]').forEach((accordion) => {
      const allowMultiple = accordion.dataset.accordion === 'multiple';
      const items = [...accordion.querySelectorAll('[data-accordion-item]')];

      const setItem = (item, isOpen) => {
        const trigger = item.querySelector('[data-accordion-trigger]');
        const panel = item.querySelector('[data-accordion-panel]');
        if (!trigger || !panel) return;

        panel.hidden = !isOpen;
        trigger.setAttribute('aria-expanded', String(isOpen));
        item.classList.toggle('is-open', isOpen);
      };

      items.forEach((item) => {
        setItem(item, item.hasAttribute('data-open'));

        const trigger = item.querySelector('[data-accordion-trigger]');
        const panel = item.querySelector('[data-accordion-panel]');
        if (!trigger || !panel) return;

        trigger.addEventListener('click', () => {
          const willOpen = panel.hidden;
          if (!allowMultiple) {
            items.forEach((other) => {
              if (other !== item) setItem(other, false);
            });
          }
          setItem(item, willOpen);
        });
      });
    });
  }

  /* ---------- Formulário de contato (validação e envio) ---------- */
  function initContactForm() {
    const form = document.querySelector('[data-contact-form]');
    if (!form) return;

    const statusEl = form.querySelector('[data-form-status]');
    const submitButton = form.querySelector('[type="submit"]');
    form.noValidate = true; // usamos nossa própria validação

    const rules = {
      name: (value) => (value.trim().length >= 2 ? '' : 'Digite seu nome (mínimo de 2 caracteres).'),
      email: (value) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? '' : 'Digite um e-mail válido.'),
      message: (value) => (value.trim().length >= 10 ? '' : 'A mensagem deve ter pelo menos 10 caracteres.'),
    };

    const showError = (fieldName, message) => {
      const field = form.elements.namedItem(fieldName);
      const errorEl = form.querySelector(`[data-error="${fieldName}"]`);

      if (field) {
        field.classList.toggle('is-invalid', Boolean(message));
        field.setAttribute('aria-invalid', String(Boolean(message)));
      }
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.hidden = !message;
      }
    };

    const validateField = (fieldName) => {
      const field = form.elements.namedItem(fieldName);
      if (!field || !rules[fieldName]) return true;

      const message = rules[fieldName](field.value);
      showError(fieldName, message);
      return !message;
    };

    const validateAll = () =>
      Object.keys(rules).map((fieldName) => validateField(fieldName)).every(Boolean);

    const setStatus = (message, isError) => {
      if (!statusEl) return;
      statusEl.textContent = message;
      statusEl.dataset.state = isError ? 'error' : 'success';
      statusEl.hidden = false;
    };

    // Estado inicial: sem erros visíveis e sem mensagem de status
    Object.keys(rules).forEach((fieldName) => showError(fieldName, ''));
    if (statusEl) statusEl.hidden = true;

    // Se um campo com erro for digitado novamente, revalida e remove o erro quando estiver certo
    form.addEventListener('input', (event) => {
      const fieldName = event.target.name;
      const errorEl = form.querySelector(`[data-error="${fieldName}"]`);
      if (errorEl && !errorEl.hidden) validateField(fieldName);
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!validateAll()) {
        setStatus('Corrija os campos destacados.', true);
        const firstInvalid = form.querySelector('.is-invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (submitButton) submitButton.disabled = true;
      try {
        const endpoint = form.getAttribute('action');
        if (endpoint) {
          const response = await fetch(endpoint, {
            method: 'POST',
            body: new FormData(form),
            headers: { Accept: 'application/json' },
          });
          if (!response.ok) throw new Error(`Erro ${response.status}`);
        } else {
          // Sem action: apenas simula o envio
          await new Promise((resolve) => setTimeout(resolve, 800));
        }

        form.reset();
        Object.keys(rules).forEach((fieldName) => showError(fieldName, ''));
        setStatus('Mensagem enviada com sucesso! Obrigado pelo contato.', false);
      } catch (error) {
        setStatus('Não foi possível enviar agora. Tente novamente.', true);
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  /* ---------- Ano atual no rodapé (data-year) ---------- */
  function initYear() {
    document.querySelectorAll('[data-year]').forEach((el) => {
      el.textContent = new Date().getFullYear();
    });
  }

  /* ---------- Jogo da Velha (jogo.html) ---------- */
  /*
   * Só roda na página que tiver um elemento com data-jogo.
   *   data-jogo             Área do jogo
   *   data-celula="0..8"    As 9 casas do tabuleiro (botões)
   *   data-jogo-status      Mensagem de quem é a vez / quem venceu
   *   data-jogo-modo        Select: "computador" ou "dois" (2 jogadores)
   *   data-jogo-reiniciar   Botão de nova partida
   *   data-placar="X|O|empate"  Placar
   */
  function initJogo() {
    const jogo = document.querySelector('[data-jogo]');
    if (!jogo) return;

    const celulas = [...jogo.querySelectorAll('[data-celula]')];
    const statusEl = jogo.querySelector('[data-jogo-status]');
    const modoEl = jogo.querySelector('[data-jogo-modo]');
    const botaoReiniciar = jogo.querySelector('[data-jogo-reiniciar]');
    if (celulas.length !== 9) return;

    // Todas as combinações que vencem o jogo (linhas, colunas e diagonais)
    const LINHAS = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6],
    ];

    const placar = { X: 0, O: 0, empate: 0 };
    let tabuleiro = [];
    let vez = 'X';
    let fim = false;
    let pensando = false; // true enquanto o computador escolhe a jogada
    let timer = null;

    const contraComputador = () => !modoEl || modoEl.value === 'computador';

    const setStatus = (mensagem) => {
      if (statusEl) statusEl.textContent = mensagem;
    };

    const verificarVencedor = (t) => {
      for (const linha of LINHAS) {
        const [a, b, c] = linha;
        if (t[a] && t[a] === t[b] && t[a] === t[c]) return { jogador: t[a], linha };
      }
      return null;
    };

    const atualizarPlacar = () => {
      Object.keys(placar).forEach((chave) => {
        const el = jogo.querySelector(`[data-placar="${chave}"]`);
        if (el) el.textContent = placar[chave];
      });
    };

    const desenhar = () => {
      celulas.forEach((celula, i) => {
        const valor = tabuleiro[i];
        celula.textContent = valor;
        celula.disabled = fim || pensando || valor !== '';
        celula.classList.toggle('is-x', valor === 'X');
        celula.classList.toggle('is-o', valor === 'O');
        celula.setAttribute('aria-label', `Casa ${i + 1}: ${valor || 'vazia'}`);
      });
    };

    const mensagemDaVez = () => {
      if (contraComputador()) return vez === 'X' ? 'Sua vez (X)' : 'Computador pensando...';
      return `Vez do jogador ${vez}`;
    };

    // Jogada do computador: ganha se puder, senão bloqueia, senão centro, cantos ou qualquer casa livre
    const jogadaComputador = () => {
      const livres = tabuleiro.map((valor, i) => (valor ? -1 : i)).filter((i) => i !== -1);

      for (const jogador of ['O', 'X']) {
        for (const i of livres) {
          const teste = [...tabuleiro];
          teste[i] = jogador;
          if (verificarVencedor(teste)) return i;
        }
      }
      if (livres.includes(4)) return 4;

      const cantos = [0, 2, 6, 8].filter((i) => livres.includes(i));
      const opcoes = cantos.length ? cantos : livres;
      return opcoes[Math.floor(Math.random() * opcoes.length)];
    };

    const jogar = (i) => {
      if (fim || tabuleiro[i]) return;
      tabuleiro[i] = vez;

      const vencedor = verificarVencedor(tabuleiro);
      if (vencedor) {
        fim = true;
        placar[vencedor.jogador] += 1;
        vencedor.linha.forEach((indice) => celulas[indice].classList.add('is-vencedora'));
        if (contraComputador()) {
          setStatus(vencedor.jogador === 'X' ? 'Você venceu!' : 'O computador venceu!');
        } else {
          setStatus(`Jogador ${vencedor.jogador} venceu!`);
        }
      } else if (tabuleiro.every(Boolean)) {
        fim = true;
        placar.empate += 1;
        setStatus('Deu velha! Empate.');
      } else {
        vez = vez === 'X' ? 'O' : 'X';
        setStatus(mensagemDaVez());
      }

      atualizarPlacar();

      if (!fim && contraComputador() && vez === 'O') {
        pensando = true;
        desenhar();
        timer = setTimeout(() => {
          pensando = false;
          jogar(jogadaComputador());
        }, 500);
        return;
      }
      desenhar();
    };

    const novaPartida = () => {
      clearTimeout(timer);
      tabuleiro = Array(9).fill('');
      vez = 'X';
      fim = false;
      pensando = false;
      celulas.forEach((celula) => celula.classList.remove('is-vencedora'));
      setStatus(mensagemDaVez());
      desenhar();
    };

    celulas.forEach((celula) => {
      celula.addEventListener('click', () => {
        if (pensando) return;
        jogar(Number(celula.dataset.celula));
      });
    });

    if (botaoReiniciar) botaoReiniciar.addEventListener('click', novaPartida);

    // Trocar o modo zera o placar e começa outra partida
    if (modoEl) {
      modoEl.addEventListener('change', () => {
        placar.X = 0;
        placar.O = 0;
        placar.empate = 0;
        atualizarPlacar();
        novaPartida();
      });
    }

    atualizarPlacar();
    novaPartida();
  }

  /* ---------- Inicialização ---------- */
  function init() {
    injectStyles();
    initHeader();
    initMenu();
    initSmoothScroll();
    initActiveLinks();
    initReveal();
    initBackToTop();
    initAccordion();
    initContactForm();
    initYear();
    initJogo();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
