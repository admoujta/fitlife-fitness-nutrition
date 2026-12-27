import { isLanguage } from './format.js';

export function languageSession(id, api, storage, publish) {
  const key = 'fitlife.language.' + (id ?? 'guest');
  const controller = new AbortController();
  const { signal } = controller;
  let revision = 0;
  let writes = Promise.resolve();

  // A pending value survives an offline save and retries at next sign-in.
  function store(lang, pending) {
    return storage.setItem(key, pending ? 'pending:' + lang : lang).catch(() => {});
  }

  function select(lang) {
    if (!isLanguage(lang) || signal.aborted) return;
    const current = ++revision;
    publish(lang, false);
    writes = writes.then(async () => {
      if (signal.aborted || current !== revision) return;
      await store(lang, !!id);
      if (!id || signal.aborted || current !== revision) return;
      try {
        await api.patch('preferences/', { language: lang }, { signal });
        if (signal.aborted || current !== revision) return;
        await store(lang, false);
        await storage.setItem('fitlife.language.guest', lang).catch(() => {});
      } catch {
        if (!signal.aborted && current === revision) publish(lang, true);
      }
    });
    return writes;
  }

  async function load() {
    const value = await storage.getItem(key).catch(() => null);
    if (signal.aborted || revision) return;
    const saved = value?.replace(/^pending:/, '');
    if (isLanguage(saved)) {
      if (value.startsWith('pending:')) return select(saved);
      publish(saved, false);
    }
    if (!id) return;
    try {
      const { data } = await api.get('preferences/', { signal });
      if (signal.aborted || revision || !isLanguage(data.language)) return;
      publish(data.language, false);
      await store(data.language, false);
    } catch {
      // The cached choice stays usable offline and with a V3 server.
    }
  }

  return { load, select, dispose: () => controller.abort() };
}
