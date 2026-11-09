import { useTheme } from '../../context/ThemeContext';
import Icon from './Icon';

export default function ThemeSwitcher() {
  const { themeId, themes, themeIds, setTheme } = useTheme();

  return (
    <label className="theme-control">
      <Icon name="palette" size={17} />
      <span className="sr-only">Workspace theme</span>
      <select value={themeId} onChange={(event) => setTheme(event.target.value)}>
        {themeIds.map((id) => <option key={id} value={id}>{themes[id].label}</option>)}
      </select>
    </label>
  );
}
