// Vita Luce — App controller
(async function() {
  await Store.load();
  let currentTab = 'dashboard';

  const main = document.getElementById('main');

  function render() {
    const fn = Views[currentTab];
    if (!fn) return;
    main.innerHTML = fn();
    bindTabActions();
  }

  // Tab clicks
  document.querySelectorAll('.tab').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      currentTab = t.dataset.tab;
      render();
    });
  });

  // Re-render on data change
  Store.subscribe(() => render());

  function readForm(body) {
    const data = {};
    body.querySelectorAll('input, select, textarea').forEach(el => {
      let v = el.value;
      if (el.type === 'number') v = v === '' ? null : parseFloat(v);
      if (el.type === 'checkbox') v = el.checked;
      if (el.name === 'invoiced') v = v === 'true';
      data[el.name] = v;
    });
    return data;
  }

  function bindTabActions() {
    // ===== Clients =====
    const clSearch = document.getElementById('cl-search');
    if (clSearch) {
      clSearch.addEventListener('input', e => {
        Views.setClientFilter(e.target.value);
        render();
        // refocus
        setTimeout(() => {
          const s = document.getElementById('cl-search');
          if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
        }, 0);
      });
    }
    const clStatus = document.getElementById('cl-status');
    if (clStatus) clStatus.addEventListener('change', e => {
      Views.setClientStatus(e.target.value); render();
    });
    const clAdd = document.getElementById('cl-add');
    if (clAdd) clAdd.addEventListener('click', () => {
      UI.modal.open('Yeni Müşteri', Views.clientForm(), (body) => {
        const d = readForm(body);
        if (!d.name) { UI.toast('Ad Soyad gerekli', 'error'); return false; }
        if (Store.get().clients.some(c => c.id === d.id)) {
          UI.toast('Bu Üye No zaten var', 'error'); return false;
        }
        Store.add('clients', d);
        UI.toast('Müşteri eklendi', 'success');
      });
    });

    // ===== Sessions =====
    const seSearch = document.getElementById('se-search');
    if (seSearch) seSearch.addEventListener('input', e => {
      Views.setSessionFilter(e.target.value); render();
      setTimeout(() => {
        const s = document.getElementById('se-search');
        if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
      }, 0);
    });
    const seAdd = document.getElementById('se-add');
    if (seAdd) seAdd.addEventListener('click', () => {
      UI.modal.open('Yeni Seans', Views.sessionForm(), (body) => {
        const d = readForm(body);
        if (!d.clientId) { UI.toast('Müşteri seçin', 'error'); return false; }
        if (!d.service) { UI.toast('Hizmet seçin', 'error'); return false; }
        Store.add('sessions', d);
        UI.toast('Seans eklendi', 'success');
      });
    });

    // ===== Payments =====
    const paSearch = document.getElementById('pa-search');
    if (paSearch) paSearch.addEventListener('input', e => {
      Views.setPaymentFilter(e.target.value); render();
      setTimeout(() => {
        const s = document.getElementById('pa-search');
        if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
      }, 0);
    });
    const paAdd = document.getElementById('pa-add');
    if (paAdd) paAdd.addEventListener('click', () => {
      UI.modal.open('Yeni Ödeme', Views.paymentForm(), (body) => {
        const d = readForm(body);
        if (!d.clientId) { UI.toast('Müşteri seçin', 'error'); return false; }
        if (!d.amount) { UI.toast('Tutar gerekli', 'error'); return false; }
        Store.add('payments', d);
        UI.toast('Ödeme eklendi', 'success');
      });
    });

    // ===== Packages =====
    const pkAdd = document.getElementById('pk-add');
    if (pkAdd) pkAdd.addEventListener('click', () => {
      UI.modal.open('Yeni Paket', Views.packageForm(), (body) => {
        const d = readForm(body);
        if (!d.clientId || !d.service) { UI.toast('Müşteri ve hizmet zorunlu', 'error'); return false; }
        Store.add('packages', d);
        UI.toast('Paket eklendi', 'success');
      });
    });

    // ===== Follow-ups =====
    const fuAdd = document.getElementById('fu-add');
    if (fuAdd) fuAdd.addEventListener('click', () => {
      UI.modal.open('Yeni Görev', Views.followupForm(), (body) => {
        const d = readForm(body);
        if (!d.description) { UI.toast('Açıklama gerekli', 'error'); return false; }
        Store.add('followUps', d);
        UI.toast('Görev eklendi', 'success');
      });
    });

    // ===== Edit buttons (delegated) =====
    main.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      const map = {
        'edit-client':   ['clients', 'Müşteriyi Düzenle', Views.clientForm],
        'edit-session':  ['sessions', 'Seansı Düzenle', Views.sessionForm],
        'edit-payment':  ['payments', 'Ödemeyi Düzenle', Views.paymentForm],
        'edit-package':  ['packages', 'Paketi Düzenle', Views.packageForm],
        'edit-followup': ['followUps', 'Görevi Düzenle', Views.followupForm]
      };
      const [coll, title, formFn] = map[action];
      const item = Store.get()[coll].find(x => x.id === id);
      if (!item) return;
      const body = `${formFn(item)}
        <div style="margin-top:20px;padding-top:14px;border-top:1px solid var(--vl-line)">
          <button class="btn btn-danger btn-sm" id="del-btn">Bu kaydı sil</button>
        </div>`;
      UI.modal.open(title, body, (b) => {
        const d = readForm(b);
        Store.update(coll, id, d);
        UI.toast('Güncellendi', 'success');
      });
      setTimeout(() => {
        const del = document.getElementById('del-btn');
        if (del) del.onclick = () => {
          if (confirm('Bu kaydı silmek istediğinizden emin misiniz?')) {
            Store.remove(coll, id);
            UI.modal.close();
            UI.toast('Silindi', '');
          }
        };
      }, 0);
    });
  }

  // ===== Import / Export =====
  document.getElementById('btn-export').addEventListener('click', () => {
    Store.exportJSON();
    UI.toast('Veriler dışa aktarıldı', 'success');
  });
  document.getElementById('btn-import').addEventListener('click', () => {
    if (confirm('İçe aktarma mevcut tüm verilerin üzerine yazacak. Devam edilsin mi?')) {
      document.getElementById('file-import').click();
    }
  });
  document.getElementById('file-import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      Store.importJSON(text);
      UI.toast('İçe aktarıldı', 'success');
    } catch (err) {
      UI.toast('Hata: ' + err.message, 'error');
    }
    e.target.value = '';
  });

  render();
})();
