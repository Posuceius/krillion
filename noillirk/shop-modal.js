import { AVATAR_CATALOG, RARITY_ORDER, buyAvatar, equipAvatar, drawSpriteToCanvas } from './shop.js';

export function createShopModal({ modal, body, balanceEl, closeBtn, onStateChange, audio }) {
  let state = null;
  let animTimer = null;
  let animFrame = 0;
  let previewCanvases = [];

  function startPreviewLoop() {
    stopPreviewLoop();
    animTimer = window.setInterval(() => {
      animFrame++;
      for (const { canvas, id } of previewCanvases) {
        drawSpriteToCanvas(canvas, id, animFrame);
      }
    }, 260);
  }

  function stopPreviewLoop() {
    if (animTimer !== null) {
      window.clearInterval(animTimer);
      animTimer = null;
    }
  }

  function render() {
    if (!state) return;
    balanceEl.textContent = `${state.feathers.toLocaleString('en-US')} feathers`;
    previewCanvases = [];
    const frag = document.createDocumentFragment();

    for (const rarity of RARITY_ORDER) {
      const items = AVATAR_CATALOG.filter(a => a.rarity === rarity);
      if (!items.length) continue;
      const section = document.createElement('section');
      section.className = 'shop-section';

      const heading = document.createElement('h3');
      heading.className = 'shop-rarity';
      const samplePrice = items[0].price;
      heading.textContent = samplePrice === 0
        ? rarity
        : samplePrice === null
          ? `${rarity} · Multiplayer unlock`
          : `${rarity} · ${samplePrice.toLocaleString('en-US')} feathers`;
      section.append(heading);

      const grid = document.createElement('div');
      grid.className = 'shop-grid';

      for (const item of items) {
        const owned = state.owned.includes(item.id);
        const equipped = state.equipped === item.id;
        const canAfford = item.price !== null && state.feathers >= item.price;

        const card = document.createElement('div');
        card.className = `shop-card${equipped ? ' is-equipped' : ''}${item.price === null ? ' is-locked' : ''}`;

        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        canvas.className = 'shop-sprite';
        drawSpriteToCanvas(canvas, item.id, animFrame);
        previewCanvases.push({ canvas, id: item.id });

        const name = document.createElement('div');
        name.className = 'shop-name';
        name.textContent = item.name;

        const action = document.createElement('button');
        action.type = 'button';
        action.className = 'shop-btn';
        if (item.price === null) {
          action.textContent = 'Locked';
          action.disabled = true;
          action.title = item.lockedNote;
        } else if (equipped) {
          action.textContent = 'Equipped';
          action.disabled = true;
        } else if (owned) {
          action.textContent = 'Equip';
          action.addEventListener('click', () => {
            state = equipAvatar(state, item.id);
            onStateChange(state);
            render();
          });
        } else {
          action.textContent = `${item.price.toLocaleString('en-US')} 🪶`;
          action.disabled = !canAfford;
          action.addEventListener('click', () => {
            const res = buyAvatar(state, item.id);
            if (res.ok) {
              state = res.state;
              audio?.buy();
              onStateChange(state);
              render();
            }
          });
        }

        card.append(canvas, name, action);
        if (item.lockedNote) {
          const note = document.createElement('p');
          note.className = 'shop-note';
          note.textContent = item.lockedNote;
          card.append(note);
        }
        grid.append(card);
      }
      section.append(grid);
      frag.append(section);
    }

    body.replaceChildren(frag);
  }

  function close() {
    modal.hidden = true;
    stopPreviewLoop();
  }

  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', e => {
    if (e.target === modal) close();
  });
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) close();
  });

  return {
    open(currentState) {
      state = currentState;
      modal.hidden = false;
      render();
      startPreviewLoop();
      closeBtn.focus();
    },
    close,
  };
}
