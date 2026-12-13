/**
 * Site forms (home contact + careers): validate, then send via Formspree
 * (studio.json → formspree). Without a Formspree ID, fall back to a mailto link.
 */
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

  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const endpoint = form.dataset.formspree ? `https://formspree.io/f/${form.dataset.formspree}` : '';

  form.addEventListener('submit', async (e) => {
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

    const d = new FormData(form);
    const extra = (d.get('company') || d.get('portfolio') || '').toString();
    const subject = `[${d.get('type')}] ${d.get('name')}${extra ? ` · ${extra}` : ''}`;

    // Preferred: Formspree delivers the message straight to the studio inbox.
    if (endpoint) {
      d.set('_subject', `Website: ${subject}`);
      if (button) button.disabled = true;
      status.textContent = 'Sending…';
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          body: d,
          headers: { Accept: 'application/json' },
        });
        if (res.ok) {
          form.reset();
          status.textContent = "Thanks! Your message is on its way. We'll get back to you soon.";
        } else {
          const j = await res.json().catch(() => null);
          const msg = j?.errors?.map((x: { message: string }) => x.message).join(', ');
          status.textContent = msg ? `Couldn't send: ${msg}` : "Couldn't send right now. Please try again in a moment.";
        }
      } catch {
        status.textContent = 'Network problem. Please check your connection and try again.';
      } finally {
        if (button) button.disabled = false;
      }
      return;
    }

    // Fallback: open the visitor's email app, if a studio email is set.
    if (!to) {
      status.textContent = 'Our inbox is being set up. Please reach us on itch.io for now.';
      return;
    }
    const body = `${d.get('message')}\n\n${d.get('name')}\n${d.get('email')}${extra ? `\n${extra}` : ''}`;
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
