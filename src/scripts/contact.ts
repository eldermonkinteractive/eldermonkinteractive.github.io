/** Contact form: validates, then opens the visitor's mail client with a prefilled message. */
export function initContact(): void {
  const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
  if (!form) return;
  const status = form.querySelector<HTMLElement>('[data-form-status]')!;
  const to = form.dataset.email;

  // Buttons elsewhere on the page (e.g. "Request our pitch deck") preselect an inquiry type.
  document.querySelectorAll<HTMLElement>('[data-inquiry]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const radio = form.querySelector<HTMLInputElement>(`[data-type="${btn.dataset.inquiry}"]`);
      if (radio) radio.checked = true;
      const msg = form.querySelector<HTMLTextAreaElement>('textarea[name="message"]');
      if (msg && !msg.value && btn.dataset.inquiry === 'investor') {
        msg.value = "Hi, we'd like to receive your pitch deck.";
      }
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[required]').forEach((f) => {
      const valid = f.value.trim() !== '' && f.checkValidity();
      f.setAttribute('aria-invalid', String(!valid));
      if (!valid) ok = false;
    });
    if (!ok) {
      status.textContent = 'Please fill in your name, a valid email and a message.';
      return;
    }
    if (!to) {
      status.textContent = 'Our inbox is being set up. Please reach us on itch.io for now.';
      return;
    }
    const d = new FormData(form);
    const subject = `[${d.get('type')}] ${d.get('name')}${d.get('company') ? ` · ${d.get('company')}` : ''}`;
    const body = `${d.get('message')}\n\n${d.get('name')}\n${d.get('email')}${d.get('company') ? `\n${d.get('company')}` : ''}`;
    window.location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Opening your email app…';
  });

  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const label = btn.querySelector<HTMLElement>('[data-copy-label]');
      try {
        await navigator.clipboard.writeText(btn.dataset.copy!);
        if (label) {
          const prev = label.textContent;
          label.textContent = 'Copied to clipboard';
          setTimeout(() => (label.textContent = prev), 1600);
        }
      } catch {
        window.location.href = `mailto:${btn.dataset.copy}`;
      }
    });
  });
}
