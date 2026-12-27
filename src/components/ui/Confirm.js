import { useLocale } from '../../i18n';
import React, { createContext, useContext, useState } from 'react';
import { Button, Sheet, T } from './index';

const ConfirmContext = createContext(null);
export function ConfirmProvider({ children }) {
  const { t } = useLocale();
  const [prompt, ask] = useState(null);
  const close = () => ask(null);
  return (
    <ConfirmContext.Provider
      value={(title, message, label, action, destructive = false) =>
        ask({ title, message, label, action, destructive })
      }
    >
      {children}
      <Sheet visible={!!prompt} onClose={close} title={prompt?.title}>
        {prompt && (
          <>
            <T color="muted">{prompt.message}</T>
            <Button
              label={prompt.label}
              destructive={prompt.destructive}
              onPress={() => {
                close();
                prompt.action();
              }}
            />
            <Button label={t('Annuler')} secondary onPress={close} />
          </>
        )}
      </Sheet>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  return useContext(ConfirmContext);
}
