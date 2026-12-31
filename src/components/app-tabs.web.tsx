import { TabList, TabSlot, Tabs, TabTrigger } from 'expo-router/ui';
import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';

export default function AppTabs() {
  return (
    <Tabs style={styles.tabs}>
      <TabSlot style={styles.slot} />
      <TabList style={styles.hiddenTabList}>
        <TabTrigger name="home" href="/" />
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  slot: {
    flex: 1,
    height: '100%',
  },
  hiddenTabList: {
    display: 'none',
  },
});
