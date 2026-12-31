import { Platform, Switch } from 'react-native';

import { brand, palette } from '@/constants/theme';

/**
 * react-native-web ignores `thumbColor` when the switch is on and falls back to teal. It also moves the
 * thumb outside the track in a right-to-left page. Phones mirror their own switch.
 */
const webSwitchProps = Platform.OS === 'web' ? { activeThumbColor: brand.ivory, style: { direction: 'ltr' } as const } : {};

type Props = { label: string; value: boolean; onChange: (on: boolean) => void };

export function VoxaSwitch({ label, value, onChange }: Props) {
  return (
    <Switch
      accessibilityLabel={label}
      trackColor={{ false: palette.controlLine, true: brand.grape }}
      ios_backgroundColor={palette.controlLine}
      thumbColor={brand.ivory}
      {...webSwitchProps}
      value={value}
      onValueChange={onChange}
    />
  );
}
