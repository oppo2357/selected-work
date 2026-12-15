const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(index, focus) {
  tabs.forEach((button, i) => {
    const current = i === index;
    button.setAttribute('aria-selected', String(current));
    button.tabIndex = current ? 0 : -1;
    document.getElementById(button.getAttribute('aria-controls')).hidden = !current;
  });
  if (focus) tabs[index].focus({preventScroll:true});
}
tabs.forEach((button, index) => {
  button.addEventListener('click', () => selectTab(index, false));
  button.addEventListener('keydown', event => {
    const positions = {ArrowLeft:(index + tabs.length - 1) % tabs.length, ArrowRight:(index + 1) % tabs.length, Home:0, End:tabs.length - 1};
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    selectTab(positions[event.key], true);
  });
});
selectTab(0, false);
document.documentElement.classList.add('ready');

const viewer = document.getElementById('viewer');
if (viewer.showModal) {
  const preview = viewer.querySelector('img');
  const canvas = viewer.querySelector('.enlarged');
  document.querySelectorAll('.shot').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const source = link.querySelector('img');
      preview.src = source.src;
      preview.alt = source.alt;
      viewer.querySelector('strong').textContent = link.closest('figure').querySelector('b').textContent + ' · ' + source.naturalWidth + ' × ' + source.naturalHeight;
      viewer.showModal();
      canvas.scrollTop = canvas.scrollLeft = 0;
    });
  });
  viewer.querySelector('button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
}
