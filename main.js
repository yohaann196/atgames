{
  // The library. Add a game by adding an entry here.
  // status: 'playable' or 'soon'
  const games = [
    {
      title: 'GAMB1T',
      status: 'playable',
      badge: 'v1-beta',
      genre: '3D chess action-adventure',
      blurb: 'Explore an open world of seven realms, where every fight is a real game of chess.',
      cover: 'assets/img/gamb1t.jpg',
      tags: ['Browser', 'Free', 'Open source'],
      play: 'https://yohaann196.github.io/gamb1t/',
      source: 'https://github.com/yohaann196/gamb1t',
    },
    { status: 'soon' },
    { status: 'soon' },
  ];

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const card = (g) => {
    if (g.status === 'soon') {
      return `<li class="card soon" data-status="soon">
        <div class="cover"><span class="q" aria-hidden="true">@</span></div>
        <div class="body">
          <p class="meta">Coming soon</p>
          <h3>Something new</h3>
          <p class="blurb">More games are on the way.</p>
        </div>
      </li>`;
    }
    return `<li class="card" data-status="${esc(g.status)}">
      <a class="cover" href="${esc(g.play)}" target="_blank" rel="noopener" aria-label="Play ${esc(g.title)}">
        <img src="${esc(g.cover)}" alt="" loading="lazy" width="1280" height="720" />
        <span class="badge">${esc(g.badge)}</span>
        <span class="playhint" aria-hidden="true">Play ▶</span>
      </a>
      <div class="body">
        <p class="meta">${esc(g.genre)}</p>
        <h3>${esc(g.title)}</h3>
        <p class="blurb">${esc(g.blurb)}</p>
        <ul class="tags">${g.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <div class="actions">
          <a class="btn" href="${esc(g.play)}" target="_blank" rel="noopener">Play ↗</a>
          <a class="btn ghost" href="${esc(g.source)}" target="_blank" rel="noopener">Source</a>
        </div>
      </div>
    </li>`;
  };

  const grid = document.getElementById('grid');
  grid.innerHTML = games.map(card).join('');
  document.getElementById('count').textContent = games.filter((g) => g.status !== 'soon').length;

  // Filters
  const chips = [...document.querySelectorAll('.chip')];
  chips.forEach((chip) =>
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.classList.toggle('on', c === chip));
      const f = chip.dataset.filter;
      grid.querySelectorAll('.card').forEach((el) => {
        el.hidden = f !== 'all' && el.dataset.status !== f;
      });
    })
  );
}
