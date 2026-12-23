(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const views = {home:$('#view-home'), writing:$('#view-writing'), reader:$('#view-reader')};
  const defaults = {theme:'dark',accent:'gold',fontscale:'m',motion:'full',cursor:'on',rwidth:'comfortable',rfont:'sans'};
  const githubUser = 'xM3hD1';
  const esc = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let prefs = {...defaults};
  try { prefs = {...prefs, ...JSON.parse(localStorage.getItem('xm3hd1.prefs.v1') || '{}')}; } catch (_) {}
  function setPref(key, value) {
    prefs[key] = value;
    document.documentElement.setAttribute('data-' + key, value);
    $$(`[data-pref="${key}"]`).forEach(button => button.classList.toggle('on', button.dataset.val === value));
    if (key === 'cursor' || key === 'motion') syncCursor();
    try { localStorage.setItem('xm3hd1.prefs.v1', JSON.stringify(prefs)); } catch (_) {}
  }
  const cursorDot = $('.cursor'), cursorRing = $('.cursor-ring');
  const cursorAvailable = () => prefs.cursor === 'on' && prefs.motion !== 'reduced' && window.matchMedia('(pointer:fine)').matches;
  let pointerX = 0, pointerY = 0;
  let cursorX = 0, cursorY = 0;
  let ringX = 0, ringY = 0;
  let pointerSeen = false;
  function syncCursor() {
    cursorDot.classList.remove('visible');
    cursorRing.classList.remove('visible', 'big');
  }
  document.addEventListener('pointermove', event => {
    if (!cursorAvailable()) return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!pointerSeen) {
      cursorX = ringX = pointerX;
      cursorY = ringY = pointerY;
      pointerSeen = true;
    }
    cursorDot.classList.add('visible');
    cursorRing.classList.add('visible');
  });
  document.addEventListener('pointerover', event => {
    if (cursorAvailable() && event.target.closest?.('a,button,input,textarea,[tabindex]')) cursorRing.classList.add('big');
  });
  document.addEventListener('pointerout', event => {
    if (!cursorAvailable()) return;
    const interactive = event.target.closest?.('a,button,input,textarea,[tabindex]');
    if (interactive && !interactive.contains(event.relatedTarget)) cursorRing.classList.remove('big');
  });
  document.documentElement.addEventListener('pointerleave', syncCursor);
  function animateCursor() {
    if (cursorAvailable() && pointerSeen) {
      cursorX += (pointerX - cursorX) * .5;
      cursorY += (pointerY - cursorY) * .5;
      ringX += (pointerX - ringX) * .1;
      ringY += (pointerY - ringY) * .1;
      cursorDot.style.left = `${cursorX}px`;
      cursorDot.style.top = `${cursorY}px`;
      cursorRing.style.left = `${ringX}px`;
      cursorRing.style.top = `${ringY}px`;
    }
    requestAnimationFrame(animateCursor);
  }
  animateCursor();
  Object.entries(prefs).forEach(([key,value]) => setPref(key,value));
  let currentView = 'home';
  function setActiveNavigation(section) {
    $$('.nlink').forEach(link => {
      const active = link.dataset.nav === section || link.dataset.home === `#${section}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', link.dataset.nav ? 'page' : 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function showView(name, scrollToTop = true) {
    Object.entries(views).forEach(([key,view]) => { view.hidden = key !== name; });
    $('#navLinks').classList.remove('open'); $('#btnBurger').classList.remove('open');
    currentView = name;
    setActiveNavigation(name === 'reader' ? 'writing' : name);
    if (scrollToTop) {
      window.scrollTo({top:0, behavior:prefs.motion === 'reduced' ? 'auto' : 'smooth'});
    }
  }
  $$('[data-nav]').forEach(link => link.addEventListener('click', event => {
    const name = link.dataset.nav;
    if (name === 'home' || name === 'writing') { event.preventDefault(); showView(name); }
  }));
  $$('[data-home]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault(); showView('home', false);
    requestAnimationFrame(() => $(link.dataset.home)?.scrollIntoView({behavior:prefs.motion === 'reduced' ? 'auto' : 'smooth'}));
  }));
  function updateActiveSection() {
    if (currentView !== 'home') return;
    const marker = window.scrollY + $('.nav').offsetHeight + window.innerHeight * .25;
    let activeSection = 'home';
    $$('#view-home > section[id]').forEach(section => {
      if (section.getBoundingClientRect().top + window.scrollY <= marker) activeSection = section.id;
    });
    setActiveNavigation(activeSection);
  }
  window.addEventListener('scroll', updateActiveSection, {passive:true});
  window.addEventListener('resize', updateActiveSection);
  setActiveNavigation('home');
  $('#btnBack').addEventListener('click', () => showView('writing'));
  $('#btnBurger').addEventListener('click', () => { $('#navLinks').classList.toggle('open'); $('#btnBurger').classList.toggle('open'); });

  async function loadGithubData() {
    const status = $('#githubStatus');
    const projectGrid = $('#projectGrid');
    try {
      const headers = {Accept:'application/vnd.github+json'};
      const [profileResponse, repositoriesResponse] = await Promise.all([
        fetch(`https://api.github.com/users/${githubUser}`, {headers, cache:'no-store'}),
        fetch(`https://api.github.com/users/${githubUser}/repos?sort=updated&per_page=100`, {headers, cache:'no-store'})
      ]);
      if (!profileResponse.ok) throw new Error(`GitHub profile request failed (${profileResponse.status}).`);
      if (!repositoriesResponse.ok) throw new Error(`GitHub repositories request failed (${repositoriesResponse.status}).`);
      const [profile, repositories] = await Promise.all([profileResponse.json(), repositoriesResponse.json()]);
      if (!Array.isArray(repositories)) throw new Error('GitHub returned an invalid repository list.');

      const projects = repositories.filter(repo => !repo.fork && !repo.archived).slice(0, 6);
      const formatCount = value => Number.isFinite(Number(value)) ? Number(value).toLocaleString() : '—';
      $('[data-stat="repos"]').textContent = formatCount(profile.public_repos);
      $('[data-stat="stars"]').textContent = repositories.reduce((total, repo) => total + (Number(repo.stargazers_count) || 0), 0).toLocaleString();
      $('[data-stat="followers"]').textContent = formatCount(profile.followers);
      projectGrid.innerHTML = projects.map(repo => {
        const updated = new Date(repo.updated_at).toLocaleDateString(undefined, {year:'numeric', month:'short', day:'numeric'});
        const tags = [repo.language, `${Number(repo.stargazers_count) || 0} stars`, `updated ${updated}`].filter(Boolean);
        const description = repo.description || 'No description has been added to this repository yet.';
        return `<article class="wcard rv">
          <div class="wcard-media"><span class="wbadge">public repository</span><span class="repo-mark" aria-hidden="true">${esc(repo.name.slice(0, 2).toUpperCase())}</span></div>
          <div class="wcard-body">
            <h3>${esc(repo.name)}</h3>
            <p>${esc(description)}</p>
            <div class="wtags">${tags.map(tag => `<span>${esc(tag)}</span>`).join('')}</div>
            <a class="wlink" href="https://github.com/${githubUser}/${encodeURIComponent(repo.name)}" target="_blank" rel="noopener noreferrer">view repository →</a>
          </div>
        </article>`;
      }).join('');
      if (!projects.length) {
        projectGrid.innerHTML = '<p class="github-status">No non-fork public repositories were returned. Visit the GitHub profile to see all public work.</p>';
      }
      status.textContent = 'Profile metrics and project details are loaded from GitHub’s public API.';
    } catch (error) {
      console.error('Unable to load public GitHub portfolio data.', error);
      status.textContent = 'Live GitHub data is unavailable right now. The numbers are left blank rather than estimated.';
      projectGrid.innerHTML = `<p class="github-status">Could not load repositories. <a class="wlink" href="https://github.com/${githubUser}" target="_blank" rel="noopener noreferrer">Browse the GitHub profile →</a></p>`;
    }
  }
  $('#ghChart').addEventListener('error', event => {
    event.currentTarget.hidden = true;
    $('#ghChartStatus').hidden = false;
  }, {once:true});
  loadGithubData();

  const drawer = $('#drawer'), scrim = $('#scrim');
  const closeDrawer = () => { drawer.classList.remove('open'); scrim.classList.remove('on'); };
  $('#btnSettings').addEventListener('click', () => { drawer.classList.add('open'); scrim.classList.add('on'); });
  $('#btnCloseDrawer').addEventListener('click', closeDrawer); scrim.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeDrawer(); });
  $$('[data-pref]').forEach(button => button.addEventListener('click', () => setPref(button.dataset.pref, button.dataset.val)));
  $('#resetPrefs').addEventListener('click', () => Object.entries(defaults).forEach(([key,value]) => setPref(key,value)));

  let posts = [];
  let postSource = 'embedded samples';
  const postBodies = new Map();
  try { posts = JSON.parse($('#embeddedMeta').textContent); } catch (_) {}
  const embeddedPosts = posts;
  const grid = $('#postGrid'), typeTabs = $('#typeTabs'), tagChips = $('#tagChips');
  let activeType = 'all', activeTag = '';
  function renderPosts() {
    const query = $('#searchInput').value.trim().toLowerCase();
    const filtered = posts.filter(post => (activeType === 'all' || post.type === activeType) && (!activeTag || (post.tags || []).includes(activeTag)) && (!query || `${post.title} ${post.summary} ${(post.tags || []).join(' ')}`.toLowerCase().includes(query)));
    grid.innerHTML = filtered.map(post => `<article class="pcard" tabindex="0" data-post="${esc(post.slug)}"><div class="pcard-media"><span class="ptype">${esc(post.type || 'blog')}</span><span class="mono-label">${esc(post.art || 'writing')}</span></div><div class="pcard-body"><div class="pmeta mono-label">${esc(post.date)} · ${esc(post.category)}</div><h3>${esc(post.title)}</h3><p>${esc(post.summary)}</p><div class="ptags">${(post.tags || []).map(tag => `<span>${esc(tag)}</span>`).join('')}</div></div></article>`).join('');
    $('#emptyMsg').hidden = filtered.length !== 0;
    $$('[data-post]', grid).forEach(card => {
      const open = () => openPost(posts.find(post => post.slug === card.dataset.post));
      card.addEventListener('click', open);
      card.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); } });
    });
  }
  function renderFilters() {
    const types = ['all', ...new Set(posts.map(post => post.type || 'blog'))];
    typeTabs.innerHTML = types.map(type => `<button class="tab${activeType === type ? ' on' : ''}" role="tab" aria-selected="${activeType === type}" data-type="${esc(type)}">${esc(type)}</button>`).join('');
    $$('[data-type]', typeTabs).forEach(button => button.addEventListener('click', () => { activeType = button.dataset.type; renderFilters(); renderPosts(); }));
    const tags = [...new Set(posts.flatMap(post => post.tags || []))].sort();
    tagChips.innerHTML = tags.map(tag => `<button class="chip${activeTag === tag ? ' on' : ''}" data-tag="${esc(tag)}">${esc(tag)}</button>`).join('');
    $$('[data-tag]', tagChips).forEach(button => button.addEventListener('click', () => { activeTag = activeTag === button.dataset.tag ? '' : button.dataset.tag; renderFilters(); renderPosts(); }));
  }
  async function openPost(post) {
    if (!post) return;
    $('#rTitle').textContent = post.title;
    $('#rMeta').textContent = `${post.date || ''} · ${post.category || post.type || 'writing'}`;
    $('#rTags').innerHTML = (post.tags || []).map(tag => `<span>${esc(tag)}</span>`).join('');
    const embeddedBody = document.getElementById('md-' + post.slug);
    let markdown = postSource === 'local blogs' ? postBodies.get(post.slug) : embeddedBody?.textContent;
    if (!markdown) {
      try {
        markdown = await fetch(`blogs/${encodeURIComponent(post.slug)}.md`).then(response => {
          if (!response.ok) throw new Error(`Could not load ${post.slug}.md`);
          return response.text();
        });
        postBodies.set(post.slug, markdown);
      } catch (_) {
        markdown = embeddedBody?.textContent || `# ${post.title}\n\n${post.summary || ''}`;
      }
    }
    markdown = markdown.replace(/^<!--[\s\S]*?-->\s*/, '').trim();
    const titleHeading = markdown.match(/^#\s+(.+)$/m);
    if (titleHeading && titleHeading[1].trim() === post.title) markdown = markdown.slice(titleHeading.index + titleHeading[0].length).trim();
    $('#rBody').innerHTML = window.marked ? window.marked.parse(markdown) : `<h1>${esc(post.title)}</h1><p>${esc(post.summary)}</p>`;
    $('#tocAside').hidden = true; $('#postNav').innerHTML = '';
    showView('reader');
  }
  async function loadPosts() {
    $('#srcBadge').textContent = 'not finished yet…';
    $('#srcInfo').textContent = 'Loading local writing files…';
    try {
      const response = await fetch('blogs/blog-metadata.json', {cache:'no-store'});
      if (!response.ok) throw new Error('Local blog metadata is unavailable.');
      const localPosts = await response.json();
      if (!Array.isArray(localPosts)) throw new Error('Blog metadata must be a JSON array.');
      posts = localPosts;
      postBodies.clear();
      postSource = 'local blogs';
      $('#srcBadge').textContent = postSource;
      $('#srcInfo').textContent = `Loaded ${posts.length} posts from blogs/.`;
    } catch (_) {
      posts = embeddedPosts;
      postBodies.clear();
      postSource = 'embedded samples';
      $('#srcBadge').textContent = postSource;
      $('#srcInfo').textContent = 'Using embedded samples. Serve this folder over HTTP to load blogs/.';
    }
    activeType = 'all';
    activeTag = '';
    renderFilters();
    renderPosts();
  }
  $('#searchInput').addEventListener('input', renderPosts);
  loadPosts();
  $('#reloadPosts').addEventListener('click', loadPosts);
  $('#genBtn').addEventListener('click', () => {
    const text = $('#genInput').value.trim(), title = (text.match(/^#\s+(.+)$/m) || [,'Untitled post'])[1].trim();
    const summary = (text.split(/\n\s*\n/).find(part => part.trim() && !part.trim().startsWith('#')) || '').replace(/\s+/g,' ').trim().slice(0,220);
    const entry = {slug:title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''), title, date:new Date().toISOString().slice(0,10), tags:[], summary, readTime:Math.max(1,Math.ceil(text.split(/\s+/).length/200)), type:'blog'};
    $('#genOut').textContent = JSON.stringify(entry,null,2); $('#genOut').hidden = false;
  });
  $('#genCopy').addEventListener('click', () => { if ($('#genOut').textContent) navigator.clipboard?.writeText($('#genOut').textContent); });
  $('#contactForm').addEventListener('submit', event => {
    event.preventDefault();
    const subject = encodeURIComponent('Portfolio contact from ' + $('#cfName').value);
    const body = encodeURIComponent($('#cfMsg').value + '\n\nFrom: ' + $('#cfName').value + ' (' + $('#cfMail').value + ')');
    location.href = `mailto:mehdimosman1@gmail.com?subject=${subject}&body=${body}`;
  });
  $('#footerYear').textContent = new Date().getFullYear();
})();
