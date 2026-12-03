(function () {
'use strict';

// ============ UTILITIES ============
function throttle(fn, delay) {
  var last = 0;
  return function () {
    var now = Date.now();
    if (now - last >= delay) {
      fn.apply(this, arguments);
      last = now;
    }
  };
}

function debounce(fn, delay) {
  var timer;
  return function () {
    var ctx = this;
    var args = arguments;
    clearTimeout(timer);
    timer = setTimeout(function () { fn.apply(ctx, args); }, delay);
  };
}

function gSI(key, fallback) {
  try {
    var value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch (e) {
    return fallback;
  }
}

function sSI(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ============ PRELOADER ==========
var preloader = document.getElementById('preloader');
var pageLoaded = false;
window.addEventListener('load', function () {
  pageLoaded = true;
  setTimeout(function () {
    if (preloader) preloader.classList.add('hidden');
  }, 300);
});
setTimeout(function () {
  if (!pageLoaded && preloader) preloader.classList.add('hidden');
}, 5000);

// ============ CONFIG ==========
var CACHE_VERSION = 'v13';
var CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQ_qE54KuCx8nQlZnFJNZwacHgp1ohgFl-dAj5kcDrjWwO7npYtuUAIRdTFgUSqEDLbVps2qgOEOO29/pub?output=csv&v=' + CACHE_VERSION;
var IMAGES_PATH = 'images/';
var LETTER_SIZES = ['XXS','XS','S','M','L','XL','XXL','2XL','3XL','4XL','5XL'];
var IMAGE_FALLBACKS = ['jpg', 'jfif', 'png', 'webp'];
var CAT_RU = { shoes:'кроссовки', tshirts:'футболки', hoodies:'худи', jackets:'куртки', pants:'штаны', shorts:'шорты', suits:'костюмы', accessories:'аксессуары' };
var CATS = [
  { id:'all', name:'Все товары', e:'🦍' },
  { id:'favorites', name:'Избранное', e:'⭐' },
  { id:'shorts', name:'Шорты', e:'🩳' },
  { id:'suits', name:'Спорт. костюмы', e:'🏃' },
  { id:'shoes', name:'Кроссовки', e:'👟' },
  { id:'accessories', name:'Аксессуары', e:'🧢' },
  { id:'tshirts', name:'Футболки / Рубашки', e:'👕' },
  { id:'jackets', name:'Куртки / Ветровки', e:'🧥' },
  { id:'hoodies', name:'Худи / Свитшоты', e:'🦍' },
  { id:'pants', name:'Штаны / Брюки / Джинсы', e:'👖' }
];

// ============ BRAND PARSER ==========
function getBrand(name) {
  var n = String(name || '').toLowerCase();
  var brands = [
    ['nike','Nike'], ['nile','Nike'], ['adidas','Adidas'], ['asics','Asics'],
    ['new balance','New Balance'], ['puma','Puma'], ['jordan','Jordan'], ['vans','Vans'],
    ['converse','Converse'], ['onitsuka','Onitsuka Tiger'], ['mizuno','Mizuno'],
    ['salomon','Salomon'], ['columbia','Columbia'], ['merrell','Merrell'], ['sprandi','Sprandi'],
    ['crocs','Crocs'], ['dc ','DC'], ['carhartt','Carhartt'], ['stone island','Stone Island'],
    ['fog','Fear of God'], ['polar','Polar Skate Co'], ['palm angels','Palm Angels'],
    ['bape','BAPE'], ['a bathing ape','BAPE'], ['palace','Palace'], ['stussy','Stussy'],
    ['stüssy','Stussy'], ['vetements','Vetements'], ['patagonia','Patagonia'],
    ['drew house','Drew House'], ['loewe','Loewe'], ['evisu','Evisu'],
    ['mastermind','Mastermind'], ['prada','Prada'], ['the north face','The North Face'],
    ['trapstar','Trapstar'], ['corteiz','Corteiz'], ['nfl','NFL'], ['nba','NBA'],
    ['nhl','NHL'], ['nxl','NHL'], ['fanatics','Fanatics'], ['dr. martens','Dr. Martens'],
    ['johnny bigg','Johnny Bigg'], ['manto','Manto'], ['gap','GAP'], ['champion','Champion'],
    ['icecream','Icecream'], ['kelme','Kelme'], ['leitte','Leitte'], ['xfl','XFL'],
    ['logano','NFL'], ['pittsburgh','NFL'], ['eagles','NFL'], ['cowboys','NFL'],
    ['wisconsin','NCAA'], ['notre dame','NCAA'], ['purdue','NCAA'], ['illinois','NCAA'], ['lsu','NCAA']
  ];
  for (var i = 0; i < brands.length; i++) {
    if (n.indexOf(brands[i][0]) !== -1) return brands[i][1];
  }
  return 'Другое';
}

var MATCH_RULES = {
  tshirts:['shoes','shorts','pants'], hoodies:['shoes','pants'],
  shoes:['tshirts','hoodies','pants','shorts'], jackets:['hoodies','tshirts','pants','shoes'],
  pants:['tshirts','hoodies','shoes'], shorts:['tshirts','shoes'], suits:['shoes'],
  accessories:['tshirts','hoodies']
};

// ============ DOM ==========
var D = {
  hBg:document.getElementById('hero-bg'), hCnt:document.getElementById('hero-content'),
  gT:document.getElementById('glitch-title'), mH:document.getElementById('main-header'),
  pC:document.getElementById('particles-canvas'), cG:document.getElementById('catalogGrid'),
  cM:document.getElementById('categoriesMenu'), cScr:document.getElementById('categoriesScroll'),
  sFC:document.getElementById('sizeFilterContent'), sFR:document.getElementById('sizeFilterReset'),
  sI:document.getElementById('searchInput'), cSB:document.getElementById('clearSearchBtn'),
  sS:document.getElementById('sortSelect'), mO:document.getElementById('modalOverlay'),
  mB:document.getElementById('modalBox'), mCl:document.getElementById('modalClose'),
  mGC:document.getElementById('modalGalleryContainer'), mFv:document.getElementById('modalFavorite'),
  mT:document.getElementById('modalTitle'), mP:document.getElementById('modalPrice'),
  mC:document.getElementById('modalColor'), mSz:document.getElementById('modalSizes'),
  mD:document.getElementById('modalDesc'), mSt:document.getElementById('modalStock'),
  mSimilar:document.getElementById('modalSimilar'), lB:document.getElementById('lightbox'),
  lI:document.getElementById('lightboxImg'), lCl:document.getElementById('lightboxClose'),
  sT:document.getElementById('scrollTop'), t:document.getElementById('toast'),
  oT:document.getElementById('omskTime'), mTt:document.getElementById('mskTime'),
  lI2:document.getElementById('logoImg'), mSB:document.getElementById('modalShareBtn')
};

// ============ STATE ==========
var P = [];
var F = gSI('gorillaFavorites', []);
var aC = 'all', aS = null, aB = null, cP = null, sS2 = null;
var cS = 0, cSo = 'default', sQ = '';
var cI, gI;
var viewCounts = gSI('gorillaViews', {});
var soldCounts = gSI('gorillaSold', {});
var isMobile = window.innerWidth <= 768;
var modalOpener = null;

window.addEventListener('resize', debounce(function () {
  isMobile = window.innerWidth <= 768;
}, 200));

// ============ MOBILE MENU ==========
var menuToggle = document.getElementById('menuToggle');
var menuOverlay = document.getElementById('menuOverlay');
var nav = document.querySelector('nav');

function openMenu() {
  if (nav) nav.classList.add('active');
  if (menuOverlay) menuOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeMenu() {
  if (nav) nav.classList.remove('active');
  if (menuOverlay) menuOverlay.classList.remove('active');
  document.body.style.overflow = '';
}
if (menuToggle) menuToggle.addEventListener('click', function (e) {
  e.stopPropagation();
  if (nav && nav.classList.contains('active')) closeMenu(); else openMenu();
});
if (menuOverlay) menuOverlay.addEventListener('click', closeMenu);
if (nav) nav.querySelectorAll('a').forEach(function (link) {
  link.addEventListener('click', function () { if (isMobile) closeMenu(); });
});

// ============ COUNTERS ==========
function getSoldCount(pid) {
  if (!soldCounts[pid]) {
    soldCounts[pid] = Math.floor(Math.random() * 15) + 1;
    sSI('gorillaSold', soldCounts);
  }
  return soldCounts[pid];
}
function incrementView(pid) {
  if (!viewCounts[pid]) viewCounts[pid] = Math.floor(Math.random() * 50) + 10;
  viewCounts[pid]++;
  sSI('gorillaViews', viewCounts);
}
function getViewCount(pid) {
  if (!viewCounts[pid]) {
    viewCounts[pid] = Math.floor(Math.random() * 50) + 10;
    sSI('gorillaViews', viewCounts);
  }
  return viewCounts[pid];
}

// ============ SHARE ==========
function buildProductShareLink(product) {
  var url = new URL(window.location.pathname, window.location.origin);
  url.searchParams.set('product', String(product.id));
  return url.toString();
}

function copyTextFallback(text) {
  var textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  var copied = false;
  try { copied = document.execCommand('copy'); } catch (e) { copied = false; }
  textarea.remove();
  if (!copied) window.prompt('Скопируйте ссылку:', text);
}

async function shareProductLink(product) {
  var url = buildProductShareLink(product);
  var text = '🦍 ' + product.name + ' — ' + product.price.toLocaleString() + ' ₽\n\nСмотри на GORILLA STREETWEAR:\n' + url;

  if (navigator.share) {
    try {
      await navigator.share({ title: product.name, text: text, url: url });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(url);
      showToast('🔗 Ссылка скопирована!');
      return;
    } catch (e) {}
  }

  copyTextFallback(url);
  showToast('🔗 Ссылка скопирована!');
}

window.shareProduct = function () { if (cP) shareProductLink(cP); };
window.shareProductCard = function (pid, event) {
  if (event) event.stopPropagation();
  var product = P.find(function (item) { return item.id === pid; });
  if (product) shareProductLink(product);
};

// ============ SCHEMA ==========
function generateProductSchema(product) {
  return {
    '@context':'https://schema.org', '@type':'Product',
    name:product.name, description:product.description || '',
    image:product.photo_id ? IMAGES_PATH + product.photo_id.split(';')[0].trim() + '.jpg' : '',
    offers:{ '@type':'Offer', price:product.price, priceCurrency:'RUB', availability:product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' }
  };
}

// ============ IMAGES ==========
function gPU(pid, ext) {
  if (!pid || !String(pid).trim()) return null;
  pid = String(pid).trim();
  return IMAGES_PATH + pid + '.' + (ext || 'jpg') + '?v=' + CACHE_VERSION;
}

window.iE = function (img, pid) {
  if (!pid) {
    img.style.display = 'none';
    showPlaceholder(img);
    return;
  }
  var currentSrc = img.src.split('?v=')[0];
  var currentExt = '';
  for (var i = 0; i < IMAGE_FALLBACKS.length; i++) {
    if (currentSrc.endsWith('.' + IMAGE_FALLBACKS[i])) { currentExt = IMAGE_FALLBACKS[i]; break; }
  }
  var nextIdx = currentExt ? IMAGE_FALLBACKS.indexOf(currentExt) + 1 : 0;
  if (nextIdx < IMAGE_FALLBACKS.length) {
    img.src = gPU(pid, IMAGE_FALLBACKS[nextIdx]);
  } else {
    img.style.display = 'none';
    showPlaceholder(img);
  }
};

function showPlaceholder(img) {
  var parent = img.parentNode;
  if (!parent) return;
  if (!parent.querySelector('.img-placeholder')) {
    var placeholder = document.createElement('span');
    placeholder.className = 'img-placeholder';
    placeholder.textContent = '🦍';
    placeholder.setAttribute('aria-hidden', 'true');
    parent.appendChild(placeholder);
  }
}

function showToast(message) {
  if (!D.t) return;
  D.t.textContent = message;
  D.t.classList.add('show');
  setTimeout(function () { D.t.classList.remove('show'); }, 3000);
}

// ============ CLOCKS ==========
function uC() {
  if (D.mTt) D.mTt.textContent = new Intl.DateTimeFormat('ru-RU', { timeZone:'Europe/Moscow', hour:'2-digit', minute:'2-digit', hour12:false }).format(new Date());
  if (D.oT) D.oT.textContent = new Intl.DateTimeFormat('ru-RU', { timeZone:'Asia/Omsk', hour:'2-digit', minute:'2-digit', hour12:false }).format(new Date());
}
uC();
cI = setInterval(uC, 1000);

// ============ HERO EFFECTS ==========
var hero = document.querySelector('.hero');
if (hero && D.gT) {
  hero.addEventListener('mousemove', throttle(function (e) {
    var rect = hero.getBoundingClientRect();
    var x = ((e.clientX - rect.left) / rect.width) - 0.5;
    var y = ((e.clientY - rect.top) / rect.height) - 0.5;
    D.gT.style.transform = 'translate(' + (x * 15) + 'px,' + (y * 15) + 'px)';
  }, 16));
  hero.addEventListener('mouseleave', function () { D.gT.style.transform = 'translate(0,0)'; });
}

function tG() {
  if (!D.gT) return;
  D.gT.classList.add('glitch-active');
  setTimeout(function () { D.gT.classList.remove('glitch-active'); }, 300);
}
if (D.gT) {
  gI = setInterval(tG, 4000);
  D.gT.addEventListener('click', tG);
}

document.addEventListener('visibilitychange', function () {
  if (document.hidden) {
    clearInterval(cI); clearInterval(gI);
  } else {
    uC(); cI = setInterval(uC, 1000);
    if (D.gT) gI = setInterval(tG, 4000);
  }
});

window.addEventListener('scroll', throttle(function () {
  var s = window.pageYOffset || document.documentElement.scrollTop;
  if (D.hBg) D.hBg.style.transform = 'translateY(' + (s * 0.4) + 'px)';
  if (D.hCnt) D.hCnt.style.transform = 'translateY(' + (s * 0.2) + 'px)';
  if (D.mH) D.mH.classList.toggle('scrolled', window.scrollY > 50);
}, 16));

// ============ PARTICLES ==========
if (!isMobile && D.pC) {
  (function () {
    var canvas = D.pC;
    var ctx = canvas.getContext('2d');
    var particles = [];
    var frame;
    function resize() {
      canvas.width = canvas.parentElement.offsetWidth;
      canvas.height = canvas.parentElement.offsetHeight;
    }
    resize();
    window.addEventListener('resize', debounce(resize, 100));
    for (var i = 0; i < 60; i++) {
      particles.push({
        x:Math.random()*canvas.width, y:Math.random()*canvas.height,
        size:Math.random()*2+0.5, speed:Math.random()*0.5+0.2,
        opacity:Math.random()*0.5+0.2
      });
    }
    function animate() {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      particles.forEach(function (particle) {
        particle.y -= particle.speed;
        if (particle.y < -10) particle.y = canvas.height + 10;
        ctx.beginPath(); ctx.arc(particle.x,particle.y,particle.size,0,Math.PI*2);
        ctx.fillStyle='rgba(255,255,255,'+particle.opacity+')'; ctx.fill();
      });
      frame = requestAnimationFrame(animate);
    }
    var observer = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) animate();
      else if (frame) cancelAnimationFrame(frame);
    }, { threshold:0.1 });
    observer.observe(canvas);
  })();
}

// ============ REVEAL ==========
function oC() {
  requestAnimationFrame(function () {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold:0.1, rootMargin:'0px 0px -50px 0px' });
    document.querySelectorAll('.card:not(.revealed)').forEach(function (card) { observer.observe(card); });
  });
}

function rSkeletons() {
  var count = isMobile ? 4 : 6;
  D.cG.replaceChildren();
  for (var i = 0; i < count; i++) {
    var skeleton = document.createElement('div');
    skeleton.className = 'skeleton-card';
    skeleton.innerHTML = '<div class="skeleton-img"></div><div class="skeleton-body"><div class="skeleton-line"></div><div class="skeleton-line short"></div><div class="skeleton-line short"></div><div class="skeleton-line price"></div></div>';
    D.cG.appendChild(skeleton);
  }
}

// ============ CSV ==========
function pL(line) {
  var result = [], value = '', quoted = false;
  for (var i = 0; i < line.length; i++) {
    var ch = line[i];
    if (ch === '"') {
      if (quoted && line[i+1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === ',' && !quoted) {
      result.push(value.trim()); value = '';
    } else value += ch;
  }
  result.push(value.trim());
  return result;
}

function pCSV(csv) {
  var lines = csv.replace(/\r/g,'').trim().split('\n');
  if (lines.length < 2) return [];
  var headers = pL(lines[0]).map(function (h) { return h.toLowerCase(); });
  var colorIndex = headers.indexOf('colors');
  if (colorIndex === -1) colorIndex = headers.indexOf('color');
  if (colorIndex !== -1) headers[colorIndex] = 'color';

  return lines.slice(1).map(function (line) {
    var values = pL(line);
    if (values.length < headers.length) return null;
    var item = {};
    headers.forEach(function (header, index) { item[header] = values[index] || ''; });
    item.price = parseInt(item.price) || 0;
    item.stock = parseInt(item.stock) || 0;
    item.sizes = item.sizes ? item.sizes.split(';').map(function (size) { return size.trim(); }).filter(Boolean) : [];
    item.category = String(item.category || '').toLowerCase();
    if (!item.id || !item.name || isNaN(item.price) || isNaN(item.stock)) return null;
    return item;
  }).filter(Boolean);
}

// ============ SAFE CARD RENDER ==========
function makeElement(tag, className, text) {
  var element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return element;
}

function openCardProduct(card) {
  var id = card.getAttribute('data-product-id');
  var product = P.find(function (item) { return item.id === id; });
  if (product) oM(product, card);
}

function rCat() {
  var filtered;
  if (aC === 'favorites') filtered = P.filter(function (p) { return F.indexOf(p.id) !== -1; });
  else if (aC === 'all') filtered = P.slice();
  else filtered = P.filter(function (p) { return p.category === aC; });

  if (aS) filtered = filtered.filter(function (p) { return p.sizes && p.sizes.indexOf(aS) !== -1; });
  if (aB) filtered = filtered.filter(function (p) { return getBrand(p.name) === aB; });
  if (sQ) filtered = filtered.filter(function (p) {
    var nameMatch = p.name.toLowerCase().indexOf(sQ) !== -1;
    var categoryMatch = CAT_RU[p.category] ? CAT_RU[p.category].indexOf(sQ) !== -1 : false;
    return nameMatch || categoryMatch || p.category.toLowerCase().indexOf(sQ) !== -1;
  });

  var inStock = filtered.filter(function (p) { return p.stock > 0; });
  var soldOut = filtered.filter(function (p) { return p.stock === 0; });

  function applySort(items) {
    if (cSo === 'price-asc') items.sort(function (a,b) { return a.price-b.price; });
    else if (cSo === 'price-desc') items.sort(function (a,b) { return b.price-a.price; });
    else if (cSo === 'popular') items.sort(function (a,b) { return getSoldCount(b.id)-getSoldCount(a.id); });
    else if (cSo === 'newest') items.reverse();
  }
  applySort(inStock); applySort(soldOut);
  filtered = inStock.concat(soldOut);

  D.cG.replaceChildren();
  if (!filtered.length) {
    D.cG.appendChild(makeElement('div','no-products','Товаров пока нет'));
    return;
  }

  filtered.forEach(function (p) {
    var sold = p.stock === 0;
    var low = p.stock > 0 && p.stock <= 3;
    var card = makeElement('div','card' + (sold ? ' sold-out' : ''));
    card.setAttribute('data-product-id', p.id);
    card.setAttribute('role','button');
    card.setAttribute('tabindex','0');
    card.setAttribute('aria-label','Открыть товар: ' + p.name);

    var imageWrap = makeElement('div','card-img');
    var pid = p.photo_id ? p.photo_id.split(';')[0].trim() : '';
    var imageUrl = gPU(pid, IMAGE_FALLBACKS[0]);
    if (imageUrl) {
      var image = document.createElement('img');
      image.src = imageUrl;
      image.alt = p.name;
      image.loading = 'lazy';
      image.addEventListener('error', function () { window.iE(image, pid); });
      imageWrap.appendChild(image);
    } else {
      var placeholder = makeElement('span','img-placeholder','🦍');
      placeholder.setAttribute('aria-hidden','true');
      imageWrap.appendChild(placeholder);
    }

    var tag = makeElement('div','card-tag' + (sold ? ' sold' : ''), sold ? 'SOLD OUT' : (p.tag || ''));
    imageWrap.appendChild(tag);

    var favorite = makeElement('button','favorite-btn' + (F.indexOf(p.id)!==-1?' active':''),(F.indexOf(p.id)!==-1?'❤️':'🤍'));
    favorite.setAttribute('data-id',p.id);
    favorite.setAttribute('aria-label',F.indexOf(p.id)!==-1?'Убрать из избранного':'Добавить в избранное');
    favorite.addEventListener('click', function(e) { e.stopPropagation(); tF(p.id); });
    imageWrap.appendChild(favorite);

    var share = makeElement('button','share-btn','🔗');
    share.setAttribute('data-share-id',p.id);
    share.setAttribute('aria-label','Поделиться товаром');
    share.addEventListener('click', function(e) { shareProductCard(p.id,e); });
    imageWrap.appendChild(share);

    var stock = makeElement('span','stock-badge' + (low?' low':'') + (sold?' out':''),
      sold?'SOLD OUT':(low?'Осталось: '+p.stock+' шт':'В наличии: '+p.stock+' шт'));
    imageWrap.appendChild(stock);

    if (p.price >= 3000) imageWrap.appendChild(makeElement('span','free-delivery-tag','БЕСПЛАТНАЯ ДОСТАВКА'));

    var body = makeElement('div','card-body');
    var title = makeElement('h3','',p.name);
    title.appendChild(makeElement('span','view-counter',' '+getViewCount(p.id)));
    if (p.color) {
      var colorDot = makeElement('span','');
      colorDot.style.display='inline-block'; colorDot.style.width='12px'; colorDot.style.height='12px';
      colorDot.style.borderRadius='50%'; colorDot.style.marginLeft='6px';
      colorDot.style.verticalAlign='middle';
      try { colorDot.style.backgroundColor=p.color; } catch(e) {}
      colorDot.setAttribute('title',p.color);
      title.appendChild(colorDot);
    }
    body.appendChild(title);

    var category = CATS.find(function(c) { return c.id === p.category; });
    body.appendChild(makeElement('p','category',(category ? category.name : '') + ' • ' + getBrand(p.name)));

    if (p.sizes && p.sizes.length) {
      var sizesBlock = makeElement('div','sizes-block');
      sizesBlock.appendChild(makeElement('span','sizes-label','Размеры:'));
      sizesBlock.appendChild(makeElement('span','sizes-values',p.sizes.join(', ')));
      body.appendChild(sizesBlock);
    }
    body.appendChild(makeElement('p','price',p.price.toLocaleString()+' ₽'));
    body.appendChild(makeElement('p','sold-count','🔥 Продано: '+getSoldCount(p.id)+' шт'));

    if (p.price >= 3000) body.appendChild(makeElement('span','free-delivery-badge','🚚 Бесплатная доставка 5Post'));

    var actions = makeElement('div','card-actions');
    var vk = makeElement('a','btn-order btn-order-vk','📱 VK');
    vk.href='https://vk.com/gorillaomsk'; vk.target='_blank'; vk.rel='noopener noreferrer';
    vk.setAttribute('aria-label','Заказать в VK (откроется в новом окне)');
    vk.addEventListener('click',function(e){e.stopPropagation();});
    var tg = makeElement('a','btn-order btn-order-tg','✈️ TG');
    tg.href='https://t.me/gorillaomsk'; tg.target='_blank'; tg.rel='noopener noreferrer';
    tg.setAttribute('aria-label','Заказать в Telegram (откроется в новом окне)');
    tg.addEventListener('click',function(e){e.stopPropagation();});
    actions.append(vk,tg); body.appendChild(actions);

    card.append(imageWrap, body);
    card.addEventListener('click', function(e) {
      if (e.target.closest('.favorite-btn,.btn-order,.share-btn')) return;
      openCardProduct(card);
    });
    card.addEventListener('keydown', function(e) {
      if (e.target !== card) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); openCardProduct(card);
      }
    });
    D.cG.appendChild(card);
  });

  setTimeout(oC,100);
  setTimeout(init3DCards,200);
}

// ============ 3D ==========
function init3DCards() {
  document.querySelectorAll('.card:not(.card-3d)').forEach(function(card) {
    if (!isMobile) {
      var smoke = document.createElement('div');
      smoke.className='card-smoke'; smoke.setAttribute('aria-hidden','true'); card.appendChild(smoke);
    }
    card.classList.add('card-3d');
    if (!isMobile) {
      card.addEventListener('mousemove', throttle(function(e) {
        var rect=card.getBoundingClientRect();
        var x=(e.clientX-rect.left)/rect.width-0.5;
        var y=(e.clientY-rect.top)/rect.height-0.5;
        var rx=y*-8, ry=x*8;
        var image=card.querySelector('.card-img'); var body=card.querySelector('.card-body');
        if(image) image.style.transform='scale(1.05) rotateX('+rx+'deg) rotateY('+ry+'deg)';
        if(body) body.style.transform='rotateX('+rx*.5+'deg) rotateY('+ry*.3+'deg)';
      },16));
      card.addEventListener('mouseleave',function(){
        var image=card.querySelector('.card-img'); var body=card.querySelector('.card-body');
        if(image) image.style.transform='scale(1) rotateX(0deg) rotateY(0deg)';
        if(body) body.style.transform='rotateX(0deg) rotateY(0deg)';
      });
    }
  });
}

// ============ FILTERS ==========
function rSF() {
  if (!D.sFC) return;
  D.sFC.replaceChildren();
  if (aC === 'all' || aC === 'favorites') {
    D.sFC.appendChild(makeElement('span','', 'Выберите категорию'));
    return;
  }
  var set = new Set();
  P.forEach(function(p) {
    if (p.category === aC && p.sizes) p.sizes.forEach(function(size) { set.add(size); });
  });
  var sizes = Array.from(set);
  if (!sizes.length) { D.sFC.appendChild(makeElement('span','', 'Нет размеров')); return; }

  sizes.sort(function(a,b) {
    var an=parseInt(a), bn=parseInt(b);
    if (!isNaN(an)&&!isNaN(bn)) return an-bn;
    return String(a).localeCompare(String(b));
  });
  var group=makeElement('div','size-filter-buttons');
  sizes.forEach(function(size) {
    var button=makeElement('button','size-filter-btn'+(aS===size?' active':''),size);
    button.setAttribute('data-size',size); button.setAttribute('aria-label','Размер '+size);
    button.addEventListener('click',function(){ sSF(size); }); group.appendChild(button);
  });
  D.sFC.appendChild(group);
}
function sSF(size) { aS=aS===size?null:size; rSF(); rMobileSizeFilter(); rCat(); }
function cSF() { aS=null; rSF(); rMobileSizeFilter(); rCat(); }

function rBrandFilter() {
  var brands={};
  P.forEach(function(p){ var brand=getBrand(p.name); brands[brand]=(brands[brand]||0)+1; });
  var keys=Object.keys(brands).sort();

  var desktop=document.getElementById('brandFilterContent');
  if(desktop){
    desktop.replaceChildren();
    keys.forEach(function(brand){
      var label=document.createElement('label'); label.className='brand-check';
      var input=document.createElement('input'); input.type='checkbox'; input.value=brand; input.checked=aB===brand;
      input.addEventListener('change',function(){ aB=input.checked?input.value:null; rBrandFilter(); rCat(); });
      label.append(input,document.createTextNode(' '+brand+' '),makeElement('span','count',brands[brand]));
      desktop.appendChild(label);
    });
  }
  var mobile=document.getElementById('mobileBrandFilterContent');
  if(mobile){
    mobile.replaceChildren();
    keys.forEach(function(brand){
      var label=document.createElement('label'); label.className='brand-check';
      var input=document.createElement('input'); input.type='checkbox'; input.value=brand; input.checked=aB===brand;
      input.addEventListener('change',function(){ aB=input.checked?input.value:null; rBrandFilter(); rCat(); });
      label.append(input,document.createTextNode(' '+brand+' '),makeElement('span','count',brands[brand]));
      mobile.appendChild(label);
    });
  }
}

function rMobileSizeFilter() {
  var container=document.getElementById('mobileSizeFilterContent');
  if(!container) return;
  container.replaceChildren();
  if(aC==='all'||aC==='favorites'){container.appendChild(makeElement('span','', 'Выберите категорию'));return;}
  var set=new Set(); P.forEach(function(p){if(p.category===aC&&p.sizes)p.sizes.forEach(function(s){set.add(s);});});
  var sizes=Array.from(set).sort(function(a,b){var an=parseInt(a),bn=parseInt(b);return !isNaN(an)&&!isNaN(bn)?an-bn:String(a).localeCompare(String(b));});
  if(!sizes.length){container.appendChild(makeElement('span','', 'Нет размеров'));return;}
  sizes.forEach(function(size){
    var button=makeElement('button','size-filter-btn'+(aS===size?' active':''),size);
    button.setAttribute('data-size',size); button.addEventListener('click',function(){sSF(size);}); container.appendChild(button);
  });
}

function clearAllFilters() {
  aS=null;aB=null;sQ='';
  if(D.sI)D.sI.value='';
  if(D.cSB)D.cSB.style.display='none';
  rSF();rBrandFilter();rMobileSizeFilter();rCat();
}

// ============ CATEGORIES ==========
function rC() {
  if(!D.cM)return;
  var h=makeElement('h4','', 'Категории'); D.cM.replaceChildren(); D.cM.appendChild(h);
  CATS.forEach(function(cat){
    var count=cat.id==='all'?P.length:cat.id==='favorites'?F.length:P.filter(function(p){return p.category===cat.id;}).length;
    var button=makeElement('button','category-btn'+(aC===cat.id?' active':''),cat.e+' '+cat.name+' '+count);
    button.setAttribute('data-category',cat.id); button.addEventListener('click',function(){sC(cat.id);}); D.cM.appendChild(button);
  });
}

function rMobCats() {
  if(D.cScr){
    D.cScr.replaceChildren();
    CATS.forEach(function(cat){
      var count=cat.id==='all'?P.length:cat.id==='favorites'?F.length:P.filter(function(p){return p.category===cat.id;}).length;
      var button=makeElement('button','category-btn'+(aC===cat.id?' active':''),cat.e+' '+cat.name+' ('+count+')');
      button.setAttribute('data-category',cat.id); button.addEventListener('click',function(){sC(cat.id);}); D.cScr.appendChild(button);
    });
  }
  var mobileMenu=document.getElementById('mobileCategoriesMenu');
  if(mobileMenu){
    mobileMenu.replaceChildren();
    CATS.forEach(function(cat){
      if(cat.id==='all'||cat.id==='favorites')return;
      var count=P.filter(function(p){return p.category===cat.id;}).length;
      var button=makeElement('button','mobile-category-btn'+(aC===cat.id?' active':''),cat.e+' '+cat.name+' '+count);
      button.setAttribute('data-category',cat.id);
      button.addEventListener('click',function(){closeMenu();sC(cat.id);}); mobileMenu.appendChild(button);
    });
  }
  rMobileSizeFilter();
}

function sC(catId) {
  aC=catId;
  rC();rMobCats();rSF();rBrandFilter();rCat();
  var breadcrumb=document.getElementById('breadcrumbCategory');
  if(breadcrumb){
    if(catId==='all')breadcrumb.textContent='ВСЕ ТОВАРЫ';
    else if(catId==='favorites')breadcrumb.textContent='ИЗБРАННОЕ';
    else { var cat=CATS.find(function(c){return c.id===catId;}); breadcrumb.textContent=cat?cat.name.toUpperCase():catId.toUpperCase(); }
  }
  if(isMobile){var catalog=document.getElementById('catalog');if(catalog)catalog.scrollIntoView({behavior:'smooth'});}
}

function sCat(){cSo=D.sS.value;rCat();}
function sCat2(){sQ=D.sI.value.toLowerCase().trim();if(D.cSB)D.cSB.style.display=sQ?'block':'none';rCat();}
function cS2(){if(D.sI)D.sI.value='';sQ='';if(D.cSB)D.cSB.style.display='none';rCat();}

// ============ FAVORITES ==========
function sF(){sSI('gorillaFavorites',F);}
function tF(id){
  var index=F.indexOf(id);
  if(index!==-1)F.splice(index,1);else F.push(id);
  sF();
  document.querySelectorAll('.favorite-btn[data-id="'+escapeHtml(id)+'"]').forEach(function(button){
    var favorite=F.indexOf(id)!==-1;
    button.textContent=favorite?'❤️':'🤍';
    button.classList.toggle('active',favorite);
  });
  if(cP&&cP.id===id)uMF();
  rC();rMobCats();rCat();
}
function tFFM(){if(cP)tF(cP.id);}
function uMF(){if(!cP||!D.mFv)return;var favorite=F.indexOf(cP.id)!==-1;D.mFv.textContent=favorite?'❤️':'🤍';D.mFv.classList.toggle('active',favorite);}

// ============ GALLERY AND MODAL ==========
function nS(){var slides=document.querySelectorAll('#modalBox .modal-gallery-img');if(!slides.length)return;cS=(cS+1)%slides.length;uG();}
function pS(){var slides=document.querySelectorAll('#modalBox .modal-gallery-img');if(!slides.length)return;cS=(cS-1+slides.length)%slides.length;uG();}
function gTS(index){cS=index;uG();}
function uG(){
  document.querySelectorAll('#modalBox .modal-gallery-img').forEach(function(img,index){img.classList.toggle('active',index===cS);});
  document.querySelectorAll('#modalBox .modal-dot').forEach(function(dot,index){dot.classList.toggle('active',index===cS);});
}
function oL(src){if(!D.lI||!D.lB)return;D.lI.src=src;D.lB.classList.add('active');D.lB.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';}
function cL(){if(!D.lB)return;D.lB.classList.remove('active');D.lB.setAttribute('aria-hidden','true');document.body.style.overflow=D.mO&&D.mO.classList.contains('active')?'hidden':'';}

function getSimilarProducts(product,max) {
  max=max||4;
  var matches=[];
  (MATCH_RULES[product.category]||[]).forEach(function(category){
    P.forEach(function(p){if(p.id!==product.id&&p.category===category&&p.stock>0)matches.push(p);});
  });
  matches.sort(function(){return Math.random()-0.5;});
  return matches.slice(0,max);
}

function renderSimilarProducts(product) {
  if(!D.mSimilar)return;
  D.mSimilar.replaceChildren();
  var matches=getSimilarProducts(product);
  if(!matches.length)return;
  var section=makeElement('div','similar-section');
  section.appendChild(makeElement('div','similar-title','👕 С чем носить'));
  var grid=makeElement('div','similar-grid');
  matches.forEach(function(p){
    var pid=p.photo_id?p.photo_id.split(';')[0].trim():'';
    var item=makeElement('button','similar-item'); item.type='button'; item.setAttribute('aria-label',p.name);
    var image=document.createElement('img'); image.src=gPU(pid,IMAGE_FALLBACKS[0])||''; image.alt=p.name; image.loading='lazy';
    image.addEventListener('error',function(){window.iE(image,pid);});
    item.append(image,makeElement('div','similar-name',p.name),makeElement('div','similar-price',p.price.toLocaleString()+' ₽'));
    item.addEventListener('click',function(){closeModal();setTimeout(function(){oM(p);},100);});
    grid.appendChild(item);
  });
  section.appendChild(grid);D.mSimilar.appendChild(section);
}
window.openModalById=function(id){var product=P.find(function(p){return p.id===id;});if(product)oM(product);};

function oM(product, opener) {
  modalOpener=opener||document.activeElement;
  cP=product;
  sS2=product.sizes&&product.sizes.length===1?product.sizes[0]:null;
  cS=0;incrementView(product.id);

  var pids=product.photo_id?product.photo_id.split(';').map(function(s){return s.trim();}).filter(Boolean):[];
  D.mGC.replaceChildren();
  if(pids.length>1){
    var gallery=makeElement('div','modal-gallery');
    var slides=makeElement('div','modal-gallery-slides');
    pids.forEach(function(pid,index){
      var image=document.createElement('img');image.src=gPU(pid,IMAGE_FALLBACKS[0]);image.className='modal-gallery-img'+(index===0?' active':'');image.loading='lazy';image.alt=product.name;
      image.addEventListener('error',function(){window.iE(image,pid);});
      image.addEventListener('click',function(){oL(image.src.split('?v=')[0]);}); slides.appendChild(image);
    });
    var dots=makeElement('div','modal-gallery-dots');
    pids.forEach(function(_,index){var dot=makeElement('span','modal-dot'+(index===0?' active':''));dot.setAttribute('data-slide',index);dot.setAttribute('role','button');dot.setAttribute('tabindex','0');dot.setAttribute('aria-label','Фото '+(index+1));dot.addEventListener('click',function(){gTS(index);});dot.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventEvent();gTS(index);}});dots.appendChild(dot);});
    var prev=makeElement('button','modal-gallery-prev','‹');prev.setAttribute('aria-label','Предыдущее фото');prev.addEventListener('click',pS);
    var next=makeElement('button','modal-gallery-next','›');next.setAttribute('aria-label','Следующее фото');next.addEventListener('click',nS);
    gallery.append(slides,dots,prev,next);D.mGC.appendChild(gallery);
  }else if(pids.length===1){
    var image=document.createElement('img');image.className='modal-img';image.src=gPU(pids[0],IMAGE_FALLBACKS[0]);image.loading='lazy';image.alt=product.name;image.style.width='100%';image.style.height='450px';image.style.objectFit='contain';image.style.borderRadius='8px';image.style.marginBottom='15px';image.style.background='#080808';image.style.cursor='zoom-in';
    image.addEventListener('error',function(){window.iE(image,pids[0]);});image.addEventListener('click',function(){oL(image.src.split('?v=')[0]);});D.mGC.appendChild(image);
  }else D.mGC.appendChild(makeElement('span','', '🦍'));

  D.mT.textContent=product.name;
  D.mP.textContent=product.price.toLocaleString()+' ₽';
  D.mC.replaceChildren();
  if(product.color){D.mC.appendChild(document.createTextNode('Цвет: '));var dot=makeElement('span','');dot.style.display='inline-block';dot.style.width='16px';dot.style.height='16px';dot.style.borderRadius='50%';dot.style.verticalAlign='middle';dot.style.marginRight='4px';try{dot.style.backgroundColor=product.color;}catch(e){}D.mC.append(dot,document.createTextNode(' '+product.color));}
  D.mD.textContent=product.description||'';
  D.mSt.textContent=product.stock>0?'В наличии: '+product.stock+' шт • Продано: '+getSoldCount(product.id)+' шт':'Нет в наличии';
  uMF();

  D.mSz.replaceChildren();
  if(product.sizes&&product.sizes.length){
    product.sizes.forEach(function(size){
      var button=makeElement('button','size-btn'+(size===sS2?' selected':''),size);
      button.setAttribute('aria-label','Размер '+size);button.setAttribute('role','radio');button.setAttribute('aria-checked',size===sS2?'true':'false');
      button.addEventListener('click',function(){D.mSz.querySelectorAll('.size-btn').forEach(function(b){b.classList.remove('selected');b.setAttribute('aria-checked','false');});button.classList.add('selected');button.setAttribute('aria-checked','true');sS2=size;});D.mSz.appendChild(button);
    });
  }else D.mSz.appendChild(makeElement('span','', 'Без размеров'));

  renderSimilarProducts(product);
  D.mO.classList.add('active');D.mO.setAttribute('aria-hidden','false');D.mO.setAttribute('aria-modal','true');D.mO.setAttribute('aria-labelledby','modalTitle');
  if(D.mB)D.mB.setAttribute('tabindex','-1');
  document.body.style.overflow='hidden';

  var schema=generateProductSchema(product);var old=document.getElementById('productSchema');if(old)old.remove();
  var newScript=document.createElement('script');newScript.type='application/ld+json';newScript.id='productSchema';newScript.textContent=JSON.stringify(schema);document.head.appendChild(newScript);

  setTimeout(function(){if(D.mCl)D.mCl.focus();},0);
}

function closeModal(){
  if(!D.mO)return;
  D.mO.classList.remove('active');D.mO.setAttribute('aria-hidden','true');document.body.style.overflow='';cP=null;
  if(modalOpener&&modalOpener.isConnected)modalOpener.focus();modalOpener=null;
}

function trapModalFocus(e){
  if(e.key!=='Tab'||!D.mO||!D.mO.classList.contains('active'))return;
 var focusable = Array.prototype.slice.call(
  D.mO.querySelectorAll(
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
  )
);
  if(!focusable.length){e.preventDefault();if(D.mB)D.mB.focus();return;}
  var first=focusable[0],last=focusable[focusable.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
}

// ============ LOAD ==========
async function lP() {
  rSkeletons();
  try {
    var response=await fetch(CSV_URL);
    if(!response.ok)throw new Error('HTTP '+response.status);
    P=pCSV(await response.text());
    rC();rSF();rBrandFilter();rCat();rMobCats();
    setTimeout(oC,100);setTimeout(init3DCards,300);

    var productId=new URLSearchParams(window.location.search).get('product');
    if(productId){var sharedProduct=P.find(function(p){return String(p.id)==String(productId);});if(sharedProduct)oM(sharedProduct);}
  }catch(e){
    D.cG.replaceChildren();D.cG.appendChild(makeElement('div','no-products','⚠️ Не удалось загрузить товары'));
  }
}

// ============ BIND ==========
function bE(){
  if(D.sI)D.sI.addEventListener('input',debounce(sCat2,150));
  if(D.cSB)D.cSB.addEventListener('click',cS2);
  if(D.sS)D.sS.addEventListener('change',sCat);
  if(D.sFR)D.sFR.addEventListener('click',cSF);
  if(D.mCl)D.mCl.addEventListener('click',closeModal);
  if(D.mO)D.mO.addEventListener('click',function(e){if(e.target===D.mO)closeModal();});
  if(D.mFv)D.mFv.addEventListener('click',tFFM);
  if(D.lB)D.lB.addEventListener('click',cL);
  if(D.lCl)D.lCl.addEventListener('click',cL);
  if(D.lI)D.lI.addEventListener('click',function(e){e.stopPropagation();});
  if(D.sT)D.sT.addEventListener('click',function(e){e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});});
  if(D.lI2)D.lI2.addEventListener('error',function(){this.style.display='none';});
  if(D.mSB)D.mSB.addEventListener('click',shareProduct);

  var brandHeader=document.getElementById('brandFilterHeader');var brandFilter=document.getElementById('brandFilter');
  if(brandHeader&&brandFilter)brandHeader.addEventListener('click',function(){brandFilter.classList.toggle('open');});

  var mobileFiltersToggle=document.getElementById('mobileFiltersToggle');var mobileFiltersPanel=document.getElementById('mobileFiltersPanel');
  if(mobileFiltersToggle&&mobileFiltersPanel)mobileFiltersToggle.addEventListener('click',function(){mobileFiltersPanel.classList.toggle('active');});
  var clearAll=document.getElementById('clearAllFilters');if(clearAll)clearAll.addEventListener('click',clearAllFilters);
  var mobileClearAll=document.getElementById('mobileClearAllFilters');
  if(mobileClearAll)mobileClearAll.addEventListener('click',function(){clearAllFilters();if(mobileFiltersPanel)mobileFiltersPanel.classList.remove('active');});

  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'){
      cL();
      if(D.mO&&D.mO.classList.contains('active'))closeModal();
    }
  });
  document.addEventListener('keydown',trapModalFocus);
}

bE();
lP();
})();
