// The gallery remains a set of ordinary image links when JavaScript is unavailable.
(() => {
  'use strict';
  const links = [...document.querySelectorAll('[data-lightbox]')];
  const dialog = document.getElementById('lightbox');
  if (!dialog || typeof dialog.showModal !== 'function' || !links.length) return;

  const image = document.getElementById('photo-image');
  const title = document.getElementById('photo-title');
  const caption = document.getElementById('photo-caption');
  const counter = document.getElementById('photo-count');
  const sceneLink = document.getElementById('photo-view');
  const closeButton = document.getElementById('photo-close');
  let index = 0;
  let opener = null;
  let previousOverflow = '';

  function show(next) {
    index = (next + links.length) % links.length;
    const link = links[index];
    const thumbnail = link.querySelector('img');
    image.src = link.href;
    image.alt = thumbnail ? thumbnail.alt : link.dataset.title;
    title.textContent = link.dataset.title;
    caption.textContent = link.dataset.description;
    counter.textContent = `${index + 1} / ${links.length}`;
    sceneLink.href = link.dataset.view;
    sceneLink.setAttribute('aria-label', `从${link.dataset.title}进入三维校园`);
  }

  links.forEach((link, photoIndex) => {
    link.addEventListener('click', event => {
      // Modified clicks retain the browser's native open/download behavior.
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      show(photoIndex);
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      dialog.showModal();
      closeButton.focus({preventScroll:true});
    });
  });

  closeButton.addEventListener('click', () => dialog.close());
  document.getElementById('photo-previous').addEventListener('click', () => show(index - 1));
  document.getElementById('photo-next').addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Tab') {
      const controls = [...dialog.querySelectorAll('button:not([disabled]), a[href]')];
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      show(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      show(index + 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      show(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      show(links.length - 1);
    }
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    if (opener?.isConnected) opener.focus({preventScroll:true});
  });
})();
