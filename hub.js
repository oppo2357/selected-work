// 映像の作例は、PCでポインターを載せている間だけ無音で再生する。載せるまで動画は読み込まない。
if (matchMedia('(hover:hover) and (pointer:fine)').matches
    && !matchMedia('(prefers-reduced-motion:reduce)').matches
    && !navigator.connection?.saveData) {
  for (const work of document.querySelectorAll('.work[data-clip]')) {
    let video;
    work.addEventListener('pointerenter', () => {
      video = document.createElement('video');
      Object.assign(video, { muted: true, loop: true, playsInline: true, src: work.dataset.clip });
      video.setAttribute('aria-hidden', 'true');
      video.addEventListener('playing', event => event.target.classList.add('on'), { once: true });
      work.querySelector('.shot').append(video);
      video.play().catch(() => {});
    });
    work.addEventListener('pointerleave', () => {
      if (!video) return;
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.remove();
      video = null;
    });
  }
}
