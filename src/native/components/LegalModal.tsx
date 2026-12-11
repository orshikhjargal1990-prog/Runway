import React from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';
import { getLegalDoc, LEGAL_CONTACT_EMAIL, type LegalDocKey } from '../legal';

type Props = {
  doc: LegalDocKey | null;
  onClose: () => void;
};

/** Full-screen, offline copy of the privacy policy / terms of use. */
export function LegalModal({ doc, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const content = doc ? getLegalDoc(doc) : null;

  return (
    <Modal visible={doc !== null} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { paddingTop: Math.max(insets.top, 18) }]}>
        <View style={styles.header}>
          <Pressable accessibilityLabel="Хаах" onPress={onClose} style={styles.close}>
            <Ionicons name="close" style={styles.closeIcon} />
          </Pressable>
          <Text style={styles.title} numberOfLines={1}>{content?.title}</Text>
          <View style={styles.close} />
        </View>
        {content ? (
          <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
            <Text style={styles.updated}>Сүүлд шинэчилсэн: {content.updatedAt}</Text>
            <Text style={styles.intro}>{content.intro}</Text>
            {content.sections.map(section => (
              <View key={section.heading} style={styles.section}>
                <Text style={styles.heading}>{section.heading}</Text>
                {section.items.map(item => (
                  <View key={item} style={styles.item}>
                    <Text style={styles.bullet}>•</Text>
                    <Text style={styles.itemText}>{item}</Text>
                  </View>
                ))}
              </View>
            ))}
            <Pressable onPress={() => void Linking.openURL(`mailto:${LEGAL_CONTACT_EMAIL}`)} style={styles.contact}>
              <Ionicons name="mail-outline" style={styles.contactIcon} />
              <Text style={styles.contactText}>{LEGAL_CONTACT_EMAIL}</Text>
            </Pressable>
          </ScrollView>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#061016' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.14)' },
  close: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  closeIcon: { color: '#FFFFFF', fontSize: 24 },
  title: { flex: 1, color: '#FFFFFF', fontSize: 16, fontWeight: '900', textAlign: 'center' },
  content: { padding: 18, gap: 16 },
  updated: { color: '#7E9198', fontSize: 11, fontWeight: '700' },
  intro: { color: '#D8E3E8', fontSize: 13, lineHeight: 19 },
  section: { gap: 7 },
  heading: { color: colors.accent, fontSize: 14, fontWeight: '900' },
  item: { flexDirection: 'row', gap: 8 },
  bullet: { color: '#8FA2A9', fontSize: 13, lineHeight: 19 },
  itemText: { flex: 1, color: '#D8E3E8', fontSize: 13, lineHeight: 19 },
  contact: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 8 },
  contactIcon: { color: colors.accent, fontSize: 16 },
  contactText: { color: colors.accent, fontSize: 13, fontWeight: '800' }
});
