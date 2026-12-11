import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { reportContent, setUserBlocked, type ReportReason, type ReportTargetType } from '../../lib/runboostApi';

export type ModerationTarget = {
  type: ReportTargetType;
  id: string;
  userId?: string | null;
  userName?: string;
};

const REASONS: { id: ReportReason; label: string }[] = [
  { id: 'spam', label: 'Спам эсвэл хуурамч' },
  { id: 'harassment', label: 'Дарамт, доромжлол' },
  { id: 'hate', label: 'Үзэн ядалт, ялгаварлал' },
  { id: 'sexual', label: 'Бэлгийн шинжтэй агуулга' },
  { id: 'violence', label: 'Хүчирхийлэл, аюултай үйлдэл' },
  { id: 'other', label: 'Бусад' }
];

const TARGET_LABEL: Record<ReportTargetType, string> = {
  post: 'нийтлэл',
  comment: 'коммент',
  message: 'мессеж',
  user: 'хэрэглэгч'
};

function isRealUser(userId?: string | null) {
  return Boolean(userId) && userId !== 'demo-runner';
}

/**
 * Confirms and blocks a user. Resolves true when the block was saved.
 */
export function confirmBlockUser(currentUserId: string | null | undefined, target: { userId?: string | null; userName?: string }): Promise<boolean> {
  return new Promise(resolve => {
    if (!isRealUser(currentUserId) || !isRealUser(target.userId) || target.userId === currentUserId) {
      Alert.alert('Блоклох боломжгүй', 'Энэ үйлдлийг хийхийн тулд бүртгэлээрээ нэвтэрнэ үү.');
      resolve(false);
      return;
    }
    Alert.alert(
      `${target.userName ?? 'Хэрэглэгч'}-ийг блоклох уу?`,
      'Блоклосон хэрэглэгчийн нийтлэл, коммент, мессеж танд харагдахгүй бөгөөд тэр танд мессеж бичих боломжгүй болно.',
      [
        { text: 'Болих', style: 'cancel', onPress: () => resolve(false) },
        {
          text: 'Блоклох',
          style: 'destructive',
          onPress: async () => {
            try {
              await setUserBlocked(currentUserId as string, target.userId as string, true);
              Alert.alert('Блоклогдлоо', 'Энэ хэрэглэгчийн контент танд цаашид харагдахгүй.');
              resolve(true);
            } catch {
              Alert.alert('Блоклож чадсангүй', 'Интернэт холболтоо шалгаад дахин оролдоно уу.');
              resolve(false);
            }
          }
        }
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}

type SheetProps = {
  visible: boolean;
  currentUserId?: string | null;
  target: ModerationTarget | null;
  onClose: () => void;
  /** Called after the author was blocked, so the caller can hide their content. */
  onBlocked?: (userId: string) => void;
};

/**
 * Bottom sheet that lets a user report objectionable content and/or block its author.
 */
export function ModerationSheet({ visible, currentUserId, target, onClose, onBlocked }: SheetProps) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setReason(null);
    setDetails('');
    setSaving(false);
  }, [visible]);

  if (!target) return null;
  const canBlock = isRealUser(target.userId) && target.userId !== currentUserId;

  const submit = async () => {
    if (!reason || saving) return;
    if (!isRealUser(currentUserId)) {
      Alert.alert('Нэвтрэх шаардлагатай', 'Гомдол гаргахын тулд бүртгэлээрээ нэвтэрнэ үү.');
      return;
    }
    setSaving(true);
    try {
      await reportContent({
        reporterId: currentUserId as string,
        reportedUserId: isRealUser(target.userId) ? target.userId : null,
        targetType: target.type,
        targetId: target.id,
        reason,
        details
      });
      onClose();
      Alert.alert('Баярлалаа', 'Таны гомдлыг хүлээн авлаа. Бид 24 цагийн дотор хянаж, дүрэм зөрчсөн контентыг устгана.');
    } catch {
      Alert.alert('Гомдол илгээгдсэнгүй', 'Интернэт холболтоо шалгаад дахин оролдоно уу.');
    } finally {
      setSaving(false);
    }
  };

  const block = async () => {
    const blocked = await confirmBlockUser(currentUserId, target);
    if (blocked && target.userId) {
      onClose();
      onBlocked?.(target.userId);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.backdrop}>
        <Pressable style={styles.dismiss} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Энэ {TARGET_LABEL[target.type]}-ийг мэдэгдэх</Text>
            <Pressable accessibilityLabel="Хаах" onPress={onClose} style={styles.close}>
              <Ionicons name="close" style={styles.closeIcon} />
            </Pressable>
          </View>
          <Text style={styles.subtitle}>Шалтгаанаа сонгоно уу. Таны нэрийг мэдэгдсэн хэрэглэгчид харуулахгүй.</Text>
          <View style={styles.reasons}>
            {REASONS.map(item => {
              const active = reason === item.id;
              return (
                <Pressable key={item.id} onPress={() => setReason(item.id)} style={[styles.reason, active && styles.reasonActive]}>
                  <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} style={[styles.reasonIcon, active && styles.reasonIconActive]} />
                  <Text style={styles.reasonText}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <TextInput
            value={details}
            onChangeText={setDetails}
            placeholder="Нэмэлт тайлбар (заавал биш)"
            placeholderTextColor="#84979E"
            maxLength={1000}
            multiline
            style={styles.input}
          />
          <Pressable disabled={!reason || saving} onPress={() => void submit()} style={[styles.primary, (!reason || saving) && styles.disabled]}>
            {saving ? <ActivityIndicator color="#102014" /> : <Text style={styles.primaryText}>Гомдол илгээх</Text>}
          </Pressable>
          {canBlock ? (
            <Pressable onPress={() => void block()} style={styles.block}>
              <Ionicons name="ban-outline" style={styles.blockIcon} />
              <Text style={styles.blockText}>{target.userName ?? 'Хэрэглэгч'}-ийг блоклох</Text>
            </Pressable>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  dismiss: { flex: 1 },
  sheet: { backgroundColor: '#09191E', borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderBottomWidth: 0, borderColor: 'rgba(220,244,248,0.28)', paddingHorizontal: 16, paddingBottom: Platform.OS === 'ios' ? 34 : 18, gap: 12 },
  handle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', marginTop: 9 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flex: 1, color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  close: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  closeIcon: { color: '#D8E3E8', fontSize: 22 },
  subtitle: { color: '#9FB0B7', fontSize: 12, fontWeight: '600' },
  reasons: { gap: 6 },
  reason: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  reasonActive: { borderColor: colors.accent, backgroundColor: 'rgba(182,255,46,0.1)' },
  reasonIcon: { color: '#8FA2A9', fontSize: 18 },
  reasonIconActive: { color: colors.accent },
  reasonText: { color: '#E6EEF0', fontSize: 13, fontWeight: '700' },
  input: { minHeight: 64, maxHeight: 120, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)', color: '#FFFFFF', paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, textAlignVertical: 'top' },
  primary: { height: 48, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent },
  primaryText: { color: '#102014', fontSize: 14, fontWeight: '900' },
  disabled: { opacity: 0.35 },
  block: { height: 46, flexDirection: 'row', gap: 8, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,73,108,0.12)', borderWidth: 1, borderColor: 'rgba(255,73,108,0.32)' },
  blockIcon: { color: '#FF8AA0', fontSize: 18 },
  blockText: { color: '#FF8AA0', fontSize: 13, fontWeight: '900' }
});
