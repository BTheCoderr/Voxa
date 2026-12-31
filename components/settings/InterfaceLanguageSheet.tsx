import { ChoiceSheet } from '@/components/ui/ChoiceSheet';
import { trackEvent } from '@/lib/analytics/track';
import { INTERFACE_LANGUAGE_NAMES } from '@/lib/i18n/choose';
import { interfaceLanguage, t } from '@/lib/i18n/core';
import { changeInterfaceLanguage, INTERFACE_LANGUAGES } from '@/lib/i18n/setup';

/** The language of the buttons and menus. What someone practices is a separate setting. */
export function InterfaceLanguageSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <ChoiceSheet
      visible={visible}
      title={t('App language')}
      choices={INTERFACE_LANGUAGES.map((id) => ({ id, label: INTERFACE_LANGUAGE_NAMES[id] }))}
      value={interfaceLanguage()}
      onSelect={(language) => {
        if (language === interfaceLanguage()) return;
        trackEvent('interface_language_changed', { language });
        void changeInterfaceLanguage(language);
      }}
      onClose={onClose}
    />
  );
}
