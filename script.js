const KEY = 'pencatat-keuangan-v1';
const CATEGORIES = {
  expense: ['Makanan', 'Transportasi', 'Belanja', 'Tagihan', 'Hiburan', 'Lainnya'],
  income: ['Gaji', 'Usaha', 'Bonus', 'Lainnya']
};
const rupiah = n => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
const $ = id => document.getElementById(id);

let items = [];
let filter = 'all';

function load() {
  try { items = JSON.parse(localStorage.getItem(KEY)) || []; } catch { items = []; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
}
function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}
function currentType() {
  return document.querySelector('input[name="type"]:checked').value;
}
function fillCategories() {
  const sel = $('category');
  sel.replaceChildren(...CATEGORIES[currentType()].map(c => new Option(c, c)));
}
function formatDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function render() {
  const sum = t => items.filter(i => i.type === t).reduce((a, i) => a + i.amount, 0);
  const tin = sum('income'), tout = sum('expense'), bal = tin - tout;

  $('balance').textContent = rupiah(bal);
  $('balance').classList.toggle('neg', bal < 0);
  $('total-in').textContent = rupiah(tin);
  $('total-out').textContent = rupiah(tout);
  const all = tin + tout;
  $('bar-in').style.width = all ? (tin / all * 100) + '%' : '0%';
  $('bar-out').style.width = all ? (tout / all * 100) + '%' : '0%';

  const shown = items
    .filter(i => filter === 'all' || i.type === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  $('list').replaceChildren(...shown.map(row));
  $('empty').hidden = shown.length > 0;
  $('clear').hidden = items.length === 0;
}

function row(i) {
  const li = document.createElement('li');
  li.className = 'item ' + i.type;

  const bar = document.createElement('span'); bar.className = 'bar';

  const box = document.createElement('div');
  const name = document.createElement('p'); name.className = 'name'; name.textContent = i.desc;
  const meta = document.createElement('p'); meta.className = 'meta'; meta.textContent = i.category + ', ' + formatDate(i.date);
  box.append(name, meta);

  const val = document.createElement('span'); val.className = 'val';
  val.textContent = (i.type === 'income' ? '+' : '-') + rupiah(i.amount);

  const del = document.createElement('button');
  del.className = 'del'; del.type = 'button'; del.textContent = '×';
  del.setAttribute('aria-label', 'Hapus ' + i.desc);
  del.addEventListener('click', () => { items = items.filter(x => x.id !== i.id); save(); render(); });

  li.append(bar, box, val, del);
  return li;
}

function showError(msg) {
  $('error').textContent = msg;
  $('error').hidden = !msg;
}

$('form').addEventListener('submit', e => {
  e.preventDefault();
  const desc = $('desc').value.trim();
  const amount = Math.round(Number($('amount').value));
  const date = $('date').value;
  if (!desc) return showError('Isi keterangan transaksi.');
  if (!amount || amount < 1) return showError('Jumlah harus lebih dari 0.');
  if (!date) return showError('Pilih tanggal transaksi.');
  showError('');
  items.push({ id: Date.now(), type: currentType(), desc, amount, category: $('category').value, date });
  save();
  $('desc').value = ''; $('amount').value = '';
  $('desc').focus();
  render();
});

document.querySelectorAll('input[name="type"]').forEach(r => r.addEventListener('change', fillCategories));

document.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => {
  filter = b.dataset.filter;
  document.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c === b));
  render();
}));

$('clear').addEventListener('click', () => {
  if (confirm('Hapus semua transaksi? Tindakan ini tidak bisa dibatalkan.')) { items = []; save(); render(); }
});

load();
$('date').value = today();
fillCategories();
render();
