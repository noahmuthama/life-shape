LS.ui = {
  updateZoom() { document.getElementById('zoomLbl').textContent = Math.round(LS.camera.zoom * 100) + '%'; },
  init() {
    const u = LS.session.get(); if (u) document.getElementById('userName').textContent = u.name || u.email;
    document.getElementById('logoutBtn').onclick = () => { LS.session.clear(); location.href = 'index.html'; };
    document.getElementById('zoomIn').onclick = () => { LS.camera.zoomAt(LS.camera.W / 2, LS.camera.H / 2, 1.25); this.updateZoom(); };
    document.getElementById('zoomOut').onclick = () => { LS.camera.zoomAt(LS.camera.W / 2, LS.camera.H / 2, .8); this.updateZoom(); };
    document.getElementById('homeBtn').onclick = () => { LS.camera.home(); this.updateZoom(); };
  }
};
