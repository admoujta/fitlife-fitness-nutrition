export function initials(user) {
  if (!user) return '';
  const names = [user.first_name, user.last_name].filter(Boolean);
  return (names.length ? names : [user.username])
    .map((name) => Array.from(name.trim())[0])
    .join('')
    .toUpperCase();
}

export function validateIdentity(values) {
  const errors = {};
  const username = values.username?.trim();
  if ('username' in values && (!username || !/^[\p{L}\p{N}_@.+-]+$/u.test(username))) {
    errors.username = 'Utilise des lettres, chiffres ou les signes @ . + - _';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))
    errors.email = 'Saisis une adresse e-mail valide.';
  if ('password' in values) {
    if (values.password.length < 8 || /^\d+$/.test(values.password))
      errors.password = 'Utilise au moins 8 caractères, dont une lettre ou un symbole.';
    if (values.password !== values.password_confirm)
      errors.password_confirm = 'Les mots de passe sont différents.';
  }
  return errors;
}

export function strength(value) {
  if (!value) return 0;
  if (value.length < 8 || /^\d+$/.test(value)) return 1;
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z0-9]/].filter((pattern) => pattern.test(value)).length;
  return Math.min(4, 1 + Number(value.length >= 12) + Number(variety >= 2) + Number(variety >= 3));
}

export function accountErrors(error, t) {
  if (error?.status !== 400 || !error.data) return {};
  const fields = [
    'first_name',
    'last_name',
    'username',
    'email',
    'password',
    'password_confirm',
    'activity_level',
    'fitness_goal',
  ];
  return Object.fromEntries(
    Object.entries(error.data)
      .filter(([key]) => fields.includes(key))
      .map(([key, value]) => {
        const message = Array.isArray(value) ? value.join(' ') : String(value);
        if (!t) return [key, message];
        const known = [
          'Ce nom d’utilisateur est déjà pris.',
          'Cette adresse e-mail est déjà utilisée.',
          'Les mots de passe sont différents.',
        ];
        const fallback =
          key === 'password'
            ? 'Choisis un mot de passe moins courant et différent de tes informations personnelles.'
            : key === 'email'
              ? 'Saisis une adresse e-mail valide.'
              : 'Vérifie ce champ.';
        return [key, t(known.includes(message) ? message : fallback)];
      }),
  );
}
