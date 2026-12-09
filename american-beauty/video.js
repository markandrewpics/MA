{
  const video = document.getElementById('studio-video');
  const cover = document.getElementById('studio-video-play');
  const callout = document.getElementById('studio-video-callout');
  if (video) {
    if (cover) {
      cover.hidden = false;
      video.controls = false;
    }
    const playVideo = event => {
      event.preventDefault();
      video.controls = true;
      video.focus({preventScroll: true});
      if (cover) cover.hidden = true;
      video.play().catch(() => {
        video.dispatchEvent(new Event('mab:video-play-failed'));
        if (cover && video.paused) cover.hidden = false;
      }); // Native controls and the cover remain available for retry.
    };
    if (cover) cover.addEventListener('click', playVideo);
    if (callout) callout.addEventListener('click', playVideo);
    video.addEventListener('play', () => {
      video.controls = true;
      if (cover) cover.hidden = true;
    });
  }
}
