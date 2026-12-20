/**
 * Sign-in form: inline validation, a single non-enumerating error for bad
 * credentials, a busy state that blocks a double submit, a show/hide password
 * toggle and a one-click demo fill.
 *
 * The form is a real <form method="post">, so if this script fails to load the
 * browser posts to the same endpoint and the server redirects instead.
 */

const form = document.querySelector<HTMLFormElement>('[data-signin-form]');

if (form) {
  const email = form.querySelector<HTMLInputElement>('input[name="email"]');
  const password = form.querySelector<HTMLInputElement>('input[name="password"]');
  const submit = form.querySelector<HTMLButtonElement>('[data-signin-submit]');
  const alertRegion = document.querySelector<HTMLElement>('[data-signin-error]');
  const nextField = form.querySelector<HTMLInputElement>('input[name="next"]');

  let pending = false;

  const setFieldError = (name: string, message: string): void => {
    const target = document.querySelector<HTMLElement>(`[data-error-for="${name}"]`);
    const input = name === 'email' ? email : password;
    if (target) {
      target.textContent = message;
      target.hidden = message === '';
    }
    if (input) {
      if (message === '') {
        input.removeAttribute('aria-invalid');
      } else {
        input.setAttribute('aria-invalid', 'true');
      }
    }
  };

  const setAlert = (message: string): void => {
    if (!alertRegion) return;
    alertRegion.textContent = message;
    alertRegion.hidden = message === '';
  };

  email?.addEventListener('input', () => setFieldError('email', ''));
  password?.addEventListener('input', () => setFieldError('password', ''));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (pending) return;

    const emailValue = email?.value.trim() ?? '';
    const passwordValue = password?.value ?? '';

    setFieldError('email', '');
    setFieldError('password', '');
    setAlert('');

    let invalid = false;
    if (emailValue === '') {
      setFieldError('email', 'Enter your email address.');
      invalid = true;
    }
    if (passwordValue === '') {
      setFieldError('password', 'Enter your password.');
      invalid = true;
    }
    if (invalid) {
      (emailValue === '' ? email : password)?.focus();
      return;
    }

    pending = true;
    if (submit) {
      submit.disabled = true;
      submit.textContent = 'Signing in…';
    }

    try {
      const response = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: emailValue, password: passwordValue }),
      });

      const payload: {
        user?: { displayName: string };
        next?: string;
        error?: string;
        fields?: Record<string, string>;
      } = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (payload.fields) {
          for (const [name, message] of Object.entries(payload.fields)) {
            setFieldError(name, message);
          }
        }
        setAlert(payload.error ?? 'Email or password is incorrect.');
        password?.focus();
        password?.select();
        return;
      }

      const destination = payload.next ?? nextField?.value ?? '/dashboard';
      window.location.assign(destination);
    } catch {
      setAlert('Could not reach the server. Check your connection and try again.');
    } finally {
      pending = false;
      if (submit) {
        submit.disabled = false;
        submit.textContent = 'Sign in';
      }
    }
  });

  const toggle = document.querySelector<HTMLButtonElement>('[data-toggle-password]');
  toggle?.addEventListener('click', () => {
    if (!password) return;
    const revealed = password.type === 'text';
    password.type = revealed ? 'password' : 'text';
    toggle.textContent = revealed ? 'Show' : 'Hide';
    toggle.setAttribute('aria-label', revealed ? 'Show password' : 'Hide password');
    password.focus();
  });

  const fillDemo = document.querySelector<HTMLButtonElement>('[data-fill-demo]');
  fillDemo?.addEventListener('click', () => {
    if (email) email.value = 'cenius@cenius.ai';
    if (password) password.value = 'cenius';
    setAlert('');
    setFieldError('email', '');
    setFieldError('password', '');
    email?.focus();
  });
}
