'use strict';
/* FORMAL PORTFOLIO: a CV. The only script it needs is the language switch. */
{
const page = $('formal'), words = all('[data-ar]', page);
let ar = store.get('saeed_lang') === 'ar';
words.forEach(n => { n.dataset.en = n.textContent; });
function draw() {
  page.lang = ar ? 'ar' : 'en'; page.dir = ar ? 'rtl' : 'ltr';
  words.forEach(n => { n.textContent = ar ? n.dataset.ar : n.dataset.en; });
  $('lang').textContent = ar ? 'English' : 'العربية'; $('lang').lang = ar ? 'en' : 'ar';
}
$('lang').addEventListener('click', () => { ar = !ar; store.set('saeed_lang', ar ? 'ar' : 'en'); draw(); });
draw();
}
