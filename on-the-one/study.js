'use strict';

const film = document.querySelector('#film');
const angles = document.querySelector('.angles');
const steps = document.querySelector('.steps');
const counter = steps.querySelector('output');
const notice = document.querySelector('#notice');
const resume = document.querySelector('#resume');
const start = document.querySelector('#start');
const action = document.querySelector('#action');
const cameras = [...angles.querySelectorAll('button')];
const fps = 24;
const lastFrame = 10 * fps - 1;
let pendingFrame = null;
let lastShown = -1;
let presented = null;
let inspectionFrame = null;
let activePose;

// With scripting off each pose is an ordinary link to the wide still.
const poses = [...document.querySelectorAll('.poses a')].map(link => {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.frame = link.dataset.frame;
  button.setAttribute('aria-controls', 'film');
  button.setAttribute('aria-label', 'Pause at ' + link.querySelector('span').textContent.trim().replace(/(\d+)$/, 'frame $1'));
  button.append(...link.childNodes);
  link.replaceWith(button);
  button.addEventListener('click', () => {
    seek(Number(button.dataset.frame));
    if (film.getBoundingClientRect().top < 0) film.scrollIntoView({ block: 'nearest' });
  });
  return button;
});

function currentFrame() {
  // Allow for microsecond rounding at exact 1/24 second boundaries.
  return pendingFrame ?? inspectionFrame ?? presented ?? Math.min(lastFrame, Math.floor(film.currentTime * fps + .0001));
}

function update() {
  const frame = currentFrame();
  if (lastShown !== frame) {
    lastShown = frame;
    counter.textContent = String(frame).padStart(3, '0');
  }
  const pose = film.paused ? poses.find(button => Number(button.dataset.frame) === frame) : undefined;
  if (activePose === pose) return;
  activePose?.removeAttribute('aria-current');
  activePose = pose;
  activePose?.setAttribute('aria-current', 'true');
}

function applySeek() {
  if (pendingFrame === null || film.readyState === 0) return;
  // The first microsecond of a 24 fps frame can round back into its neighbour.
  // Seek inside the requested image so the decoded frame matches the counter.
  inspectionFrame = pendingFrame;
  film.currentTime = (pendingFrame + .5) / fps;
  pendingFrame = null;
  update();
}

// A paused frame needs a clear view of the feet. Restore native controls for playback.
function inspectFrame(enabled) {
  if (!enabled) inspectionFrame = null;
  start.hidden = true;
  film.controls = !enabled;
  action.hidden = enabled;
  resume.hidden = !enabled;
}

function playHere() {
  inspectFrame(false);
  film.play().catch(() => {
    if (film.paused && !film.error && pendingFrame === null && film.controls)
      notice.textContent = 'Press play in the film to continue.';
  });
}

start.addEventListener('click', () => {
  playHere();
  film.focus({ preventScroll: true });
});
resume.addEventListener('click', () => {
  playHere();
  film.focus({ preventScroll: true });
});
film.addEventListener('click', event => {
  if (!film.controls) {
    event.preventDefault();
    playHere();
  }
});

function seek(frame) {
  if (film.error) return;
  film.pause();
  presented = null;
  inspectFrame(true);
  pendingFrame = Math.max(0, Math.min(lastFrame, frame));
  update();
  if (film.readyState > 0) applySeek();
  else if (film.networkState !== film.NETWORK_LOADING) {
    film.preload = 'auto';
    film.load();
  }
}

film.addEventListener('loadedmetadata', applySeek);
film.addEventListener('seeking', () => { presented = null; });
film.addEventListener('seeked', () => {
  // Honour seeks made by native controls or hardware media keys while stepping.
  if (inspectionFrame !== null && Math.abs(film.currentTime * fps - inspectionFrame - .5) >= 1) {
    inspectionFrame = null;
  }
  update();
});
film.addEventListener('ended', () => { presented = lastFrame; update(); });
film.addEventListener('timeupdate', update);
film.addEventListener('pause', update);
film.addEventListener('play', () => {
  inspectFrame(false);
  notice.textContent = '';
  update();
});
film.addEventListener('error', () => {
  inspectFrame(false);
  pendingFrame = null;
  notice.textContent = 'This view couldn’t load. Try the MP4 links below.';
});
if (film.requestVideoFrameCallback) {
  function onFrame(now, metadata) {
    // At playing speed currentTime may trail the painted image by one frame.
    if (!film.paused && !film.seeking && Number.isFinite(metadata.mediaTime)) {
      presented = Math.min(lastFrame, Math.round(metadata.mediaTime * fps));
    }
    update();
    film.requestVideoFrameCallback(onFrame);
  }
  film.requestVideoFrameCallback(onFrame);
}

// A camera choice is a replay gesture. Keep native sound and fullscreen controls.
cameras.forEach(camera => {
  camera.addEventListener('click', () => {
    pendingFrame = null;
    presented = null;
    inspectFrame(false);
    notice.textContent = '';
    film.pause();
    cameras.forEach(button => button.setAttribute('aria-pressed', String(button === camera)));
    film.setAttribute('aria-label', 'On the One, ' + camera.textContent.trim().toLowerCase());
    if (film.getAttribute('src') !== camera.dataset.src || film.error) {
      film.poster = camera.dataset.poster;
      film.src = camera.dataset.src;
      film.load();
    } else {
      film.currentTime = 0;
    }
    update();
    film.play().catch(error => {
      if (error.name === 'NotAllowedError' && camera.getAttribute('aria-pressed') === 'true') {
        notice.textContent = 'Press play in the film to start this view.';
      }
    });
  });
});

const [previous, next] = steps.querySelectorAll('button');
previous.addEventListener('click', () => seek(currentFrame() - 1));
next.addEventListener('click', () => seek(currentFrame() + 1));
if (film.paused && !film.error && film.currentTime === 0) {
  film.controls = false;
  start.hidden = false;
}
angles.hidden = steps.hidden = document.querySelector('#hint').hidden = false;
update();
