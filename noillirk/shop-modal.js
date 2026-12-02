import {
  AVATAR_CATALOG,
  RARITY_COLORS,
  avatarById,
  buyAvatar,
  drawSpriteToCanvas,
  equipAvatar,
} from './shop.js';
import { FEATHER_SVG } from './pixel-icons.js';

function shortPrice(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

export function createShopModal({
  view,
  body,
  balanceEl,
  closeBtn,
  stageEl,
  twirlBtn,
  tabAllBtn,
  tabOwnedBtn,
  scrollLeftBtn,
  scrollRightBtn,
  infoCardEl,
  rarityEl,
  nameEl,
  blurbEl,
  actionBtn,
  noteEl,
  onStateChange,
  onOpenChange,
  onPreviewChange,
  onTwirl,
  audio,
}) {
  let state = null;
  let filter = 'all';
  let selectedId = 'krill';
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

  function renderInfoCard() {
    if (!state) return;
    const item = avatarById(selectedId);
    const owned = state.owned.includes(item.id);
    const equipped = state.equipped === item.id;
    const canAfford = item.price !== null && state.feathers >= item.price;
    const rarityColor = RARITY_COLORS[item.rarity] ?? '#5b87f5';

    infoCardEl.style.setProperty('--nk-rarity', rarityColor);
    rarityEl.textContent = item.rarity === 'Starter' ? 'GROUNDED' : item.rarity.toUpperCase();
    nameEl.textContent = item.name;
    blurbEl.textContent = item.blurb ?? '';

    actionBtn.removeAttribute('data-tone');
    actionBtn.disabled = false;

    if (item.price === null) {
      actionBtn.textContent = 'LOCKED';
      actionBtn.disabled = true;
      noteEl.textContent = item.lockedNote ?? 'Locked avatar.';
    } else if (equipped) {
      actionBtn.textContent = 'WEARING';
      actionBtn.disabled = true;
      noteEl.textContent = 'This is the climber currently active on your ascents.';
    } else if (owned) {
      actionBtn.textContent = 'EQUIP';
      actionBtn.dataset.tone = 'cyan';
      noteEl.textContent = 'Unlocked and ready to fly.';
    } else {
      actionBtn.textContent = `BUY · ${item.price.toLocaleString('en-US')} FEATHERS`;
      actionBtn.dataset.tone = 'pink';
      actionBtn.disabled = !canAfford;
      noteEl.textContent = canAfford
        ? 'Click to unlock and equip immediately.'
        : `Need ${(item.price - state.feathers).toLocaleString('en-US')} more feathers.`;
    }
  }

  function renderStrip() {
    if (!state) return;
    balanceEl.textContent = state.feathers.toLocaleString('en-US');
    tabAllBtn.textContent = `ALL ${AVATAR_CATALOG.length}`;
    tabOwnedBtn.textContent = `OWNED ${state.owned.length}`;

    tabAllBtn.dataset.tone = filter === 'all' ? 'cyan' : '';
    tabOwnedBtn.dataset.tone = filter === 'owned' ? 'cyan' : '';
    tabAllBtn.setAttribute('aria-selected', String(filter === 'all'));
    tabOwnedBtn.setAttribute('aria-selected', String(filter === 'owned'));

    const items = filter === 'owned'
      ? AVATAR_CATALOG.filter(a => state.owned.includes(a.id))
      : AVATAR_CATALOG;

    if (!items.some(a => a.id === selectedId) && items.length) {
      selectedId = items[0].id;
    }

    previewCanvases = [];
    const frag = document.createDocumentFragment();

    for (const item of items) {
      const owned = state.owned.includes(item.id);
      const equipped = state.equipped === item.id;
      const selected = selectedId === item.id;
      const rarityColor = RARITY_COLORS[item.rarity] ?? '#5b87f5';

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `nk-shop-tile${selected ? ' is-selected' : ''}${item.price === null ? ' is-locked' : ''}`;
      tile.style.setProperty('--tile-rarity', rarityColor);

      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      canvas.className = 'nk-shop-sprite';
      drawSpriteToCanvas(canvas, item.id, animFrame);
      previewCanvases.push({ canvas, id: item.id });

      const name = document.createElement('span');
      name.className = 'nk-shop-tile-name';
      name.textContent = item.name;

      const sub = document.createElement('span');
      sub.className = 'nk-shop-tile-sub';
      if (equipped) {
        sub.textContent = 'WEARING';
        sub.classList.add('is-wearing');
      } else if (owned) {
        sub.textContent = 'OWNED';
        sub.classList.add('is-owned');
      } else if (item.price === null) {
        sub.textContent = 'LOCKED';
        sub.classList.add('is-locked');
      } else {
        sub.innerHTML = `${FEATHER_SVG} ${shortPrice(item.price)}`;
      }

      tile.addEventListener('click', () => {
        selectedId = item.id;
        onPreviewChange?.(selectedId);
        render();
      });

      tile.append(canvas, name, sub);
      frag.append(tile);
    }

    body.replaceChildren(frag);
    renderInfoCard();
    onPreviewChange?.(selectedId);
  }

  function render() {
    renderStrip();
  }

  function close() {
    view.hidden = true;
    stopPreviewLoop();
    onPreviewChange?.(null);
    onOpenChange?.(false);
  }

  actionBtn.addEventListener('click', () => {
    if (!state) return;
    const item = avatarById(selectedId);
    if (state.owned.includes(item.id)) {
      if (state.equipped !== item.id) {
        state = equipAvatar(state, item.id);
        onStateChange(state);
        render();
      }
      return;
    }
    const res = buyAvatar(state, item.id);
    if (res.ok) {
      state = res.state;
      audio?.buy();
      onStateChange(state);
      render();
    }
  });

  function triggerPreviewTwirl() {
    twirlBtn.textContent = 'TWIRL!';
    onTwirl?.();
    window.setTimeout(() => { twirlBtn.textContent = 'IDLE'; }, 700);
  }

  stageEl.addEventListener('click', triggerPreviewTwirl);
  twirlBtn.addEventListener('click', e => {
    e.stopPropagation();
    triggerPreviewTwirl();
  });

  tabAllBtn.addEventListener('click', () => { filter = 'all'; render(); });
  tabOwnedBtn.addEventListener('click', () => { filter = 'owned'; render(); });
  scrollLeftBtn.addEventListener('click', () => body.scrollBy({ left: -320, behavior: 'smooth' }));
  scrollRightBtn.addEventListener('click', () => body.scrollBy({ left: 320, behavior: 'smooth' }));

  closeBtn.addEventListener('click', close);
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !view.hidden) close();
  });

  return {
    open(currentState) {
      state = currentState;
      selectedId = state.equipped;
      filter = 'all';
      view.hidden = false;
      onOpenChange?.(true);
      render();
      startPreviewLoop();
      closeBtn.focus();
    },
    close,
  };
}
