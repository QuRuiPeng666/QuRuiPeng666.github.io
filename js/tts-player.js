/*
 * 博客朗读播放器
 *
 * 文章页加载时探测 /audio/<文章名>.mp3。存在就在页面底部显示一条播放条，
 * 使用浏览器原生播放器，自带可拖动的时间进度条；不存在则什么都不显示。
 * 音频由 publish/tts.js（Fish Audio S3 Pro）提前生成。
 */
(function () {
  'use strict';

  var ICON =
    '<svg class="tts-icon" viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">' +
    '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>' +
    '</svg>';

  var STYLE = [
    '#tts-player{position:fixed;left:0;right:76px;bottom:16px;margin:0 auto;max-width:760px;z-index:150;',
    'display:flex;align-items:center;gap:10px;padding:8px 12px 8px 16px;border-radius:12px;',
    'background:var(--card-bg);color:var(--font-color);box-shadow:var(--card-box-shadow)}',
    '#tts-player .tts-label{flex:none;display:flex;align-items:center;gap:6px;font-size:14px;font-weight:600;white-space:nowrap}',
    '#tts-player .tts-icon{opacity:.7}',
    '#tts-player audio{flex:1;min-width:0;height:36px}',
    '#tts-player .tts-close{flex:none;width:28px;height:28px;border:0;border-radius:50%;background:transparent;',
    'color:var(--font-color);font-size:20px;line-height:1;cursor:pointer;opacity:.6}',
    '#tts-player .tts-close:hover{opacity:1;background:var(--btn-bg)}',
    "html[data-theme='dark'] #tts-player audio{color-scheme:dark}",
    'body.has-tts-player{padding-bottom:80px}',
    '@media (max-width:768px){#tts-player{right:64px;left:12px;bottom:16px;padding:6px 8px 6px 12px}',
    '#tts-player .tts-label{display:none}body.has-tts-player{padding-bottom:72px}}'
  ].join('');

  // 文章链接 /2026/12/27/文章名/ 的最后一段就是音频文件名
  function slugFromLocation() {
    var seg = location.pathname.replace(/\/+$/, '').split('/').pop() || 'index';
    try {
      seg = decodeURIComponent(seg);
    } catch (e) {
      /* 地址编码异常时按原样使用 */
    }
    return seg.replace(/\.html?$/i, '');
  }

  function mount(audio, slug) {
    if (document.getElementById('tts-player')) return;

    if (!document.getElementById('tts-style')) {
      var style = document.createElement('style');
      style.id = 'tts-style';
      style.textContent = STYLE;
      document.head.appendChild(style);
    }

    var box = document.createElement('div');
    box.id = 'tts-player';
    box.setAttribute('data-slug', slug);
    box.innerHTML = '<span class="tts-label">' + ICON + '朗读全文</span>';

    audio.controls = true;
    audio.setAttribute('aria-label', '朗读全文');
    box.appendChild(audio);

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'tts-close';
    close.title = '收起';
    close.setAttribute('aria-label', '收起朗读条');
    close.textContent = '\u00d7';
    close.addEventListener('click', function () {
      audio.pause();
      box.remove();
      document.body.classList.remove('has-tts-player');
    });
    box.appendChild(close);

    document.body.appendChild(box);
    document.body.classList.add('has-tts-player');
  }

  function unmount() {
    var box = document.getElementById('tts-player');
    if (!box) return;
    box.querySelector('audio').pause();
    box.remove();
    document.body.classList.remove('has-tts-player');
  }

  function init() {
    var isPost = Boolean(document.querySelector('#article-container.post-content'));
    var slug = isPost ? slugFromLocation() : null;

    // 开启主题的 pjax 后切换页面不会刷新，换了文章就先撤掉上一篇的播放条
    var box = document.getElementById('tts-player');
    if (box && box.getAttribute('data-slug') !== String(slug)) unmount();
    if (!isPost || document.getElementById('tts-player')) return;

    var audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.src = '/audio/' + encodeURIComponent(slug) + '.mp3';
    audio.addEventListener(
      'loadedmetadata',
      function () {
        if (isFinite(audio.duration) && audio.duration > 0) mount(audio, slug);
      },
      { once: true }
    );
    // 加载失败（没有这篇的音频）时不做任何处理
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  document.addEventListener('pjax:complete', init);
})();
