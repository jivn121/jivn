/* JIVN Buy Now / Today's Rate: product panel + delivery PIN rules.
   Online sale only to the 12 service states (PIN 70xxxx-85xxxx, not 744xxx Andaman).
   Gati/VRL packs may ask for a delivery quote outside them. */
(function () {
  var WA = 'https://wa.me/916289484269?text=';
  var S = window.jivnStrings || {};

  function pinState(pin) {
    if (!/^[1-9][0-9]{5}$/.test(pin)) return { valid: false };
    var a = parseInt(pin.slice(0, 2), 10), b = parseInt(pin.slice(0, 3), 10);
    var inZone = a >= 70 && a <= 85 && b !== 744;
    var st = '';
    if (b === 737) st = 'Sikkim';
    else if (a >= 70 && a <= 74) st = 'West Bengal';
    else if (a >= 75 && a <= 77) st = 'Odisha';
    else if (a === 78) st = 'Assam';
    else if (b >= 790 && b <= 792) st = 'Arunachal Pradesh';
    else if (b === 793 || b === 794) st = 'Meghalaya';
    else if (b === 795) st = 'Manipur';
    else if (b === 796) st = 'Mizoram';
    else if (b === 797 || b === 798) st = 'Nagaland';
    else if (b === 799) st = 'Tripura';
    else if (a >= 80 && a <= 85) st = 'Bihar / Jharkhand';
    return { valid: true, inZone: inZone, state: st };
  }
  window.jivnPinState = pinState;

  function money(paise) {
    return '₹' + (paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }
  window.jivnMoneyFmt = money;

  function waLink(text, src, tok) {
    return WA + encodeURIComponent(text + '\n\nSource: ' + src + '\nToken: ' + tok);
  }
  window.jivnWaLink = waLink;

  function savedPin() { try { return localStorage.getItem('jivnPin') || ''; } catch (e) { return ''; } }
  function savePin(p) { try { localStorage.setItem('jivnPin', p); } catch (e) {} }

  function qtyInput(panel) {
    var sid = panel.id.replace('JivnMode-', '');
    return document.getElementById('Quantity-' + sid);
  }
  function qty(panel) {
    var i = qtyInput(panel), step = parseInt(panel.dataset.step || '1', 10);
    var q = i ? parseInt(i.value, 10) || step : step;
    if (q < step) q = step;
    if (q % step) q = Math.ceil(q / step) * step;
    return q;
  }

  function setupQty(panel) {
    var i = qtyInput(panel);
    if (!i) return;
    var step = parseInt(panel.dataset.step || '1', 10);
    i.min = step; i.step = step;
    i.dataset.min = step; i.dataset.step = step;
    if ((parseInt(i.value, 10) || 0) < step || (parseInt(i.value, 10) % step)) i.value = Math.max(step, Math.ceil((parseInt(i.value, 10) || step) / step) * step);
  }

  function setAddLabel(panel) {
    var sid = panel.id.replace('JivnMode-', '');
    var b = document.getElementById('ProductSubmitButton-' + sid);
    var span = b && b.querySelector('span');
    if (b) { b.classList.toggle('button--secondary', panel.dataset.mode === 'buy'); b.classList.toggle('button--primary', panel.dataset.mode !== 'buy'); }
    if (span && !b.disabled) span.textContent = panel.dataset.mode === 'buy' ? (S.addBuy || 'Add to basket') : (S.addRate || 'Add to Enquiry Basket');
  }

  function update(panel) {
    var q = qty(panel), price = parseInt(panel.dataset.price, 10) || 0;
    var pinEl = panel.querySelector('.jivn-pin__input');
    var pin = pinEl ? pinEl.value.trim() : '';
    var handle = location.pathname.split('/products/')[1] || '';
    handle = handle.split(/[/?#]/)[0];
    var src = 'jivn.in/products/' + handle, tok = 'IN-KRETA-' + handle.toUpperCase();

    if (panel.dataset.mode !== 'buy') {
      var t = 'Namaste JIVN, mujhe ' + panel.dataset.product + (panel.dataset.pack !== panel.dataset.product ? ' (' + panel.dataset.pack + ')' : '') +
        ' ka aaj ka rate chahiye.\nSKU: ' + (panel.dataset.sku || 'Not listed') + '\nMeri quantity: ' + q + ' pack(s)' +
        (pin ? '\nDelivery PIN: ' + pin : '');
      var rb = panel.querySelector('.jivn-rate-btn');
      if (rb) rb.href = waLink(t, src, tok);
      return;
    }

    var total = price * q, min = parseInt(panel.dataset.minOrder, 10) || 1000000;
    panel.querySelector('.jivn-total__value').textContent = money(total);
    panel.querySelector('.jivn-total__fill').style.width = Math.min(100, Math.round((total / min) * 100)) + '%';
    panel.querySelector('.jivn-total__msg').textContent = total >= min
      ? (S.minMet || 'Minimum order met.')
      : (S.minShort || 'Add {amt} more (this or other Buy Now items) to reach the {min} minimum.').replace('{amt}', money(min - total)).replace('{min}', money(min));

    var status = panel.querySelector('.jivn-pin__status');
    var buy = panel.querySelector('.jivn-buy-btn');
    var alt = panel.querySelector('.jivn-alt-btn');
    var gati = panel.dataset.gati === 'true';
    var ok = false;
    alt.hidden = true;
    status.className = 'jivn-pin__status';
    if (panel.dataset.available !== 'true') {
      status.textContent = S.soldOut || 'This pack is not available right now.';
    } else if (!pin) {
      status.textContent = S.pinAsk || 'Enter your delivery PIN to check delivery.';
      ok = true; // asked again on Buy Now
    } else {
      var p = pinState(pin);
      if (!p.valid) {
        status.textContent = S.pinInvalid || 'Please enter a valid 6-digit PIN code.';
        status.classList.add('is-bad');
      } else if (p.inZone) {
        status.textContent = (S.pinOk || 'We deliver to {state}. Freight is extra, at actual cost.').replace('{state}', p.state || 'your area');
        status.classList.add('is-ok');
        ok = true;
      } else if (gati) {
        status.textContent = S.pinGati || 'Outside our regular delivery area. We can send this by Gati or VRL: ask for a delivery quote.';
        status.classList.add('is-warn');
        alt.hidden = false;
        alt.textContent = S.gatiBtn || 'Ask Gati/VRL delivery quote on WhatsApp';
        alt.href = waLink('Namaste JIVN, mujhe ' + panel.dataset.product + ' (' + panel.dataset.pack + ') chahiye, Gati/VRL se.\nSKU: ' + (panel.dataset.sku || '') + '\nQuantity: ' + q + ' pack(s)\nDelivery PIN: ' + pin + '\nKripya freight quote bhejiye.', src, tok);
      } else {
        status.textContent = S.pinOut || 'Online orders deliver only to West Bengal, Odisha, Bihar, Jharkhand and the North-East. Chat with us for other places.';
        status.classList.add('is-bad');
        alt.hidden = false;
        alt.textContent = S.chatBtn || 'Chat with sales on WhatsApp';
        alt.href = waLink('Namaste JIVN, ' + panel.dataset.product + ' (' + panel.dataset.pack + ') ke liye baat karni hai.\nDelivery PIN: ' + pin, src, tok);
      }
    }
    buy.disabled = !ok;
  }

  function init(panel) {
    if (!panel) return;
    var pinEl = panel.querySelector('.jivn-pin__input');
    if (pinEl && !pinEl.value) pinEl.value = savedPin();
    setupQty(panel);
    setAddLabel(panel);
    update(panel);
  }

  document.addEventListener('input', function (e) {
    var panel = e.target.closest && e.target.closest('.jivn-panel');
    if (panel && e.target.classList.contains('jivn-pin__input')) {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
      if (e.target.value.length === 6 || e.target.value.length === 0) savePin(e.target.value);
      update(panel);
    }
  });
  document.addEventListener('change', function (e) {
    if (e.target.classList && e.target.classList.contains('quantity__input')) {
      var sid = (e.target.id || '').replace('Quantity-', '');
      var panel = document.getElementById('JivnMode-' + sid);
      if (panel) { setupQty(panel); update(panel); }
    }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.jivn-pin__btn, .jivn-buy-btn, .quantity__button');
    if (!t) return;
    var panel;
    if (t.classList.contains('quantity__button')) {
      var qi = t.closest('quantity-input');
      var inp = qi && qi.querySelector('.quantity__input');
      panel = inp && document.getElementById('JivnMode-' + inp.id.replace('Quantity-', ''));
      if (panel) setTimeout(function () { update(panel); }, 0);
      return;
    }
    panel = t.closest('.jivn-panel');
    if (t.classList.contains('jivn-pin__btn')) { update(panel); return; }
    // Buy Now
    var pinEl = panel.querySelector('.jivn-pin__input');
    var p = pinState(pinEl.value.trim());
    if (!p.valid) { update(panel); pinEl.focus(); panel.querySelector('.jivn-pin__status').textContent = S.pinAsk || 'Enter your delivery PIN to check delivery.'; return; }
    if (!p.inZone) { update(panel); return; }
    savePin(pinEl.value.trim());
    t.disabled = true; t.textContent = S.adding || 'Adding…';
    fetch((window.routes && window.routes.cart_add_url ? window.routes.cart_add_url : '/cart/add') + '.js', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ items: [{ id: parseInt(panel.dataset.variantId, 10), quantity: qty(panel) }] })
    }).then(function (r) { if (!r.ok) throw new Error(r.status); location.assign((window.routes && window.routes.cart_url) || '/cart'); })
      .catch(function () { t.disabled = false; t.textContent = S.buyNow || 'Buy Now'; alert(S.addFail || 'Could not add to basket. Please try again.'); });
  });

  function initAll() { document.querySelectorAll('.jivn-panel').forEach(init); }
  document.addEventListener('DOMContentLoaded', function () {
    initAll();
    if (typeof subscribe === 'function' && typeof PUB_SUB_EVENTS !== 'undefined') {
      subscribe(PUB_SUB_EVENTS.variantChange, function (ev) {
        var sid = ev.data.sectionId;
        var fresh = ev.data.html && ev.data.html.getElementById('JivnMode-' + sid);
        var cur = document.getElementById('JivnMode-' + sid);
        if (!fresh || !cur) return;
        var pin = (cur.querySelector('.jivn-pin__input') || {}).value;
        cur.replaceWith(fresh);
        var pi = fresh.querySelector('.jivn-pin__input');
        if (pi && pin) pi.value = pin;
        init(fresh);
      });
    }
  });
})();

/* Copy buttons in the How to pay block */
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.jivn-pay__copybtn');
  if (!b) return;
  var t = b.getAttribute('data-copy') || '';
  var done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1500); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done);
  else { var i = document.createElement('input'); i.value = t; document.body.appendChild(i); i.select(); try { document.execCommand('copy'); } catch (x) {} i.remove(); done(); }
});
