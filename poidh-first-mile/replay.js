const slider = document.querySelector('input');
const cutoffs = ['2026-10-30T21:00Z','2026-12-29T07:59Z'].map(Date.parse);
const format = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
function update(){
  const t = Date.UTC(2026,9,29 + slider.valueAsNumber,6,16,30);
  const date = format.format(t) + ' at 06:16 UTC';
  document.querySelector('output').textContent = date;
  slider.setAttribute('aria-valuetext',date);
  document.querySelectorAll('article').forEach((article,i)=>{
    const early = t < cutoffs[i];
    article.className = early ? 'early' : 'late';
    article.querySelector('span').textContent = early ? 'In time' : 'Too late';
  });
}
slider.addEventListener('input',update);
document.querySelector('button').onclick=()=>{slider.value=slider.defaultValue;update()};
update();
document.querySelector('#controls').hidden=false;
