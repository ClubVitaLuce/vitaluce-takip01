// UI utilities — formatting, modals, toasts
const UI = (() => {
  const fmtTL = (n) => {
    if (n == null || n === '') return '';
    return '₺' + Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 0 });
  };
  const fmtDate = (s) => {
    if (!s) return '';
    // accept yyyy-mm-dd or dd.mm.yyyy
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      const [y, m, d] = s.slice(0, 10).split('-');
      return `${d}.${m}.${y}`;
    }
    return s;
  };
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const escape = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const statusBadge = (s, kind = 'session') => {
    const map = {
      session: { 'Geldi': 'green', 'Planlandı': 'blue', 'Gelmedi': 'red', 'İptal': 'gray', 'Ertelendi': 'gray' },
      payment: { 'Ödendi': 'green', 'Beklemede': 'red', 'Kısmi': 'amber', 'Paketten': 'blue', 'İade': 'gray' },
      client:  { 'Aktif': 'green', 'Aday': 'amber', 'Beklemede': 'amber', 'Pasif': 'gray', 'Ayrıldı': 'gray' },
      followup:{ 'Açık': 'amber', 'Devam ediyor': 'blue', 'Tamamlandı': 'green', 'İptal': 'gray' }
    };
    const cls = (map[kind] && map[kind][s]) || 'gray';
    return `<span class="badge badge-${cls}">${escape(s || '—')}</span>`;
  };

  const toast = (msg, kind = '') => {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast ' + kind;
    t.hidden = false;
    setTimeout(() => { t.hidden = true; }, 2400);
  };

  // Generic modal
  const modal = {
    open(title, bodyHTML, onSave) {
      document.getElementById('modal-title').textContent = title;
      document.getElementById('modal-body').innerHTML = bodyHTML;
      document.getElementById('modal').hidden = false;
      const save = document.getElementById('modal-save');
      const close = () => { document.getElementById('modal').hidden = true; };
      const handler = () => {
        const result = onSave(document.getElementById('modal-body'));
        if (result !== false) close();
      };
      save.onclick = handler;
      document.getElementById('modal-cancel').onclick = close;
      document.getElementById('modal-close').onclick = close;
    },
    close() { document.getElementById('modal').hidden = true; }
  };

  return { fmtTL, fmtDate, todayISO, escape, statusBadge, toast, modal };
})();
