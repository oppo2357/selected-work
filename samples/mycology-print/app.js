(function(){
  var d=document,$=function(i){return d.getElementById(i)};
  d.documentElement.classList.add('js');
  var tabs=[].slice.call(d.querySelectorAll('[role=tab]')),panels=[].slice.call(d.querySelectorAll('[role=tabpanel]'));
  function pick(n,focus){tabs.forEach(function(t,i){var s=i===n;t.setAttribute('aria-selected',s);t.tabIndex=s?0:-1;panels[i].classList.toggle('on',s)});
    if(focus)tabs[n].focus()}
  tabs.forEach(function(t,i){
    t.addEventListener('click',function(){pick(i)});
    t.addEventListener('keydown',function(e){var k={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
      if(k){e.preventDefault();pick((i+k+tabs.length)%tabs.length,true)}
      if(e.key==='Home'){e.preventDefault();pick(0,true)} if(e.key==='End'){e.preventDefault();pick(tabs.length-1,true)}});
  });
  pick(0);
  var wrap=d.querySelector('.wrap'),proof=d.querySelector('.proof figure');
  function bind(box,el){function f(){el.classList.toggle('on',box.checked)}box.addEventListener('change',f);f()}
  bind($('guides'),wrap);bind($('tile'),proof);
  function way(v){$('gar').src='./images/garments-'+v+'.webp';$('gar').alt='Placement preview: hoodie in the '+v+' ground beside the embroidered cap';
    $('rep').src='./images/repeat-2x2-'+v+'.webp';$('rep').alt='The tile repeated two by two in the '+v+' ground';$('corner').src='./images/join-'+v+'.webp';$('open2').href='./images/repeat-2x2-'+v+'.webp'}
  d.querySelectorAll('input[name=way]').forEach(function(r){r.addEventListener('change',function(){way(r.value)});if(r.checked&&r.value!=='spruce')way(r.value)});
})();
