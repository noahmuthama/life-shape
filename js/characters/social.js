// Greet and fight, plus one "Actions" button that holds every context button so the drawing page stays clear.
(function () {
  const dock = document.createElement('div'); dock.id = 'dock'; let closed = false; try { closed = localStorage.getItem('ls-dock') === '0'; } catch (e) {}
  const main = document.createElement('button'); main.id = 'dockBtn'; main.className = 'btn'; main.textContent = 'Actions';
  const box = document.createElement('div'); box.innerHTML = '<button class="btn">Greet</button><button class="btn">Fight</button>';
  const [greet, fight] = box.children, person = n => n && n.look.kind !== 'creature' && !n.ride;
  const other = n => LS.npc.list.find(m => m !== n && person(m) && !!m.inside === !!n.inside && Math.abs(m.body.position.x - n.body.position.x) < 70 && Math.abs(m.body.position.y - n.body.position.y) < 40);
  const act = k => { const n = LS.npc.selected, m = n && other(n); if (!m) return; n.facing = m.body.position.x < n.body.position.x ? -1 : 1; m.facing = -n.facing;
    const t0 = performance.now(), ms = k === 'fight' ? 3600 : 1800; n.act = { k, t0, ms, lag: 0 }; m.act = { k, t0, ms, lag: 300 };
    if (k === 'fight') [600, 1500, 2400].forEach(d => setTimeout(() => { m.health -= 7; n.health -= 3; }, d)); };
  greet.onclick = () => act('greet'); fight.onclick = () => act('fight');
  const all = [box, document.getElementById('bbox'), document.getElementById('vbox'), document.getElementById('acts')];
  all.forEach(e => dock.appendChild(e)); document.body.append(dock, main);
  main.onclick = () => { closed = !closed; dock.classList.toggle('hidden', closed); try { localStorage.setItem('ls-dock', closed ? '0' : '1'); } catch (e) {} };
  setInterval(() => { const n = LS.npc.selected, near = person(n) && other(n); [greet, fight].forEach(e => e.style.display = near ? '' : 'none');
    const any = [...dock.querySelectorAll('button')].some(b => b.style.display !== 'none' && !b.closest('.hidden:not(#dock)'));
    main.style.display = any ? '' : 'none'; main.textContent = closed ? 'Show actions' : 'Hide actions'; dock.classList.toggle('hidden', closed || !any); }, 200);
})();
