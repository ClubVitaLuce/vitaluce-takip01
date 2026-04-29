// View renderers — one per tab
const Views = (() => {

  // ============== DASHBOARD ==============
  function dashboard() {
    const s = Store.get();
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = today.getMonth();
    const startMonth = new Date(yyyy, mm, 1).toISOString().slice(0,10);
    const endMonth = new Date(yyyy, mm+1, 0).toISOString().slice(0,10);

    const activeClients = s.clients.filter(c => c.status === 'Aktif').length;
    const sessionsThisMonth = s.sessions.filter(x =>
      x.status === 'Geldi' && x.date >= startMonth && x.date <= endMonth).length;
    const revenueMonth = s.payments
      .filter(p => p.date >= startMonth && p.date <= endMonth)
      .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

    // outstanding balances per client
    const balances = s.clients.map(c => ({
      ...c,
      ...Store.clientStats(c.id)
    })).filter(c => c.balance > 0).sort((a, b) => b.balance - a.balance);
    const totalOutstanding = balances.reduce((sum, c) => sum + c.balance, 0);

    // upcoming sessions (next 7 days)
    const todayISO = UI.todayISO();
    const weekISO = new Date(Date.now() + 7*24*60*60*1000).toISOString().slice(0,10);
    const upcoming = s.sessions
      .filter(x => x.date >= todayISO && x.date <= weekISO && x.status !== 'İptal' && x.status !== 'Ertelendi')
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      .slice(0, 8);

    // overdue follow-ups
    const overdue = s.followUps
      .filter(f => f.due && f.due <= todayISO && f.status !== 'Tamamlandı' && f.status !== 'İptal')
      .sort((a, b) => a.due.localeCompare(b.due))
      .slice(0, 8);

    // YTD numbers
    const yearStart = `${yyyy}-01-01`;
    const completedYTD = s.sessions.filter(x => x.status === 'Geldi' && x.date >= yearStart).length;
    const noShowsYTD = s.sessions.filter(x => x.status === 'Gelmedi' && x.date >= yearStart).length;
    const revenueYTD = s.payments
      .filter(p => p.date >= yearStart)
      .reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    const newClientsYTD = s.clients.filter(c => c.registered && c.registered >= yearStart).length;

    return `
      <div class="page-head">
        <div>
          <h2>Pano</h2>
          <p>Güncellendi: ${new Date().toLocaleDateString('tr-TR', { day:'numeric', month:'long', year:'numeric' })}</p>
        </div>
      </div>

      <div class="kpi-row">
        <div class="kpi"><div class="label">Aktif Müşteri</div><div class="value">${activeClients}</div></div>
        <div class="kpi sage"><div class="label">Bu Ay Seans</div><div class="value">${sessionsThisMonth}</div></div>
        <div class="kpi green"><div class="label">Bu Ay Gelir</div><div class="value">${UI.fmtTL(revenueMonth)}</div></div>
        <div class="kpi red"><div class="label">Açık Bakiye</div><div class="value">${UI.fmtTL(totalOutstanding)}</div></div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">Bu Haftaki Seanslar <span class="pill">${upcoming.length}</span></div>
          ${upcoming.length === 0 ? '<div class="empty"><p>Bu hafta planlı seans yok.</p></div>' : `
          <table>
            <thead><tr><th>Tarih</th><th>Saat</th><th>Müşteri</th><th>Hizmet</th><th>Durum</th></tr></thead>
            <tbody>${upcoming.map(x => `
              <tr><td>${UI.fmtDate(x.date)}</td><td>${UI.escape(x.time)}</td>
                  <td>${UI.escape(Store.clientName(x.clientId))}</td>
                  <td>${UI.escape(x.service)}</td>
                  <td>${UI.statusBadge(x.status, 'session')}</td></tr>
            `).join('')}</tbody>
          </table>`}
        </div>

        <div class="card">
          <div class="card-head">Bakiyesi Olan Müşteriler <span class="pill">${balances.length}</span></div>
          ${balances.length === 0 ? '<div class="empty"><p>Açık bakiye yok. 🎉</p></div>' : `
          <table>
            <thead><tr><th>Müşteri</th><th>Son Seans</th><th class="num">Bakiye</th></tr></thead>
            <tbody>${balances.slice(0, 8).map(c => `
              <tr><td>${UI.escape(c.name)}</td><td>${UI.fmtDate(c.lastSession)}</td>
                  <td class="num"><strong>${UI.fmtTL(c.balance)}</strong></td></tr>
            `).join('')}</tbody>
          </table>`}
        </div>

        <div class="card">
          <div class="card-head">Açık &amp; Geciken Takipler <span class="pill">${overdue.length}</span></div>
          ${overdue.length === 0 ? '<div class="empty"><p>Bekleyen görev yok.</p></div>' : `
          <table>
            <thead><tr><th>Vade</th><th>Müşteri</th><th>Tür</th><th>Açıklama</th></tr></thead>
            <tbody>${overdue.map(f => `
              <tr><td>${UI.fmtDate(f.due)}</td>
                  <td>${UI.escape(Store.clientName(f.clientId))}</td>
                  <td>${UI.escape(f.type)}</td><td>${UI.escape(f.description)}</td></tr>
            `).join('')}</tbody>
          </table>`}
        </div>

        <div class="card">
          <div class="card-head">Yıl Özeti</div>
          <table>
            <tbody>
              <tr><td>Yapılan Seans</td><td class="num"><strong>${completedYTD}</strong></td></tr>
              <tr><td>Gelmedi (no-show)</td><td class="num"><strong>${noShowsYTD}</strong></td></tr>
              <tr><td>Yeni Müşteri</td><td class="num"><strong>${newClientsYTD}</strong></td></tr>
              <tr><td>Yıl Geliri</td><td class="num"><strong>${UI.fmtTL(revenueYTD)}</strong></td></tr>
              <tr><td>Ortalama Seans Geliri</td><td class="num"><strong>${UI.fmtTL(completedYTD ? revenueYTD/completedYTD : 0)}</strong></td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ============== CLIENTS ==============
  let clientFilter = '';
  let clientStatus = '';
  function clients() {
    const s = Store.get();
    const list = s.clients.filter(c => {
      if (clientStatus && c.status !== clientStatus) return false;
      if (clientFilter) {
        const q = clientFilter.toLowerCase();
        return (c.name||'').toLowerCase().includes(q) ||
               (c.id||'').toLowerCase().includes(q) ||
               (c.phone||'').toLowerCase().includes(q) ||
               (c.email||'').toLowerCase().includes(q);
      }
      return true;
    });

    return `
      <div class="page-head">
        <div>
          <h2>Müşteriler</h2>
          <p>${list.length} kayıt</p>
        </div>
        <div class="controls">
          <input class="search" type="search" placeholder="Ara: ad, VL no, telefon..." id="cl-search" value="${UI.escape(clientFilter)}" />
          <select class="filter" id="cl-status">
            <option value="">Tüm Durumlar</option>
            ${s.settings.clientStatuses.map(x => `<option value="${x}" ${x===clientStatus?'selected':''}>${x}</option>`).join('')}
          </select>
          <button class="btn btn-primary" id="cl-add">+ Yeni Müşteri</button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>Üye No</th><th>Ad Soyad</th><th>Telefon</th><th>E-posta</th>
            <th>Durum</th><th>Kayıt</th><th class="num">Seans</th>
            <th class="num">Bakiye</th><th></th>
          </tr></thead>
          <tbody>${list.length === 0 ? `
            <tr><td colspan="9" class="empty"><h3>Müşteri yok</h3><p>Sağ üstten yeni müşteri ekleyin.</p></td></tr>
          ` : list.map(c => {
            const st = Store.clientStats(c.id);
            return `<tr data-id="${c.id}">
              <td><strong>${UI.escape(c.id)}</strong></td>
              <td>${UI.escape(c.name)}</td>
              <td>${UI.escape(c.phone)}</td>
              <td>${UI.escape(c.email)}</td>
              <td>${UI.statusBadge(c.status, 'client')}</td>
              <td>${UI.fmtDate(c.registered)}</td>
              <td class="num">${st.totalSessions}</td>
              <td class="num">${st.balance > 0 ? '<strong style="color:var(--vl-red)">'+UI.fmtTL(st.balance)+'</strong>' : '—'}</td>
              <td><button class="btn btn-sm" data-action="edit-client" data-id="${c.id}">Düzenle</button></td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
    `;
  }

  function clientForm(c = {}) {
    const s = Store.get();
    return `
      <div class="field-row">
        <div class="field">
          <label>Üye No</label>
          <input name="id" value="${UI.escape(c.id || Store.nextId('clients', 'VL', 3))}" />
        </div>
        <div class="field">
          <label>Durum</label>
          <select name="status">
            ${s.settings.clientStatuses.map(x => `<option ${x===c.status?'selected':''}>${x}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="field"><label>Ad Soyad *</label><input name="name" required value="${UI.escape(c.name||'')}" /></div>
      <div class="field-row">
        <div class="field"><label>Telefon</label><input name="phone" value="${UI.escape(c.phone||'')}" /></div>
        <div class="field"><label>E-posta</label><input name="email" type="email" value="${UI.escape(c.email||'')}" /></div>
      </div>
      <div class="field-row">
        <div class="field"><label>Kayıt Tarihi</label><input name="registered" type="date" value="${(c.registered||'').slice(0,10)}" /></div>
        <div class="field">
          <label>Kaynak</label>
          <select name="source">
            <option value=""></option>
            ${s.settings.sources.map(x => `<option ${x===c.source?'selected':''}>${x}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="field"><label>Notlar</label><textarea name="notes">${UI.escape(c.notes||'')}</textarea></div>
    `;
  }

  // ============== SESSIONS ==============
  let sessionFilter = '';
  function sessions() {
    const s = Store.get();
    const list = [...s.sessions]
      .filter(x => {
        if (!sessionFilter) return true;
        const q = sessionFilter.toLowerCase();
        return (x.id||'').toLowerCase().includes(q) ||
               (Store.clientName(x.clientId)||'').toLowerCase().includes(q) ||
               (x.service||'').toLowerCase().includes(q);
      })
      .sort((a, b) => (b.date + (b.time||'')).localeCompare(a.date + (a.time||'')));

    return `
      <div class="page-head">
        <div><h2>Seanslar</h2><p>${list.length} kayıt</p></div>
        <div class="controls">
          <input class="search" type="search" placeholder="Ara..." id="se-search" value="${UI.escape(sessionFilter)}" />
          <button class="btn btn-primary" id="se-add">+ Yeni Seans</button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>No</th><th>Tarih</th><th>Saat</th><th>Müşteri</th>
            <th>Hizmet</th><th>Eğitmen</th><th class="num">Ücret</th>
            <th>Durum</th><th>Ödeme</th><th></th>
          </tr></thead>
          <tbody>${list.length === 0 ? `
            <tr><td colspan="10" class="empty"><h3>Seans yok</h3><p>Sağ üstten ekleyin.</p></td></tr>
          ` : list.map(x => `
            <tr><td>${UI.escape(x.id)}</td>
                <td>${UI.fmtDate(x.date)}</td>
                <td>${UI.escape(x.time||'')}</td>
                <td>${UI.escape(Store.clientName(x.clientId))}</td>
                <td>${UI.escape(x.service)}</td>
                <td>${UI.escape(x.practitioner||'')}</td>
                <td class="num">${UI.fmtTL(x.fee)}</td>
                <td>${UI.statusBadge(x.status, 'session')}</td>
                <td>${UI.statusBadge(x.payment, 'payment')}</td>
                <td><button class="btn btn-sm" data-action="edit-session" data-id="${x.id}">Düzenle</button></td>
            </tr>`).join('')}</tbody>
        </table>
      </div>
    `;
  }

  function sessionForm(x = {}) {
    const s = Store.get();
    const id = x.id || Store.nextId('sessions', 'S');
    return `
      <div class="field-row">
        <div class="field"><label>Seans No</label><input name="id" value="${UI.escape(id)}" /></div>
        <div class="field"><label>Tarih *</label><input name="date" type="date" required value="${(x.date||UI.todayISO()).slice(0,10)}" /></div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Müşteri *</label>
          <select name="clientId" required>
            <option value=""></option>
            ${s.clients.map(c => `<option value="${c.id}" ${c.id===x.clientId?'selected':''}>${UI.escape(c.id)} — ${UI.escape(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Saat</label><input name="time" type="time" value="${UI.escape(x.time||'')}" /></div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Hizmet *</label>
          <select name="service" required onchange="(function(s){const sv=Store.get().services.find(x=>x.name===s.value);if(sv && !s.form.fee.value)s.form.fee.value=sv.price})(this)">
            <option value=""></option>
            ${s.services.map(sv => `<option ${sv.name===x.service?'selected':''}>${sv.name}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Eğitmen</label>
          <select name="practitioner">
            <option value=""></option>
            ${s.settings.practitioners.map(p => `<option ${p===x.practitioner?'selected':''}>${p}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="field-row">
        <div class="field"><label>Ücret (₺)</label><input name="fee" type="number" min="0" step="50" value="${x.fee||''}" /></div>
        <div class="field">
          <label>Durum</label>
          <select name="status">
            ${s.settings.sessionStatuses.map(st => `<option ${st===(x.status||'Planlandı')?'selected':''}>${st}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="field">
        <label>Ödeme Durumu</label>
        <select name="payment">
          ${s.settings.paymentStatuses.map(st => `<option ${st===(x.payment||'Beklemede')?'selected':''}>${st}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label>Notlar</label><textarea name="notes">${UI.escape(x.notes||'')}</textarea></div>
    `;
  }

  // ============== PAYMENTS ==============
  let paymentFilter = '';
  function payments() {
    const s = Store.get();
    const list = [...s.payments]
      .filter(p => {
        if (!paymentFilter) return true;
        const q = paymentFilter.toLowerCase();
        return (p.id||'').toLowerCase().includes(q) ||
               (Store.clientName(p.clientId)||p.clientName||'').toLowerCase().includes(q) ||
               (p.service||'').toLowerCase().includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date));
    const total = list.reduce((sum, p) => sum + (parseFloat(p.amount)||0), 0);

    return `
      <div class="page-head">
        <div><h2>Ödemeler</h2><p>${list.length} kayıt — Toplam: <strong>${UI.fmtTL(total)}</strong></p></div>
        <div class="controls">
          <input class="search" type="search" placeholder="Ara..." id="pa-search" value="${UI.escape(paymentFilter)}" />
          <button class="btn btn-primary" id="pa-add">+ Yeni Ödeme</button>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>No</th><th>Tarih</th><th>Müşteri</th><th>Hizmet</th>
            <th>Yöntem</th><th class="num">Tutar</th><th>Fatura</th><th>Notlar</th><th></th>
          </tr></thead>
          <tbody>${list.length === 0 ? `
            <tr><td colspan="9" class="empty"><h3>Ödeme yok</h3></td></tr>
          ` : list.map(p => `
            <tr><td>${UI.escape(p.id)}</td>
                <td>${UI.fmtDate(p.date)}</td>
                <td>${UI.escape(Store.clientName(p.clientId)||p.clientName||'')}</td>
                <td>${UI.escape(p.service||'')}</td>
                <td>${UI.escape(p.method||'')}</td>
                <td class="num"><strong>${UI.fmtTL(p.amount)}</strong></td>
                <td>${p.invoiced ? '<span class="badge badge-green">Evet</span>' : '<span class="badge badge-amber">Hayır</span>'}</td>
                <td style="max-width:300px;font-size:12px;color:var(--vl-muted)">${UI.escape(p.notes||'')}</td>
                <td><button class="btn btn-sm" data-action="edit-payment" data-id="${p.id}">Düzenle</button></td>
            </tr>`).join('')}</tbody>
        </table>
      </div>
    `;
  }

  function paymentForm(p = {}) {
    const s = Store.get();
    const id = p.id || Store.nextId('payments', 'P');
    return `
      <div class="field-row">
        <div class="field"><label>Ödeme No</label><input name="id" value="${UI.escape(id)}" /></div>
        <div class="field"><label>Tarih *</label><input name="date" type="date" required value="${(p.date||UI.todayISO()).slice(0,10)}" /></div>
      </div>
      <div class="field">
        <label>Müşteri *</label>
        <select name="clientId" required>
          <option value=""></option>
          ${s.clients.map(c => `<option value="${c.id}" ${c.id===p.clientId?'selected':''}>${UI.escape(c.id)} — ${UI.escape(c.name)}</option>`).join('')}
        </select>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Hizmet</label>
          <select name="service">
            <option value=""></option>
            ${s.services.map(sv => `<option ${sv.name===p.service?'selected':''}>${sv.name}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Tutar (₺) *</label><input name="amount" type="number" min="0" step="0.01" required value="${p.amount||''}" /></div>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Yöntem</label>
          <select name="method">
            <option value=""></option>
            ${s.settings.paymentMethods.map(m => `<option ${m===p.method?'selected':''}>${m}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Fatura Kesildi</label>
          <select name="invoiced">
            <option value="false" ${!p.invoiced?'selected':''}>Hayır</option>
            <option value="true" ${p.invoiced?'selected':''}>Evet</option>
          </select>
        </div>
      </div>
      <div class="field"><label>Notlar</label><textarea name="notes">${UI.escape(p.notes||'')}</textarea></div>
    `;
  }

  // ============== PACKAGES ==============
  function packages() {
    const s = Store.get();
    const list = s.packages.map(p => {
      const used = s.sessions.filter(x =>
        x.clientId === p.clientId && x.service === p.service &&
        x.status === 'Geldi' && x.date >= p.start && x.date <= p.end).length;
      return { ...p, used, remaining: p.total - used };
    });

    return `
      <div class="page-head">
        <div><h2>Paketler</h2><p>${list.length} aktif paket</p></div>
        <div class="controls"><button class="btn btn-primary" id="pk-add">+ Yeni Paket</button></div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>Paket No</th><th>Müşteri</th><th>Hizmet</th>
            <th class="num">Toplam</th><th class="num">Kullanılan</th><th class="num">Kalan</th>
            <th>Başlangıç</th><th>Bitiş</th><th></th>
          </tr></thead>
          <tbody>${list.length === 0 ? `
            <tr><td colspan="9" class="empty"><h3>Paket yok</h3><p>Çoklu seans paketi tanımlamak için sağ üstten ekleyin.</p></td></tr>
          ` : list.map(p => `
            <tr><td>${UI.escape(p.id)}</td>
                <td>${UI.escape(Store.clientName(p.clientId))}</td>
                <td>${UI.escape(p.service)}</td>
                <td class="num">${p.total}</td>
                <td class="num">${p.used}</td>
                <td class="num"><strong style="color:${p.remaining<=2?'var(--vl-red)':'inherit'}">${p.remaining}</strong></td>
                <td>${UI.fmtDate(p.start)}</td>
                <td>${UI.fmtDate(p.end)}</td>
                <td><button class="btn btn-sm" data-action="edit-package" data-id="${p.id}">Düzenle</button></td>
            </tr>`).join('')}</tbody>
        </table>
      </div>
    `;
  }

  function packageForm(p = {}) {
    const s = Store.get();
    const id = p.id || Store.nextId('packages', 'PKG-');
    return `
      <div class="field"><label>Paket No</label><input name="id" value="${UI.escape(id)}" /></div>
      <div class="field-row">
        <div class="field">
          <label>Müşteri *</label>
          <select name="clientId" required>
            <option value=""></option>
            ${s.clients.map(c => `<option value="${c.id}" ${c.id===p.clientId?'selected':''}>${UI.escape(c.id)} — ${UI.escape(c.name)}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Hizmet *</label>
          <select name="service" required>
            <option value=""></option>
            ${s.services.map(sv => `<option ${sv.name===p.service?'selected':''}>${sv.name}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="field-row">
        <div class="field"><label>Seans Sayısı *</label><input name="total" type="number" min="1" required value="${p.total||10}" /></div>
        <div class="field"><label>Başlangıç</label><input name="start" type="date" value="${(p.start||UI.todayISO()).slice(0,10)}" /></div>
      </div>
      <div class="field"><label>Bitiş</label><input name="end" type="date" value="${(p.end||'').slice(0,10)}" /></div>
    `;
  }

  // ============== FOLLOW-UPS ==============
  function followups() {
    const s = Store.get();
    const list = [...s.followUps].sort((a, b) => (a.due||'').localeCompare(b.due||''));

    return `
      <div class="page-head">
        <div><h2>Takip Listesi</h2><p>${list.length} görev</p></div>
        <div class="controls"><button class="btn btn-primary" id="fu-add">+ Yeni Görev</button></div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>No</th><th>Vade</th><th>Müşteri</th><th>Tür</th>
            <th>Açıklama</th><th>Durum</th><th></th>
          </tr></thead>
          <tbody>${list.length === 0 ? `
            <tr><td colspan="7" class="empty"><h3>Görev yok</h3></td></tr>
          ` : list.map(f => `
            <tr><td>${UI.escape(f.id)}</td>
                <td>${UI.fmtDate(f.due)}</td>
                <td>${UI.escape(Store.clientName(f.clientId))}</td>
                <td>${UI.escape(f.type)}</td>
                <td>${UI.escape(f.description)}</td>
                <td>${UI.statusBadge(f.status, 'followup')}</td>
                <td><button class="btn btn-sm" data-action="edit-followup" data-id="${f.id}">Düzenle</button></td>
            </tr>`).join('')}</tbody>
        </table>
      </div>
    `;
  }

  function followupForm(f = {}) {
    const s = Store.get();
    const id = f.id || Store.nextId('followUps', 'T');
    const types = ['Arama','Ödeme','Karşılama','Tavsiye','Erteleme','Doğum Günü','Diğer'];
    const statuses = ['Açık','Devam ediyor','Tamamlandı','İptal'];
    return `
      <div class="field-row">
        <div class="field"><label>Görev No</label><input name="id" value="${UI.escape(id)}" /></div>
        <div class="field"><label>Vade</label><input name="due" type="date" value="${(f.due||UI.todayISO()).slice(0,10)}" /></div>
      </div>
      <div class="field">
        <label>Müşteri</label>
        <select name="clientId">
          <option value=""></option>
          ${s.clients.map(c => `<option value="${c.id}" ${c.id===f.clientId?'selected':''}>${UI.escape(c.id)} — ${UI.escape(c.name)}</option>`).join('')}
        </select>
      </div>
      <div class="field-row">
        <div class="field">
          <label>Tür</label>
          <select name="type">
            ${types.map(t => `<option ${t===f.type?'selected':''}>${t}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Durum</label>
          <select name="status">
            ${statuses.map(t => `<option ${t===(f.status||'Açık')?'selected':''}>${t}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="field"><label>Açıklama *</label><textarea name="description" required>${UI.escape(f.description||'')}</textarea></div>
    `;
  }

  // ============== REPORTS ==============
  function reports() {
    const s = Store.get();
    const year = new Date().getFullYear();
    const months = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];

    // Service x Month matrix
    const serviceNames = s.services.map(x => x.name);
    const matrix = serviceNames.map(svc => {
      const row = months.map((_, m) => {
        const startD = `${year}-${String(m+1).padStart(2,'0')}-01`;
        const endD = `${year}-${String(m+1).padStart(2,'0')}-31`;
        return s.payments
          .filter(p => p.service === svc && p.date >= startD && p.date <= endD)
          .reduce((sum, p) => sum + (parseFloat(p.amount)||0), 0);
      });
      const total = row.reduce((a, b) => a + b, 0);
      return { name: svc, row, total };
    }).filter(r => r.total > 0);

    const colTotals = months.map((_, m) =>
      matrix.reduce((sum, r) => sum + r.row[m], 0));
    const grand = colTotals.reduce((a, b) => a + b, 0);

    // Top 10 clients
    const clientTotals = s.clients.map(c => ({
      ...c, ...Store.clientStats(c.id)
    })).sort((a, b) => b.totalPaid - a.totalPaid).slice(0, 10);

    return `
      <div class="page-head">
        <div><h2>Raporlar</h2><p>${year} yılı özet raporu</p></div>
      </div>

      <div class="card" style="margin-bottom:24px">
        <div class="card-head">Hizmet Bazında Aylık Gelir (${year})</div>
        <div class="table-wrap" style="border:none;box-shadow:none;border-radius:0">
          <table>
            <thead><tr><th>Hizmet</th>${months.map(m => `<th class="num">${m}</th>`).join('')}<th class="num">Toplam</th></tr></thead>
            <tbody>${matrix.map(r => `
              <tr><td>${UI.escape(r.name)}</td>
                  ${r.row.map(v => `<td class="num">${v?UI.fmtTL(v):'—'}</td>`).join('')}
                  <td class="num"><strong>${UI.fmtTL(r.total)}</strong></td></tr>
            `).join('')}
            <tr style="background:var(--vl-light);font-weight:700">
              <td>TOPLAM</td>
              ${colTotals.map(v => `<td class="num">${v?UI.fmtTL(v):'—'}</td>`).join('')}
              <td class="num">${UI.fmtTL(grand)}</td>
            </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-head">En Çok Ödeme Yapan 10 Müşteri</div>
        <table>
          <thead><tr><th>#</th><th>Müşteri</th><th class="num">Seans</th><th class="num">Toplam Ödeme</th><th class="num">Bakiye</th></tr></thead>
          <tbody>${clientTotals.map((c, i) => `
            <tr><td>${i+1}</td><td>${UI.escape(c.name)}</td>
                <td class="num">${c.totalSessions}</td>
                <td class="num"><strong>${UI.fmtTL(c.totalPaid)}</strong></td>
                <td class="num">${c.balance>0?'<span style="color:var(--vl-red)">'+UI.fmtTL(c.balance)+'</span>':'—'}</td>
            </tr>`).join('')}</tbody>
        </table>
      </div>
    `;
  }

  // Setters for filters
  function setClientFilter(v) { clientFilter = v; }
  function setClientStatus(v) { clientStatus = v; }
  function setSessionFilter(v) { sessionFilter = v; }
  function setPaymentFilter(v) { paymentFilter = v; }

  return {
    dashboard, clients, sessions, payments, packages, followups, reports,
    clientForm, sessionForm, paymentForm, packageForm, followupForm,
    setClientFilter, setClientStatus, setSessionFilter, setPaymentFilter
  };
})();
