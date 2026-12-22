import { useSettingsStore, type SettingKey } from '../store/settingsStore';
import Toggle from './ui/Toggle';

const ROWS: { key: SettingKey; label: string; description: string }[] = [
  { key: 'soundEffects', label: 'Sound effects', description: 'Correct and wrong sounds. Words are always spoken.' },
  { key: 'wordTimer', label: 'Word timer', description: 'Turn off to spell with no time limit.' },
  {
    key: 'accessibleInput',
    label: 'Accessible input',
    description: 'Type in a text box. Works best with screen readers.',
  },
  {
    key: 'wordClue',
    label: 'Word clue for deaf and hard-of-hearing players',
    description: 'Shows the meaning of each word. It may affect ranking when leaderboards arrive.',
  },
  { key: 'reduceMotion', label: 'Reduce motion', description: 'Fewer animations.' },
];

export default function PlaySettings() {
  const settings = useSettingsStore();
  return (
    <div className="flex flex-col gap-1">
      {ROWS.map((row) => (
        <Toggle
          key={row.key}
          label={row.label}
          description={row.description}
          checked={settings[row.key]}
          onChange={(value) => settings.setSetting(row.key, value)}
        />
      ))}
    </div>
  );
}
