const frame = document.getElementById('published-game');

if (frame?.dataset.src) {
  let sourcePromise;
  const loadPhaser = () =>
    sourcePromise ||
    (sourcePromise = fetch(frame.dataset.engineSrc, {
      credentials: 'omit',
      cache: 'force-cache'
    }).then(response => {
      if (!response.ok) throw new Error('Shared game engine unavailable');
      return response.text();
    }));

  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || event.data?.type !== 'gameforge:phaser-ready') return;
    loadPhaser()
      .then(source => frame.contentWindow.postMessage({ type: 'gameforge:phaser-source', source }, '*'))
      .catch(error =>
        frame.contentWindow.postMessage({ type: 'gameforge:phaser-error', message: error.message }, '*')
      );
  });

  frame.src = frame.dataset.src;
}

const dialog = document.getElementById('report-dialog');
const reportLink = document.getElementById('report-link');
const form = document.getElementById('report-form');
const status = document.getElementById('report-status');
const cancel = document.getElementById('report-cancel');

if (dialog && reportLink && form && status && cancel) {
  const submit = form.querySelector('[type="submit"]');

  reportLink.addEventListener('click', event => {
    event.preventDefault();
    dialog.showModal();
  });
  cancel.addEventListener('click', () => dialog.close());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    submit.disabled = true;
    status.textContent = 'Sending report…';
    try {
      const response = await fetch(dialog.dataset.reportUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: form.elements.category.value,
          details: form.elements.details.value
        })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error?.message || 'The report could not be sent. Try again later.');
      }
      form.reset();
      status.textContent = 'Report received. Thank you.';
    } catch (error) {
      status.textContent = error.message || 'The report could not be sent. Try again later.';
    } finally {
      submit.disabled = false;
    }
  });
}
