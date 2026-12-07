{
  const video = document.getElementById('studio-video');
  const cover = document.getElementById('studio-video-play');
  const callout = document.getElementById('studio-video-callout');
  if (video) {
    // Set the starting speed; viewers can still choose a different native speed.
    const setStartingSpeed = () => {
      video.defaultPlaybackRate = 1.2;
      video.playbackRate = 1.2;
    };
    setStartingSpeed();
    video.addEventListener('loadedmetadata', setStartingSpeed, {once: true});

    if (cover) {
      cover.hidden = false;
      video.controls = false;
    }
    const playVideo = event => {
      event.preventDefault();
      video.controls = true;
      video.focus({preventScroll: true});
      if (cover) cover.hidden = true;
      video.play().catch(() => {}); // Keep native controls available if playback fails.
    };
    if (cover) cover.addEventListener('click', playVideo);
    if (callout) callout.addEventListener('click', playVideo);
    video.addEventListener('play', () => {
      video.controls = true;
      if (cover) cover.hidden = true;
    });
  }
}
