export function setupMusic(button, audio, storage) {
  const preference = 'rider-notes.music';
  let enabled = true, started = false, failed = false, suspended = false;
  try { enabled = storage?.getItem(preference) !== 'off'; } catch {}

  function indicate() {
    button.setAttribute('aria-pressed', String(enabled));
    button.dataset.playing = String(!audio.paused);
    button.title = failed ? '配乐暂时无法播放，点击重试' : enabled ? '关闭背景音乐' : '开启背景音乐';
  }
  function play() {
    if (!enabled || suspended || document.hidden || !started || !audio.paused) return;
    if (!audio.getAttribute('src')) audio.src = '/audio/background-lofis.m4a';
    audio.play().catch(error => {
      if (error.name === 'AbortError') return;
      failed = true;
      indicate();
    });
  }
  function firstAction(e) {
    if (e.target.closest?.('#music-toggle') || (e.type === 'keydown' && e.key === 'Tab')) return;
    started = true;
    if (failed && audio.error) return;
    play();
  }
  function onPlaying() {
    failed = false;
    document.removeEventListener('click', firstAction, true);
    document.removeEventListener('keydown', firstAction, true);
    indicate();
  }
  button.addEventListener('click', () => {
    started = true;
    if (failed && enabled) {
      failed = false;
      if (audio.error) audio.load();
    } else enabled = !enabled;
    try { storage?.setItem(preference, enabled ? 'on' : 'off'); } catch {}
    if (enabled) play(); else audio.pause();
    indicate();
  });
  document.addEventListener('click', firstAction, true);
  document.addEventListener('keydown', firstAction, true);
  audio.addEventListener('playing', onPlaying);
  audio.addEventListener('pause', indicate);
  audio.addEventListener('error', () => {failed = true; indicate();});
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.pause(); else play(); });
  window.addEventListener('pagehide', () => audio.pause());
  window.addEventListener('pageshow', play);
  indicate();
  return function suspend(value) {
    suspended = value;
    if (suspended) audio.pause(); else play();
  };
}
