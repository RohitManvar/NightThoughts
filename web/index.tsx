/* eslint-disable no-alert */
import { Alert, AlertButton, AppRegistry, Switch } from 'react-native';
import App from '../App';

// react-native-web has no Alert, so map it onto the browser's dialogs.
Alert.alert = (title: string, message?: string, buttons: AlertButton[] = []) => {
  const text = [title, message].filter(Boolean).join('\n\n');
  const action = buttons.find(b => b.style !== 'cancel');
  if (!action) window.alert(text);
  else if (window.confirm(text)) action.onPress?.();
  else buttons.find(b => b.style === 'cancel')?.onPress?.();
};

// The web Switch ignores thumbColor when on and falls back to teal.
(Switch as any).defaultProps = { activeThumbColor: '#A29DB3' };

AppRegistry.registerComponent('NightThoughts', () => App);
AppRegistry.runApplication('NightThoughts', {
  rootTag: document.getElementById('root'),
});
